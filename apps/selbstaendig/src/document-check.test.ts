import { describe, expect, it } from "vitest";
import {
  cardDocuments,
  changeText,
  folderText,
  missingDocuments,
  missingText,
  placeAfter,
  placeChange,
  placeText,
  summarize,
  type CheckedDocument,
} from "./document-check.ts";
import type { Business, DocumentLink, Fact, OneDrivePlace } from "./schema.ts";

const doc = (id: string): DocumentLink => ({
  id,
  title: `Dokument ${id}`,
  link: `https://onedrive.live.com?id=${id}`,
  note: "",
  oneDrive: null,
});

const fact = (id: string, label: string): Fact => ({
  id,
  label,
  value: "x",
  validFrom: null,
  note: "",
  documents: [doc(`${id}-now`)],
  earlier: [
    { id: `${id}-e`, value: "y", validFrom: null, note: "", documents: [doc(`${id}-old`)] },
  ],
});

const DATA: Business = {
  groups: [
    {
      id: "g1",
      title: "Steuer",
      validFrom: "2026-10-27",
      facts: [fact("f1", "Steuernummer")],
      earlier: [{ id: "s1", validFrom: null, facts: [fact("f2", "Finanzamt")] }],
    },
  ],
  clients: [
    {
      id: "c1",
      title: "Muster GmbH",
      validFrom: null,
      facts: [fact("f3", "Adresse")],
      earlier: [],
      contacts: [],
      documents: [doc("c1")],
    },
  ],
  platforms: [],
  projects: [
    {
      id: "p1",
      title: "Datenplattform",
      clientId: null,
      platformId: null,
      start: null,
      end: null,
      role: "",
      description: "",
      tech: "",
      documents: [doc("p1")],
    },
  ],
  applications: [
    {
      id: "b1",
      title: "Data Engineer",
      company: "",
      platformId: null,
      rate: "",
      note: "",
      steps: [{ id: "t1", kind: "applied", day: "2026-12-01", note: "", documents: [doc("t1")] }],
      contacts: [],
    },
  ],
};

const PLACE: OneDrivePlace = {
  folder: "/Steuer",
  fileName: "Bescheid.pdf",
  found: true,
  checkedAt: "2026-11-01T10:00:00.000Z",
};
const NOW = new Date("2026-12-09T12:00:00.000Z");

describe("cardDocuments", () => {
  it("gives the documents of a group with their place in the card, also of earlier states", () => {
    expect(cardDocuments(DATA, "g1").map(({ document, where }) => [document.id, where])).toEqual([
      ["f1-now", "Steuernummer"],
      ["f1-old", "Steuernummer · früherer Wert"],
      ["f2-now", "Finanzamt · früherer Stand"],
      ["f2-old", "Finanzamt · früherer Wert · früherer Stand"],
    ]);
  });

  it("gives the documents of a client, a project and an application", () => {
    expect(cardDocuments(DATA, "c1").map(({ where }) => where)).toEqual([
      "Adresse",
      "Adresse · früherer Wert",
      "Dokumente",
    ]);
    expect(cardDocuments(DATA, "p1")).toEqual([{ document: doc("p1"), where: "Projekt" }]);
    expect(cardDocuments(DATA, "b1")).toEqual([
      { document: doc("t1"), where: "Beworben am 01.12.2026" },
    ]);
    expect(cardDocuments(DATA, "x")).toEqual([]);
  });
});

describe("missingDocuments", () => {
  it("gives the documents of all cards whose file the last check did not find", () => {
    const gone = { ...PLACE, found: false };
    const data: Business = {
      ...DATA,
      groups: DATA.groups.map((group) => ({
        ...group,
        facts: group.facts.map((item) => ({
          ...item,
          documents: item.documents.map((document) => ({ ...document, oneDrive: gone })),
        })),
      })),
      projects: DATA.projects.map((project) => ({
        ...project,
        documents: project.documents.map((document) => ({ ...document, oneDrive: PLACE })),
      })),
      applications: DATA.applications.map((application) => ({
        ...application,
        steps: application.steps.map((step) => ({
          ...step,
          documents: step.documents.map((document) => ({ ...document, oneDrive: gone })),
        })),
      })),
    };

    expect(missingDocuments(data).map(({ document, where }) => [document.id, where])).toEqual([
      ["f1-now", "Steuer › Steuernummer"],
      ["t1", "Data Engineer › Beworben am 01.12.2026"],
    ]);
    expect(missingDocuments(DATA)).toEqual([]);
  });
});

describe("placeAfter", () => {
  it("takes the folder and the name of a file that the check found", () => {
    expect(
      placeAfter(PLACE, { kind: "found", fileName: "Neu.pdf", folder: "/Archiv" }, NOW),
    ).toEqual({
      folder: "/Archiv",
      fileName: "Neu.pdf",
      found: true,
      checkedAt: "2026-12-09T12:00:00.000Z",
    });
  });

  it("keeps the last place of a file that is gone, and knows none without a look before", () => {
    expect(placeAfter(PLACE, { kind: "missing" }, NOW)).toEqual({
      ...PLACE,
      found: false,
      checkedAt: "2026-12-09T12:00:00.000Z",
    });
    expect(placeAfter(null, { kind: "missing" }, NOW)).toMatchObject({
      folder: "",
      fileName: "",
      found: false,
    });
  });

  it("changes nothing after a failed check", () => {
    expect(placeAfter(PLACE, { kind: "failed", message: "Fehler" }, NOW)).toBeNull();
  });
});

describe("placeChange", () => {
  it("finds a move and a new name, but nothing without a place before", () => {
    expect(placeChange(PLACE, { folder: "/Archiv", fileName: "Neu.pdf" })).toEqual({
      moved: true,
      renamed: true,
    });
    expect(placeChange(PLACE, PLACE)).toEqual({ moved: false, renamed: false });
    expect(placeChange(null, PLACE)).toEqual({ moved: false, renamed: false });
    // An unknown folder is no move.
    expect(placeChange({ ...PLACE, folder: "" }, { ...PLACE, folder: "/Archiv" })).toEqual({
      moved: false,
      renamed: false,
    });
  });
});

describe("the texts of a place", () => {
  it("names the top folder, and the day of the check of a missing file", () => {
    expect(folderText("/")).toBe("OneDrive (oberster Ordner)");
    expect(folderText("/Steuer")).toBe("/Steuer");
    expect(missingText({ ...PLACE, found: false })).toMatch(
      /^In OneDrive nicht gefunden \(geprüft am \d\d\.11\.2026\)$/,
    );
  });
});

describe("summarize", () => {
  const entry = (id: string, result: CheckedDocument["result"]): CheckedDocument => ({
    item: { document: doc(id), where: "Steuernummer" },
    result,
    before: PLACE,
  });

  it("puts the documents into groups: gone, moved or renamed, failed, unchanged", () => {
    const gone = entry("a", { kind: "missing" });
    const moved = entry("b", { kind: "found", fileName: "Bescheid.pdf", folder: "/Archiv" });
    const failed = entry("c", { kind: "failed", message: "Fehler 503" });
    const same = entry("d", { kind: "found", fileName: "Bescheid.pdf", folder: "/Steuer" });

    const summary = summarize([gone, moved, failed, same]);

    expect(summary.missing).toEqual([gone]);
    expect(summary.changed).toEqual([
      {
        entry: moved,
        fileName: "Bescheid.pdf",
        folder: "/Archiv",
        change: { moved: true, renamed: false },
      },
    ]);
    expect(summary.failed).toEqual([{ entry: failed, message: "Fehler 503" }]);
    expect(summary.unchanged).toEqual([
      { entry: same, fileName: "Bescheid.pdf", folder: "/Steuer" },
    ]);
  });

  it("tells what changed at a file", () => {
    const changed = (moved: boolean, renamed: boolean) =>
      changeText({
        entry: entry("a", { kind: "missing" }),
        fileName: "Neu.pdf",
        folder: "/",
        change: { moved, renamed },
      });
    expect(changed(true, true)).toBe(
      "Die Datei heißt jetzt Neu.pdf. Sie liegt jetzt in OneDrive (oberster Ordner).",
    );
    expect(changed(false, true)).toBe("Die Datei heißt jetzt Neu.pdf.");
    expect(changed(true, false)).toBe("Sie liegt jetzt in OneDrive (oberster Ordner).");
  });

  it("names a place by the file and the folder, and gives nothing without a name", () => {
    expect(placeText(PLACE)).toBe("Bescheid.pdf in /Steuer");
    expect(placeText({ folder: "", fileName: "" })).toBe("");
  });
});
