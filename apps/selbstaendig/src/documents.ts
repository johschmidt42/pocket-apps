import type { CloudService, PickedFile } from "@pocket-apps/core/cloud-files";
import { allFacts } from "./facts.ts";
import type { Business, DocumentLink, Fact, Group, CloudFile } from "./schema.ts";
import { isLink } from "./values.ts";

/** The fields of a link to a document that the user types. */
export type DocumentFields = Omit<DocumentLink, "id" | "cloudFile">;

/** A new document without its ID: the fields and its file in the cloud. */
export type DocumentInput = Omit<DocumentLink, "id">;

/**
 * The file in a cloud that a form knows: the file that the user picked or uploaded. It belongs
 * only to `link`: a link that the user types later has no known place.
 */
export type KnownPlace = { link: string; place: CloudFile };

/** The place of the file that the user picked, at the time `now`. */
export function pickedPlace(file: PickedFile, now: Date): KnownPlace {
  return {
    link: file.link,
    place: {
      service: file.service,
      fileId: file.id,
      folder: file.folder,
      fileName: file.name,
      found: true,
      checkedAt: now.toISOString(),
    },
  };
}

/** The place for a document with the link `link`: the known place of this link, or `null`. */
export function placeFor(link: string, known: KnownPlace | null): CloudFile | null {
  return known !== null && known.link === link ? known.place : null;
}

/** What is wrong with the document that the user typed in a form for another item. */
export type TypedDocumentError = "link" | "title";

/**
 * The document that the user typed in the form of a step or of a fact: the link and the name. Both
 * empty: the item gets no document (`document` is `null`). A link needs a name, and a name needs a
 * link. `known`: the place in the cloud of the file that the user picked, for its link only.
 */
export function typedDocument(
  link: string,
  title: string,
  known: KnownPlace | null = null,
): { document: DocumentInput | null; error: null } | { document: null; error: TypedDocumentError } {
  if (link.trim() === "" && title.trim() === "") return { document: null, error: null };
  const address = documentAddress(link);
  if (address === null) return { document: null, error: "link" };
  if (title.trim() === "") return { document: null, error: "title" };
  return {
    document: { title: title.trim(), link: address, note: "", cloudFile: placeFor(address, known) },
    error: null,
  };
}

/** The German text for an error of `typedDocument`, for the field `field`, or `null`. */
export function typedDocumentErrorText(
  error: TypedDocumentError | null,
  field: TypedDocumentError,
): string | null {
  if (error !== field) return null;
  return field === "link"
    ? "Gib die Web-Adresse des Dokuments ein. Sie beginnt mit https://."
    : "Gib dem Dokument einen Namen.";
}

/** The file of a document in a cloud, for a question to the cloud. */
export type FileRef = { service: CloudService; fileId: string };

/**
 * The file in a cloud of a document with the link `link`, or `null`. `place`: what the app knows
 * of this file. Without it, a link to OneDrive can have the ID of the file: `oneDriveId` gives it
 * (`idOf` of OneDrive).
 */
export function fileRef(
  link: string,
  place: CloudFile | null,
  oneDriveId: (link: string) => string | null,
): FileRef | null {
  if (place !== null) return { service: place.service, fileId: place.fileId };
  const fileId = oneDriveId(link);
  return fileId === null ? null : { service: "onedrive", fileId };
}

/**
 * Changes the documents of each owner: a client, a platform, a project, a fact, an earlier value
 * of a fact or a step of an application. `ownerId` is the ID of that item.
 */
function changeDocuments(
  data: Business,
  change: (documents: readonly DocumentLink[], ownerId: string) => DocumentLink[],
): Business {
  const changeOwner = <T extends { id: string; documents: DocumentLink[] }>(owner: T): T => ({
    ...owner,
    documents: change(owner.documents, owner.id),
  });
  const changeFact = (fact: Fact): Fact => ({
    ...changeOwner(fact),
    earlier: fact.earlier.map(changeOwner),
  });
  const changeFacts = <T extends Group>(group: T): T => ({
    ...group,
    facts: group.facts.map(changeFact),
    earlier: group.earlier.map((state) => ({ ...state, facts: state.facts.map(changeFact) })),
  });
  return {
    ...data,
    groups: data.groups.map(changeFacts),
    clients: data.clients.map((client) => changeOwner(changeFacts(client))),
    platforms: data.platforms.map((platform) => changeOwner(changeFacts(platform))),
    projects: data.projects.map(changeOwner),
    applications: data.applications.map((application) => ({
      ...application,
      steps: application.steps.map(changeOwner),
    })),
  };
}

/** Adds a document at the end of the documents of the owner `ownerId`. */
export function addDocument(
  data: Business,
  ownerId: string,
  id: string,
  input: DocumentInput,
): Business {
  return changeDocuments(data, (documents, owner) =>
    owner === ownerId ? [...documents, { ...input, id }] : [...documents],
  );
}

/**
 * Changes the fields of a document. Its file in the cloud: the known place of the new link, else
 * the place that the document has if the link stays, else `null` (another file, not checked yet).
 */
export function changeDocument(
  data: Business,
  documentId: string,
  fields: DocumentFields,
  known: KnownPlace | null,
): Business {
  return changeDocuments(data, (documents) =>
    documents.map((item) => {
      if (item.id !== documentId) return item;
      const kept = fields.link === item.link ? item.cloudFile : null;
      return { ...fields, id: documentId, cloudFile: placeFor(fields.link, known) ?? kept };
    }),
  );
}

/** Gives the documents with an ID in `places` their new place and its link, after a check. */
export function setPlaces(data: Business, places: ReadonlyMap<string, KnownPlace>): Business {
  return changeDocuments(data, (documents) =>
    documents.map((item) => {
      const known = places.get(item.id);
      return known === undefined ? item : { ...item, link: known.link, cloudFile: known.place };
    }),
  );
}

export function removeDocument(data: Business, documentId: string): Business {
  return changeDocuments(data, (documents) => documents.filter((item) => item.id !== documentId));
}

/**
 * The documents of the owner `ownerId`: a client, a platform, a project, a fact, an earlier value
 * of a fact or a step of an application. `null`: no item has this ID.
 */
export function documentsOf(data: Business, ownerId: string): readonly DocumentLink[] | null {
  const facts = allFacts(data);
  const owners = [
    ...data.clients,
    ...data.platforms,
    ...data.projects,
    ...facts,
    ...facts.flatMap((fact) => fact.earlier),
    ...data.applications.flatMap((application) => application.steps),
  ];
  return owners.find((item) => item.id === ownerId)?.documents ?? null;
}

/**
 * The web address of the text that the user typed or pasted for a document, or `null`. A text
 * without "https://" gets it: a short link such as "1drv.ms/b/abc" is an address too.
 */
export function documentAddress(text: string): string | null {
  const trimmed = text.trim();
  if (isLink(trimmed)) return trimmed;
  if (/\s/.test(trimmed) || trimmed.includes("://") || !/^[^/]+\.[^/.]+(?:\/|$)/.test(trimmed)) {
    return null;
  }
  const address = `https://${trimmed}`;
  return isLink(address) ? address : null;
}

/**
 * The name of a document from the name of its file: without the ending. "Vertrag 2026.pdf" gives
 * "Vertrag 2026". An ending starts with a letter and is short: the year of "Brief 05.12.2023"
 * stays. A name that is only an ending (".gitignore") stays too.
 */
export function documentTitleOf(fileName: string): string {
  return fileName.replace(/(?<=.)\.[a-z][a-z0-9]{0,4}$/i, "");
}

/**
 * The name of a photo of the camera, with the day and the time of `now` in the time zone of the
 * device: "Foto 2026-12-10 14-05.jpg". It keeps the ending of the name of the camera.
 */
export function photoFileName(cameraName: string, now: Date): string {
  const two = (value: number) => String(value).padStart(2, "0");
  const day = `${String(now.getFullYear())}-${two(now.getMonth() + 1)}-${two(now.getDate())}`;
  const time = `${two(now.getHours())}-${two(now.getMinutes())}`;
  const ending = /\.[a-z0-9]{1,5}$/i.exec(cameraName)?.[0] ?? ".jpg";
  return `Foto ${day} ${time}${ending}`;
}
