import { describe, expect, it } from "vitest";
import { toV3 } from "./to-v3.ts";

/** A fact of schema version 2 with a link. One of its earlier values has a link, one has none. */
const FACT = {
  id: "f1",
  label: "Steuernummer",
  value: "249/268/90251",
  validFrom: "2026-10-27",
  link: "https://1drv.ms/b/neu",
  note: "nach dem Umzug",
  earlier: [
    {
      id: "e2",
      value: "257/269/22317",
      validFrom: "2023-12-05",
      link: "https://1drv.ms/b/alt",
      note: "",
    },
    { id: "e1", value: "257/671/00356", validFrom: null, link: "", note: "ohne Schreiben" },
  ],
};

const FACT_V3 = {
  id: "f1",
  label: "Steuernummer",
  value: "249/268/90251",
  validFrom: "2026-10-27",
  note: "nach dem Umzug",
  documents: [{ id: "doc-f1", title: "Dokument", link: "https://1drv.ms/b/neu", note: "" }],
  earlier: [
    {
      id: "e2",
      value: "257/269/22317",
      validFrom: "2023-12-05",
      note: "",
      documents: [{ id: "doc-e2", title: "Dokument", link: "https://1drv.ms/b/alt", note: "" }],
    },
    { id: "e1", value: "257/671/00356", validFrom: null, note: "ohne Schreiben", documents: [] },
  ],
};

const NO_LINK = {
  id: "f2",
  label: "BIC",
  value: "",
  validFrom: null,
  link: "",
  note: "",
  earlier: [],
};
const NO_LINK_V3 = {
  id: "f2",
  label: "BIC",
  value: "",
  validFrom: null,
  note: "",
  documents: [],
  earlier: [],
};

const DOCUMENT = { id: "d1", title: "Rahmenvertrag", link: "https://1drv.ms/b/abc", note: "" };

const PROJECT = {
  id: "j1",
  title: "Datenplattform",
  clientId: "c1",
  platformId: null,
  start: "2024-02-01",
  end: null,
  role: "Data Engineer",
  description: "",
  tech: "Python",
  documents: [DOCUMENT],
};

/** A file of schema version 2, as the app version 2.0 wrote it. */
const V2_DATA = {
  groups: [
    {
      id: "g1",
      title: "Steuer",
      validFrom: "2026-10-27",
      facts: [FACT, NO_LINK],
      earlier: [{ id: "s1", validFrom: null, facts: [{ ...FACT, id: "f0" }] }],
    },
  ],
  clients: [
    {
      id: "c1",
      title: "Muster GmbH",
      validFrom: null,
      facts: [NO_LINK],
      earlier: [],
      contacts: [],
      documents: [DOCUMENT],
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
  projects: [PROJECT],
};

describe("toV3", () => {
  it("turns the link of each fact and each earlier value into a list of documents", () => {
    expect(toV3(V2_DATA)).toEqual({
      groups: [
        {
          id: "g1",
          title: "Steuer",
          validFrom: "2026-10-27",
          facts: [FACT_V3, NO_LINK_V3],
          earlier: [
            {
              id: "s1",
              validFrom: null,
              facts: [
                {
                  ...FACT_V3,
                  id: "f0",
                  documents: [
                    { id: "doc-f0", title: "Dokument", link: "https://1drv.ms/b/neu", note: "" },
                  ],
                },
              ],
            },
          ],
        },
      ],
      clients: [
        {
          id: "c1",
          title: "Muster GmbH",
          validFrom: null,
          facts: [NO_LINK_V3],
          earlier: [],
          contacts: [],
          documents: [DOCUMENT],
        },
      ],
      platforms: V2_DATA.platforms,
      projects: [PROJECT],
    });
  });

  it("refuses data that is not version 2", () => {
    expect(() => toV3({ groups: [], clients: [], platforms: [] })).toThrow();
    const v1Group = { id: "g1", title: "Steuer", facts: [] };
    expect(() => toV3({ ...V2_DATA, groups: [v1Group] })).toThrow();
    const noLink = { id: "f1", label: "Name", value: "", validFrom: null, note: "", earlier: [] };
    expect(() =>
      toV3({ ...V2_DATA, groups: [{ ...V2_DATA.groups[0], facts: [noLink] }] }),
    ).toThrow();
  });
});
