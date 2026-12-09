// The check of the documents of a card in OneDrive: which documents a card has, what a check
// found, and the texts for the screen. The requests are in `check-documents-dialog.tsx`.
import { STEP_LABELS } from "./applications.ts";
import type { Business, DocumentLink, Fact, OneDrivePlace } from "./schema.ts";
import { formatDay, todayIso } from "./values.ts";

/** A document of a card, and where it is in the card, for example "Steuernummer · früherer Wert". */
export type CardDocument = { document: DocumentLink; where: string };

/** The documents of a fact: of the value of today and of its earlier values. */
function factDocuments(fact: Fact, suffix: string): CardDocument[] {
  return [
    ...fact.documents.map((document) => ({ document, where: `${fact.label}${suffix}` })),
    ...fact.earlier.flatMap((value) =>
      value.documents.map((document) => ({
        document,
        where: `${fact.label} · früherer Wert${suffix}`,
      })),
    ),
  ];
}

/**
 * All documents of the card `itemId`, in the order of the screen: a group, a client, a platform,
 * a project or an application. An empty list: no item has this ID.
 */
export function cardDocuments(data: Business, itemId: string): CardDocument[] {
  const partner = [...data.clients, ...data.platforms].find((item) => item.id === itemId);
  const group = partner ?? data.groups.find((item) => item.id === itemId);
  if (group) {
    const own = partner?.documents ?? [];
    return [
      ...group.facts.flatMap((fact) => factDocuments(fact, "")),
      ...group.earlier.flatMap((state) =>
        state.facts.flatMap((fact) => factDocuments(fact, " · früherer Stand")),
      ),
      ...own.map((document) => ({ document, where: "Dokumente" })),
    ];
  }
  const project = data.projects.find((item) => item.id === itemId);
  if (project) return project.documents.map((document) => ({ document, where: "Projekt" }));
  const application = data.applications.find((item) => item.id === itemId);
  return (application?.steps ?? []).flatMap((step) =>
    step.documents.map((document) => ({
      document,
      where: `${STEP_LABELS[step.kind]} am ${formatDay(step.day)}`,
    })),
  );
}

/**
 * All documents of the app whose file the last check did not find, in the order of the tabs. The
 * place in the app starts with the name of the card, for example "Steuer › Steuernummer".
 */
export function missingDocuments(data: Business): CardDocument[] {
  const cards = [
    ...data.groups,
    ...data.clients,
    ...data.projects,
    ...data.applications,
    ...data.platforms,
  ];
  return cards.flatMap((card) =>
    cardDocuments(data, card.id)
      .filter(({ document }) => document.oneDrive?.found === false)
      .map(({ document, where }) => ({ document, where: `${card.title} › ${where}` })),
  );
}

/** What OneDrive said about the file of one document. */
export type CheckResult =
  | { kind: "found"; fileName: string; folder: string }
  | { kind: "missing" }
  | { kind: "failed"; message: string };

/**
 * The place of a document after a check at the time `now`. A missing file keeps the folder and
 * the name from the check before: they help the user to find it. `null`: the check failed, the
 * place stays as it was.
 */
export function placeAfter(
  before: OneDrivePlace | null,
  result: CheckResult,
  now: Date,
): OneDrivePlace | null {
  const checkedAt = now.toISOString();
  switch (result.kind) {
    case "found":
      return { folder: result.folder, fileName: result.fileName, found: true, checkedAt };
    case "missing":
      return {
        folder: before?.folder ?? "",
        fileName: before?.fileName ?? "",
        found: false,
        checkedAt,
      };
    case "failed":
      return null;
  }
}

/** What changed at a file that the check found, since the check before. */
export type PlaceChange = { moved: boolean; renamed: boolean };

/** A move or a new name. A document without a place before has no change: nothing is known. */
export function placeChange(
  before: OneDrivePlace | null,
  after: Pick<OneDrivePlace, "folder" | "fileName">,
): PlaceChange {
  if (before === null) return { moved: false, renamed: false };
  return {
    moved: before.folder !== "" && after.folder !== "" && before.folder !== after.folder,
    renamed: before.fileName !== "" && before.fileName !== after.fileName,
  };
}

/** The folder as text for the screen. The top folder of OneDrive is "/". */
export function folderText(folder: string): string {
  return folder === "/" ? "OneDrive (oberster Ordner)" : folder;
}

/** The day of the last check of a place, for example "09.12.2026", in the time zone of the device. */
export function checkedDayText(place: OneDrivePlace): string {
  return formatDay(todayIso(new Date(place.checkedAt)));
}

/** "In OneDrive nicht gefunden (geprüft am 09.12.2026)": the text of a file that the last check missed. */
export function missingText(place: OneDrivePlace): string {
  return `In OneDrive nicht gefunden (geprüft am ${checkedDayText(place)})`;
}

/** "Bescheid.pdf in /Steuer": the name and the folder of a place. "": the name is not known. */
export function placeText(place: Pick<OneDrivePlace, "folder" | "fileName">): string {
  return place.fileName === "" ? "" : `${place.fileName} in ${folderText(place.folder)}`;
}

/** A document after the check: what OneDrive said, and its place before the check. */
export type CheckedDocument = {
  item: CardDocument;
  result: CheckResult;
  before: OneDrivePlace | null;
};

/** A file that the check found at another place or under another name. */
export type ChangedDocument = {
  entry: CheckedDocument;
  fileName: string;
  folder: string;
  change: PlaceChange;
};

/** The result of a check, in groups for the screen. */
export type CheckSummary = {
  missing: CheckedDocument[];
  changed: ChangedDocument[];
  failed: { entry: CheckedDocument; message: string }[];
  /** The files at the same place as before, or without a place before. */
  unchanged: { entry: CheckedDocument; fileName: string; folder: string }[];
};

/** Puts the documents of a check into groups: gone, moved or renamed, failed, unchanged. */
export function summarize(checked: readonly CheckedDocument[]): CheckSummary {
  const summary: CheckSummary = { missing: [], changed: [], failed: [], unchanged: [] };
  for (const entry of checked) {
    const { result } = entry;
    switch (result.kind) {
      case "missing":
        summary.missing.push(entry);
        break;
      case "failed":
        summary.failed.push({ entry, message: result.message });
        break;
      case "found": {
        const change = placeChange(entry.before, result);
        const file = { entry, fileName: result.fileName, folder: result.folder };
        if (change.moved || change.renamed) summary.changed.push({ ...file, change });
        else summary.unchanged.push(file);
        break;
      }
    }
  }
  return summary;
}

/** "Die Datei heißt jetzt Neu.pdf. Sie liegt jetzt in /Archiv.": what changed at a file. */
export function changeText({ change, fileName, folder }: ChangedDocument): string {
  return [
    change.renamed ? `Die Datei heißt jetzt ${fileName}.` : "",
    change.moved ? `Sie liegt jetzt in ${folderText(folder)}.` : "",
  ]
    .filter((part) => part !== "")
    .join(" ");
}
