import { describe, expect, it } from "vitest";
import { toV6 } from "./to-v6.ts";

/** The place of a file at the last check, as schema version 5 has it. */
const PLACE = {
  folder: "/Steuer",
  fileName: "Bescheid.pdf",
  found: true,
  checkedAt: "2026-12-10T10:00:00.000Z",
};

/** A document of schema version 5 with a checked file in OneDrive. */
const doc = (id: string) => ({
  id,
  title: `Dokument ${id}`,
  link: `https://onedrive.live.com?cid=ABC&id=ABC!s${id}`,
  note: "",
  oneDrive: PLACE,
});

/** A fact of schema version 5 with one document and one earlier value with one document. */
const fact = (id: string) => ({
  id,
  label: "Steuernummer",
  value: "249/268/00000",
  validFrom: null,
  note: "",
  documents: [doc(`${id}-now`)],
  earlier: [
    {
      id: `${id}-old`,
      value: "257/671/00000",
      validFrom: null,
      note: "",
      documents: [doc(`${id}-old`)],
    },
  ],
});

/** Data of schema version 5: documents in each place that can have them. */
const V5 = {
  groups: [
    {
      id: "g1",
      title: "Steuer",
      validFrom: "2026-10-27",
      facts: [fact("f1")],
      earlier: [{ id: "s1", validFrom: null, facts: [fact("f2")] }],
    },
  ],
  clients: [
    {
      id: "c1",
      title: "Muster GmbH",
      validFrom: null,
      facts: [fact("f3")],
      earlier: [],
      contacts: [],
      documents: [doc("c1")],
    },
  ],
  platforms: [
    {
      id: "a1",
      title: "Muster Vermittlung",
      validFrom: null,
      facts: [],
      earlier: [],
      contacts: [],
      documents: [doc("a1")],
    },
  ],
  projects: [
    {
      id: "p1",
      title: "Datenplattform",
      clientId: "c1",
      platformId: "a1",
      start: "2025-01-01",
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

/** All documents of the data, in a fixed order. */
function allDocuments(data: unknown): Record<string, unknown>[] {
  const found: Record<string, unknown>[] = [];
  JSON.stringify(data, (key, value: unknown) => {
    if (key === "documents" && Array.isArray(value)) {
      found.push(...(value as Record<string, unknown>[]));
    }
    return value;
  });
  return found;
}

/** The data with one project that has only the document. */
function withDocument(link: string, oneDrive: unknown) {
  const project = { id: "p", documents: [{ id: "d", title: "T", link, note: "", oneDrive }] };
  return { groups: [], clients: [], platforms: [], projects: [project], applications: [] };
}

describe("toV6", () => {
  it("gives each checked file its cloud and its ID, in each place, and keeps all other data", () => {
    const upgraded = toV6(V5);

    const documents = allDocuments(upgraded);
    expect(documents).toHaveLength(10);
    for (const item of documents) {
      const id = `ABC!s${String(item.id)}`;
      expect(item.cloudFile).toEqual({ service: "onedrive", fileId: id, ...PLACE });
      expect(item).not.toHaveProperty("oneDrive");
    }
    // Without the places, the data is the old data.
    const withoutPlaces = (data: unknown): unknown =>
      JSON.parse(
        JSON.stringify(data, (key, value: unknown) =>
          key === "oneDrive" || key === "cloudFile" ? undefined : value,
        ),
      );
    expect(withoutPlaces(upgraded)).toEqual(withoutPlaces(V5));
  });

  it("gives null for a document without a check, and for a place without an ID in the link", () => {
    for (const data of [
      withDocument("https://onedrive.live.com?cid=A&id=A!s1", null),
      withDocument("https://1drv.ms/b/abc", PLACE),
      withDocument("kein Link", PLACE),
    ]) {
      expect(allDocuments(toV6(data))[0]).toMatchObject({ id: "d", cloudFile: null });
    }
  });

  it("refuses data that is not of version 5", () => {
    expect(() => toV6({ groups: [], clients: [], platforms: [], projects: [] })).toThrow();
  });
});
