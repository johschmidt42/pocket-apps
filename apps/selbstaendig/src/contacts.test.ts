import { describe, expect, it } from "vitest";
import {
  addContact,
  changeContact,
  contactCount,
  findContactOwner,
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
  applications: [],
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

  it("removes the contact from the projects that name it", () => {
    const project = {
      id: "j1",
      title: "Datenplattform",
      clientId: "c1",
      platformId: null,
      start: null,
      end: null,
      role: "",
      description: "",
      tech: "",
      contactId: "p1",
      documents: [],
    };
    const data = { ...DATA, projects: [project, { ...project, id: "j2", contactId: "p9" }] };

    expect(removeContact(data, "p1").projects.map((item) => item.contactId)).toEqual([null, "p9"]);
  });
});

describe("contacts of an application", () => {
  const data: Business = {
    ...DATA,
    applications: [
      {
        id: "b1",
        title: "Data Engineer",
        company: "",
        platformId: "a1",
        rate: "",
        note: "",
        steps: [{ id: "s1", kind: "applied", day: "2026-12-01", note: "", documents: [] }],
        contacts: [],
      },
    ],
  };

  it("adds, changes and removes a contact of an application", () => {
    const added = addContact(data, "b1", "k1", INPUT);
    expect(added.applications[0]?.contacts).toEqual([{ ...INPUT, id: "k1" }]);
    expect(added.clients).toEqual(data.clients);
    expect(findContactOwner(added, "b1")?.title).toBe("Data Engineer");

    const changed = changeContact(added, "k1", { ...INPUT, name: "Anna Muster" });
    expect(changed.applications[0]?.contacts[0]?.name).toBe("Anna Muster");
    expect(removeContact(changed, "k1").applications[0]?.contacts).toEqual([]);
  });
});

describe("contactCount", () => {
  it("counts the contacts of a client or a platform, and gives 0 for another ID", () => {
    expect(contactCount(DATA, "c1")).toBe(1);
    expect(contactCount(DATA, "a1")).toBe(0);
    expect(contactCount(DATA, "missing")).toBe(0);
    expect(findContactOwner(DATA, "a1")?.title).toBe("Muster Vermittlung");
    expect(findContactOwner(DATA, "missing")).toBeNull();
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
