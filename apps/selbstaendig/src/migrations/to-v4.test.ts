import { describe, expect, it } from "vitest";
import { toV4 } from "./to-v4.ts";

/** Data of schema version 3: one item in each list. */
const V3 = {
  groups: [{ id: "g1", title: "Steuer", validFrom: null, facts: [], earlier: [] }],
  clients: [
    {
      id: "c1",
      title: "Muster GmbH",
      validFrom: null,
      facts: [],
      earlier: [],
      contacts: [],
      documents: [],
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
      documents: [],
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
      documents: [],
    },
  ],
};

describe("toV4", () => {
  it("adds an empty list of applications and keeps all other data", () => {
    expect(toV4(V3)).toEqual({ ...V3, applications: [] });
  });

  it("refuses data that is not of version 3", () => {
    expect(() => toV4({ groups: [] })).toThrow();
  });
});
