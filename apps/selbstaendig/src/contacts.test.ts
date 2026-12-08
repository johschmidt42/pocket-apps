import { describe, expect, it } from "vitest";
import {
  addContact,
  changeContact,
  contactCount,
  findPartner,
  initials,
  phoneAddress,
  removeContact,
  type ContactInput,
} from "./contacts.ts";
import { schema, type Business } from "./schema.ts";

const ANNA = {
  id: "p1",
  name: "Anna Beispiel",
  role: "Projektleiterin",
  email: "anna@example.com",
  phone: "0221 456-0",
  note: "",
  reference: true,
};

const DATA: Business = {
  groups: [],
  projects: [],
  platforms: [
    {
      id: "a1",
      title: "Muster Vermittlung",
      validFrom: null,
      earlier: [],
      facts: [],
      contacts: [],
      documents: [],
    },
  ],
  clients: [
    {
      id: "c1",
      title: "Muster GmbH",
      validFrom: null,
      earlier: [],
      facts: [],
      contacts: [ANNA],
      documents: [],
    },
    {
      id: "c2",
      title: "Beispiel AG",
      validFrom: null,
      earlier: [],
      facts: [],
      contacts: [],
      documents: [],
    },
  ],
};

const INPUT: ContactInput = {
  name: "Ben Muster",
  role: "",
  email: "",
  phone: "+49 170 1234567",
  note: "Einkauf",
  reference: false,
};

describe("contacts", () => {
  it("adds a contact at the end of the contacts of one client", () => {
    const next = addContact(DATA, "c1", "p2", INPUT);

    expect(next.clients[0]?.contacts).toEqual([ANNA, { ...INPUT, id: "p2" }]);
    expect(next.clients[1]?.contacts).toEqual([]);
    expect(schema.validate.safeParse(next).success).toBe(true);
  });

  it("adds, changes and removes a contact of a platform", () => {
    const added = addContact(DATA, "a1", "p3", INPUT);
    expect(added.platforms[0]?.contacts).toEqual([{ ...INPUT, id: "p3" }]);
    expect(added.clients[0]?.contacts).toEqual([ANNA]);

    const changed = changeContact(added, "p3", { ...INPUT, name: "Ben M." });
    expect(changed.platforms[0]?.contacts[0]?.name).toBe("Ben M.");
    expect(removeContact(changed, "p3").platforms[0]?.contacts).toEqual([]);
  });

  it("changes only the contact with the ID, and keeps the ID", () => {
    const next = changeContact(addContact(DATA, "c2", "p2", INPUT), "p1", INPUT);

    expect(next.clients[0]?.contacts).toEqual([{ ...INPUT, id: "p1" }]);
    expect(next.clients[1]?.contacts).toEqual([{ ...INPUT, id: "p2" }]);
  });

  it("removes a contact", () => {
    expect(removeContact(DATA, "p1").clients[0]?.contacts).toEqual([]);
    expect(removeContact(DATA, "missing").clients[0]?.contacts).toEqual([ANNA]);
  });
});

describe("contactCount", () => {
  it("counts the contacts of a client or a platform, and gives 0 for another ID", () => {
    expect(contactCount(DATA, "c1")).toBe(1);
    expect(contactCount(DATA, "a1")).toBe(0);
    expect(contactCount(DATA, "missing")).toBe(0);
    expect(findPartner(DATA, "a1")?.title).toBe("Muster Vermittlung");
    expect(findPartner(DATA, "missing")).toBeNull();
  });
});

describe("initials", () => {
  it("gives the first letters of the first and the last word", () => {
    expect(initials("Anna Maria Beispiel")).toBe("AB");
    expect(initials("  ben  muster ")).toBe("BM");
  });

  it("gives one letter for one word, and nothing for an empty name", () => {
    expect(initials("Cher")).toBe("C");
    expect(initials("")).toBe("");
  });
});

describe("phoneAddress", () => {
  it("keeps only the digits and the plus sign", () => {
    expect(phoneAddress("0221 456-0")).toBe("02214560");
    expect(phoneAddress("+49 (170) 123 45 67")).toBe("+491701234567");
  });

  it("leaves out the zero in brackets after a country code", () => {
    expect(phoneAddress("+49 (0) 221 456")).toBe("+49221456");
    expect(phoneAddress("(0) 221 456")).toBe("0221456");
  });
});
