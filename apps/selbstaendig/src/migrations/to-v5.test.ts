import { describe, expect, it } from "vitest";
import { toV5 } from "./to-v5.ts";

/** A document of schema version 4. */
const doc = (id: string) => ({
  id,
  title: `Dokument ${id}`,
  link: `https://onedrive.live.com?cid=ABC&id=ABC!s${id}`,
  note: "",
});

/** A fact of schema version 4 with one document and one earlier value with one document. */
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

/** Data of schema version 4: documents in each place that can have them. */
const V4 = {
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
function allDocuments(data: unknown): unknown[] {
  const found: unknown[] = [];
  JSON.stringify(data, (key, value: unknown) => {
    if (key === "documents" && Array.isArray(value)) found.push(...(value as unknown[]));
    return value;
  });
  return found;
}

describe("toV5", () => {
  it("gives each document in each place an empty place in OneDrive, and keeps all other data", () => {
    const upgraded = toV5(V4);

    const documents = allDocuments(upgraded);
    expect(documents).toHaveLength(10);
    for (const item of documents) expect(item).toMatchObject({ oneDrive: null });
    // Without the new field, the data is the old data.
    expect(
      JSON.parse(
        JSON.stringify(upgraded, (key, value: unknown) => (key === "oneDrive" ? undefined : value)),
      ),
    ).toEqual(V4);
  });

  it("refuses data that is not of version 4", () => {
    expect(() => toV5({ groups: [], clients: [], platforms: [], projects: [] })).toThrow();
  });
});
