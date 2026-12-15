import { describe, expect, it } from "vitest";
import { toV7 } from "./to-v7.ts";

/** Data of schema version 6: two projects, and a client with a contact. */
const V6 = {
  groups: [],
  clients: [
    {
      id: "c1",
      title: "Muster GmbH",
      validFrom: null,
      facts: [],
      earlier: [],
      contacts: [
        {
          id: "k1",
          name: "Erika Beispiel",
          role: "",
          email: "",
          phone: "",
          note: "",
          reference: false,
        },
      ],
      documents: [],
    },
  ],
  platforms: [],
  projects: [
    {
      id: "p1",
      title: "Datenplattform",
      clientId: "c1",
      platformId: null,
      start: "2025-01-01",
      end: null,
      role: "Data Engineer",
      description: "",
      tech: "",
      documents: [],
    },
    {
      id: "p2",
      title: "Altes Projekt",
      clientId: null,
      platformId: null,
      start: null,
      end: null,
      role: "",
      description: "",
      tech: "",
      documents: [],
    },
  ],
  applications: [],
};

describe("toV7", () => {
  it("gives each project no contact, and keeps all other data", () => {
    expect(toV7(V6)).toEqual({
      ...V6,
      projects: V6.projects.map((project) => ({ ...project, contactId: null })),
    });
  });

  it("refuses data that is not of version 6", () => {
    expect(() => toV7({ groups: [], clients: [] })).toThrow();
  });
});
