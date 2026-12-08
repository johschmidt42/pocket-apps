import { describe, expect, it } from "vitest";
import { toV2 } from "./to-v2.ts";

const FACT = {
  id: "f1",
  label: "Name",
  value: "Finanzamt Musterstadt",
  validFrom: "2026-10-27",
  link: "https://www.finanzamt.bayern.de/",
  note: "Zuständig seit dem Umzug",
  earlier: [{ id: "e1", value: "Finanzamt Altstadt", validFrom: null }],
};

/** The same fact in schema version 2: its earlier value has an empty link and an empty note. */
const FACT_V2 = {
  ...FACT,
  earlier: [{ id: "e1", value: "Finanzamt Altstadt", validFrom: null, link: "", note: "" }],
};

const CONTACT = {
  id: "p1",
  name: "Anna Beispiel",
  role: "Projektleiterin",
  email: "anna@example.com",
  phone: "",
  note: "",
  reference: true,
};

const DOCUMENT = { id: "d1", title: "Rahmenvertrag", link: "https://1drv.ms/b/abc", note: "" };

const PROJECT = {
  id: "j1",
  title: "Datenplattform",
  clientId: "c1",
  platformId: "a1",
  start: "2024-02-01",
  end: null,
  role: "Data Engineer",
  description: "",
  tech: "Python",
  documents: [DOCUMENT],
};

/** A file of schema version 1, as the app version 1.0 wrote it. */
const V1_DATA = {
  groups: [
    { id: "g1", title: "Finanzamt", facts: [FACT] },
    { id: "g2", title: "Adresse", facts: [] },
  ],
  clients: [
    { id: "c1", title: "Muster GmbH", facts: [FACT], contacts: [CONTACT], documents: [DOCUMENT] },
  ],
  platforms: [
    { id: "a1", title: "Muster Vermittlung", facts: [FACT], contacts: [], documents: [] },
  ],
  projects: [PROJECT],
};

describe("toV2", () => {
  it("gives each group no earlier state and no first day, and each earlier value no link", () => {
    expect(toV2(V1_DATA)).toEqual({
      groups: [
        { id: "g1", title: "Finanzamt", facts: [FACT_V2], validFrom: null, earlier: [] },
        { id: "g2", title: "Adresse", facts: [], validFrom: null, earlier: [] },
      ],
      clients: [
        {
          id: "c1",
          title: "Muster GmbH",
          facts: [FACT_V2],
          contacts: [CONTACT],
          documents: [DOCUMENT],
          validFrom: null,
          earlier: [],
        },
      ],
      platforms: [
        {
          id: "a1",
          title: "Muster Vermittlung",
          facts: [FACT_V2],
          contacts: [],
          documents: [],
          validFrom: null,
          earlier: [],
        },
      ],
      projects: [PROJECT],
    });
  });

  it("refuses data that is not version 1", () => {
    expect(() => toV2({ groups: [], clients: [], platforms: [] })).toThrow();
    expect(() => toV2({ ...V1_DATA, groups: [{ id: "g1", title: "Steuer" }] })).toThrow();
    const noHistory = { id: "f1", label: "Name", value: "", validFrom: null, link: "", note: "" };
    expect(() =>
      toV2({ ...V1_DATA, groups: [{ id: "g1", title: "Steuer", facts: [noHistory] }] }),
    ).toThrow();
  });
});
