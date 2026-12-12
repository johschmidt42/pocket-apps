import { describe, expect, it } from "vitest";
import {
  addFact,
  addGroup,
  changeEarlierValue,
  changeFact,
  earlierRangeText,
  factCountText,
  type FactInput,
  findFact,
  hasValue,
  newId,
  removeEarlierValue,
  removeFact,
  removeQuestion,
  removeGroup,
  renameGroup,
} from "./facts.ts";
import { schema, type Business, type Fact } from "./schema.ts";

function fact(id: string, label: string, value: string, more: Partial<Fact> = {}): Fact {
  return { id, label, value, validFrom: null, note: "", documents: [], earlier: [], ...more };
}

const DATA: Business = {
  groups: [
    {
      id: "tax",
      title: "Steuer",
      validFrom: null,
      earlier: [],
      facts: [
        fact("vat", "Umsatzsteuer-ID", "DE123456789"),
        fact("number", "Steuernummer", "257/123/45678", {
          validFrom: "2024-02-01",
          note: "Bescheid vom 01.02.2024",
          documents: [
            {
              id: "d9",
              title: "Bescheid",
              link: "https://example.com/bescheid-2024",
              note: "",
              cloudFile: null,
            },
          ],
          earlier: [
            { id: "old", value: "111/111/11111", validFrom: null, note: "", documents: [] },
          ],
        }),
      ],
    },
    {
      id: "bank",
      title: "Geschäftskonto",
      validFrom: null,
      earlier: [],
      facts: [fact("iban", "IBAN", "")],
    },
  ],
  projects: [],
  applications: [],
  platforms: [
    {
      id: "agency",
      title: "Muster Vermittlung",
      validFrom: null,
      earlier: [],
      facts: [fact("fee", "Gebühr", "5 %")],
      contacts: [],
      documents: [],
    },
  ],
  clients: [
    {
      id: "acme",
      title: "Muster GmbH",
      validFrom: null,
      earlier: [],
      facts: [fact("city", "Ort", "Köln")],
      contacts: [
        {
          id: "p1",
          name: "Anna Beispiel",
          role: "",
          email: "",
          phone: "",
          note: "",
          reference: true,
        },
      ],
      documents: [],
    },
  ],
};

const INPUT: FactInput = {
  label: "Steuernummer",
  value: "257/555/00000",
  validFrom: "2026-09-01",
  note: "nach dem Umzug",
};

describe("newId", () => {
  it("gives a new ID for each call", () => {
    expect(newId()).toMatch(/^[0-9a-f]{16}$/);
    expect(newId()).not.toBe(newId());
  });
});

describe("groups", () => {
  it("adds an empty group at the end", () => {
    const next = addGroup(DATA, "groups", "g3", "Versicherungen");

    expect(next.groups.map((group) => group.title)).toEqual([
      "Steuer",
      "Geschäftskonto",
      "Versicherungen",
    ]);
    expect(next.groups[2]?.facts).toEqual([]);
    expect(next.clients).toBe(DATA.clients);
  });

  it("adds a client at the end of the clients, and leaves the groups", () => {
    const next = addGroup(DATA, "clients", "c2", "Beispiel AG");

    expect(next.clients.map((client) => client.title)).toEqual(["Muster GmbH", "Beispiel AG"]);
    expect(next.clients[1]?.contacts).toEqual([]);
    expect(next.groups).toBe(DATA.groups);
    expect(schema.validate.safeParse(next).success).toBe(true);
  });

  it("adds, changes and removes a platform, and leaves the other lists", () => {
    const added = addGroup(DATA, "platforms", "p2", "Beispiel Portal");
    expect(added.platforms.map((item) => item.title)).toEqual([
      "Muster Vermittlung",
      "Beispiel Portal",
    ]);
    expect(added.platforms[1]).toEqual({
      id: "p2",
      title: "Beispiel Portal",
      validFrom: null,
      earlier: [],
      facts: [],
      contacts: [],
      documents: [],
    });
    expect(added.clients).toBe(DATA.clients);
    expect(schema.validate.safeParse(added).success).toBe(true);

    expect(renameGroup(DATA, "agency", "Muster AG").platforms[0]?.title).toBe("Muster AG");
    expect(findFact(DATA, "fee")?.value).toBe("5 %");
    expect(removeFact(DATA, "fee").platforms[0]?.facts).toEqual([]);
    const removed = removeGroup(DATA, "agency");
    expect(removed.platforms).toEqual([]);
    expect(removed.clients).toEqual(DATA.clients);
  });

  it("renames and removes a client by its ID", () => {
    const renamed = renameGroup(DATA, "acme", "Muster AG").clients[0];
    expect(renamed?.title).toBe("Muster AG");
    expect(renamed?.contacts).toBe(DATA.clients[0]?.contacts);

    const next = removeGroup(DATA, "acme");
    expect(next.clients).toEqual([]);
    expect(next.groups.map((group) => group.id)).toEqual(["tax", "bank"]);
  });

  it("adds and changes a fact of a client", () => {
    const added = addFact(DATA, "acme", "f9", { ...INPUT, label: "Zeitraum", value: "2024" });
    expect(added.clients[0]?.facts.map((item) => item.label)).toEqual(["Ort", "Zeitraum"]);
    expect(added.clients[0]?.contacts.map((contact) => contact.name)).toEqual(["Anna Beispiel"]);
    expect(schema.validate.safeParse(added).success).toBe(true);

    const changed = changeFact(DATA, "city", { ...INPUT, label: "Ort", value: "Bonn" }, "kept");
    expect(findFact(changed, "city")).toMatchObject({
      value: "Bonn",
      earlier: [{ id: "kept", value: "Köln", validFrom: null, note: "", documents: [] }],
    });
    expect(removeFact(DATA, "city").clients[0]?.facts).toEqual([]);
  });

  it("renames only the group with the ID", () => {
    expect(renameGroup(DATA, "bank", "Konto").groups.map((group) => group.title)).toEqual([
      "Steuer",
      "Konto",
    ]);
  });

  it("removes a group with its facts", () => {
    const next = removeGroup(DATA, "tax");

    expect(next.groups.map((group) => group.id)).toEqual(["bank"]);
    expect(findFact(next, "vat")).toBeNull();
  });
});

describe("facts", () => {
  it("adds a fact at the end of its group", () => {
    const next = addFact(DATA, "bank", "bic", { ...INPUT, label: "BIC", value: "BYLADEM1001" });

    expect(next.groups[1]?.facts.map((item) => item.label)).toEqual(["IBAN", "BIC"]);
    expect(findFact(next, "bic")).toMatchObject({ value: "BYLADEM1001", earlier: [] });
    expect(next.groups[0]).toEqual(DATA.groups[0]);
    expect(schema.validate.safeParse(next).success).toBe(true);
  });

  it("corrects a fact and keeps its earlier values", () => {
    const next = changeFact(DATA, "number", INPUT, null);

    expect(findFact(next, "number")).toEqual({
      id: "number",
      ...INPUT,
      // A correction keeps the documents of the value.
      documents: [
        {
          id: "d9",
          title: "Bescheid",
          link: "https://example.com/bescheid-2024",
          note: "",
          cloudFile: null,
        },
      ],
      earlier: [{ id: "old", value: "111/111/11111", validFrom: null, note: "", documents: [] }],
    });
    expect(findFact(next, "vat")).toBe(findFact(DATA, "vat"));
  });

  it("keeps the old value with its first day, note and documents as the newest earlier value", () => {
    const next = changeFact(DATA, "number", INPUT, "kept");

    expect(findFact(next, "number")?.earlier).toEqual([
      {
        id: "kept",
        value: "257/123/45678",
        validFrom: "2024-02-01",
        note: "Bescheid vom 01.02.2024",
        documents: [
          {
            id: "d9",
            title: "Bescheid",
            link: "https://example.com/bescheid-2024",
            note: "",
            cloudFile: null,
          },
        ],
      },
      { id: "old", value: "111/111/11111", validFrom: null, note: "", documents: [] },
    ]);
    // The new value starts without documents.
    expect(findFact(next, "number")).toMatchObject({ note: INPUT.note, documents: [] });
    expect(schema.validate.safeParse(next).success).toBe(true);
  });

  it("changes one earlier value", () => {
    const input = {
      value: "111/111/00000",
      validFrom: "2020-05-01",
      note: "Erster Bescheid",
    };
    const next = changeEarlierValue(DATA, "number", "old", input);

    expect(findFact(next, "number")?.earlier).toEqual([{ id: "old", ...input, documents: [] }]);
    expect(findFact(next, "number")?.value).toBe("257/123/45678");
    expect(findFact(next, "vat")).toBe(findFact(DATA, "vat"));
    expect(changeEarlierValue(DATA, "number", "nothing", input)).toEqual(DATA);
    expect(schema.validate.safeParse(next).success).toBe(true);
  });

  it("does not keep an empty old value", () => {
    const next = changeFact(DATA, "iban", { ...INPUT, label: "IBAN" }, "kept");

    expect(findFact(next, "iban")?.earlier).toEqual([]);
  });

  it("removes a fact", () => {
    const next = removeFact(DATA, "vat");

    expect(next.groups[0]?.facts.map((item) => item.id)).toEqual(["number"]);
  });

  it("removes one earlier value", () => {
    const next = removeEarlierValue(DATA, "number", "old");

    expect(findFact(next, "number")?.earlier).toEqual([]);
    expect(findFact(next, "vat")).toBe(findFact(DATA, "vat"));
  });

  it("names the time of each earlier value", () => {
    const item = fact("a", "Adresse", "C", {
      validFrom: "2026-09-01",
      earlier: [
        { id: "b", value: "B", validFrom: "2024-02-01", note: "", documents: [] },
        { id: "a", value: "A", validFrom: null, note: "", documents: [] },
      ],
    });

    expect(earlierRangeText(item, 0)).toBe("01.02.2024 bis 01.09.2026");
    expect(earlierRangeText(item, 1)).toBe("bis 01.02.2024");
    expect(earlierRangeText({ ...item, validFrom: null, earlier: item.earlier.slice(1) }, 0)).toBe(
      "Früher",
    );
    expect(earlierRangeText(item, 5)).toBe("Früher");
  });

  it("names the number of facts", () => {
    expect(factCountText(0)).toBe("Noch keine Angaben");
    expect(factCountText(1)).toBe("1 Angabe");
    expect(factCountText(4)).toBe("4 Angaben");
  });

  it("asks before it removes a value, and names what goes away with it", () => {
    const vertrag = { link: "https://1drv.ms/b/c/vertrag" };
    const seite = { link: "https://www.bzst.de/" };
    expect(removeQuestion("Angabe „BIC“", [], 0)).toBe("Angabe „BIC“ löschen?");
    expect(removeQuestion("Angabe „Steuernummer“", [vertrag], 2)).toBe(
      "Angabe „Steuernummer“ löschen? Das löscht auch: 1 Dokument, 2 frühere Werte.",
    );
    expect(removeQuestion("Angabe „Website“", [seite, vertrag], 0)).toBe(
      "Angabe „Website“ löschen? Das löscht auch: 1 Dokument, 1 Link.",
    );
    expect(removeQuestion("Angabe „Name“", [], 3)).toBe(
      "Angabe „Name“ löschen? Das löscht auch: 3 frühere Werte.",
    );
  });

  it("knows whether a fact has a value", () => {
    expect(hasValue(fact("a", "IBAN", "DE02"))).toBe(true);
    expect(hasValue(fact("a", "IBAN", "  "))).toBe(false);
  });

  it("finds a fact in any group, or nothing", () => {
    expect(findFact(DATA, "iban")?.label).toBe("IBAN");
    expect(findFact(DATA, "missing")).toBeNull();
  });
});

describe("facts of an earlier state", () => {
  const STATE = { id: "s1", validFrom: null, facts: [fact("old-iban", "IBAN", "DE00 alt")] };
  const WITH_STATE: Business = {
    ...DATA,
    groups: DATA.groups.map((group) =>
      group.id === "bank" ? { ...group, earlier: [STATE] } : group,
    ),
  };

  it("finds, changes and removes a fact of an earlier state", () => {
    expect(findFact(WITH_STATE, "old-iban")?.value).toBe("DE00 alt");

    const input: FactInput = {
      label: "IBAN",
      value: "DE11 alt",
      validFrom: null,
      note: "",
    };
    const changed = changeFact(WITH_STATE, "old-iban", input, null);
    expect(changed.groups[1]?.earlier[0]?.facts[0]).toMatchObject({
      id: "old-iban",
      value: "DE11 alt",
    });
    expect(changed.groups[1]?.facts).toEqual(WITH_STATE.groups[1]?.facts);

    const kept = changeFact(WITH_STATE, "old-iban", input, "e1");
    expect(kept.groups[1]?.earlier[0]?.facts[0]?.earlier).toEqual([
      { id: "e1", value: "DE00 alt", validFrom: null, note: "", documents: [] },
    ]);
    expect(
      removeEarlierValue(kept, "old-iban", "e1").groups[1]?.earlier[0]?.facts[0]?.earlier,
    ).toEqual([]);

    expect(removeFact(WITH_STATE, "old-iban").groups[1]?.earlier[0]?.facts).toEqual([]);
  });

  it("adds a fact to an earlier state, and not to the facts of today", () => {
    const input: FactInput = {
      label: "BIC",
      value: "ALTDEFFXXX",
      validFrom: null,
      note: "",
    };
    const next = addFact(WITH_STATE, "s1", "old-bic", input);

    expect(next.groups[1]?.earlier[0]?.facts.map((item) => item.label)).toEqual(["IBAN", "BIC"]);
    expect(next.groups[1]?.facts).toEqual(WITH_STATE.groups[1]?.facts);
    expect(schema.validate.safeParse(next).success).toBe(true);
  });

  it("gives the time of an earlier state of a group", () => {
    const group = {
      validFrom: "2026-10-27",
      earlier: [{ validFrom: "2023-12-05" }, { validFrom: null }],
    };

    expect(earlierRangeText(group, 0)).toBe("05.12.2023 bis 27.10.2026");
    expect(earlierRangeText(group, 1)).toBe("bis 05.12.2023");
  });
});
