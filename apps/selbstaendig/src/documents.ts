import { allFacts } from "./facts.ts";
import type { Business, DocumentLink, Fact, Group } from "./schema.ts";
import { isLink } from "./values.ts";

/** The fields of a link to a document that the user types. */
export type DocumentInput = Omit<DocumentLink, "id">;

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

export function changeDocument(data: Business, documentId: string, input: DocumentInput): Business {
  return changeDocuments(data, (documents) =>
    documents.map((item) => (item.id === documentId ? { ...input, id: documentId } : item)),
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

/** A place for documents that the app knows, or "other" for each other web address. */
export type SourceKind = "onedrive" | "google-drive" | "dropbox" | "other";

/** The places that the app knows by the end of the host name of a link. */
const SOURCES: readonly (readonly [string, SourceKind])[] = [
  ["1drv.ms", "onedrive"],
  ["onedrive.live.com", "onedrive"],
  ["sharepoint.com", "onedrive"],
  ["drive.google.com", "google-drive"],
  ["docs.google.com", "google-drive"],
  ["dropbox.com", "dropbox"],
];

const SOURCE_NAMES: Record<Exclude<SourceKind, "other">, string> = {
  onedrive: "OneDrive",
  "google-drive": "Google Drive",
  dropbox: "Dropbox",
};

/** The host name of a web address without "www.", or `null` for a text that is no web address. */
function hostOf(link: string): string | null {
  return URL.canParse(link) ? new URL(link).hostname.replace(/^www\./, "") : null;
}

/** Where a link goes: OneDrive, Google Drive, Dropbox, or another place. */
export function sourceKind(link: string): SourceKind {
  const host = hostOf(link);
  if (host === null) return "other";
  return SOURCES.find(([end]) => host === end || host.endsWith(`.${end}`))?.[1] ?? "other";
}

/**
 * Where a link goes, as text: "OneDrive", "Google Drive", "Dropbox", or the host name of another
 * address ("example.com"). "": the text is no web address.
 */
export function sourceName(link: string): string {
  const kind = sourceKind(link);
  return kind === "other" ? (hostOf(link) ?? "") : SOURCE_NAMES[kind];
}
