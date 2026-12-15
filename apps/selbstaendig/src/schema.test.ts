import { currentVersion } from "@pocket-apps/core/data-file";
import { describe, expect, it } from "vitest";
import { schema, type Fact } from "./schema.ts";

const FACT: Fact = {
  id: "f1",
  label: "Steuernummer",
  value: "257/123/45678",
  validFrom: "2026-09-01",
  note: "",
  documents: [
    { id: "d1", title: "Schreiben", link: "https://example.com/neu", note: "", cloudFile: null },
  ],
  earlier: [
    {
      id: "e1",
      value: "257/999/11111",
      validFrom: null,
      note: "",
      documents: [
        {
          id: "d0",
          title: "Schreiben",
          link: "https://example.com/alt",
          note: "",
          cloudFile: null,
        },
      ],
    },
  ],
};

function isValid(fact: unknown): boolean {
  return schema.validate.safeParse({
    groups: [{ id: "g1", title: "Steuer", validFrom: null, earlier: [], facts: [fact] }],
    clients: [],
    platforms: [],
    projects: [],
    applications: [],
  }).success;
}

describe("selbstaendig schema", () => {
  it("has the app ID of the data file", () => {
    expect(schema.app).toBe("selbstaendig");
  });

  it("is at version 6", () => {
    // When you add a migration, update this test and add a test for the migration.
    expect(currentVersion(schema)).toBe(7);
  });

  it("starts with the preset groups, and all their facts are empty", () => {
    const initial = schema.validate.parse(schema.initial());

    expect(initial.groups.map((group) => group.title)).toEqual([
      "Steuer",
      "Finanzamt",
      "Geschäftskonto",
      "Kreditkarte",
      "Steuerberater",
      "Adresse",
      "Auftritt im Netz",
    ]);
    expect(initial.groups[0]?.facts.map((fact) => fact.label)).toEqual([
      "Umsatzsteuer-ID",
      "Steuernummer",
    ]);
    expect(initial.groups.flatMap((group) => group.facts).every((fact) => fact.value === "")).toBe(
      true,
    );
    expect(initial.clients).toEqual([]);
    expect(initial.platforms).toEqual([]);
    expect(initial.applications).toEqual([]);
  });

  it("accepts an application with steps, and rejects one without a step or with a wrong step", () => {
    const step = {
      id: "s1",
      kind: "applied",
      day: "2026-12-01",
      note: "",
      documents: [
        { id: "d1", title: "Lebenslauf", link: "https://1drv.ms/b/cv", note: "", cloudFile: null },
      ],
    };
    const application = {
      id: "b1",
      title: "Data Engineer",
      company: "",
      platformId: null,
      rate: "",
      note: "",
      steps: [step],
      contacts: [],
    };
    const isApplication = (change: object) =>
      schema.validate.safeParse({
        groups: [],
        clients: [],
        platforms: [],
        projects: [],
        applications: [{ ...application, ...change }],
      }).success;

    expect(isApplication({})).toBe(true);
    expect(isApplication({ platformId: "a1", steps: [step, { ...step, id: "s2" }] })).toBe(true);
    expect(isApplication({ steps: [] })).toBe(false);
    expect(isApplication({ title: "" })).toBe(false);
    expect(isApplication({ steps: [{ ...step, kind: "hired" }] })).toBe(false);
    expect(isApplication({ steps: [{ ...step, day: "01.12.2026" }] })).toBe(false);
    expect(isApplication({ contacts: undefined })).toBe(false);
    expect(
      schema.validate.safeParse({ groups: [], clients: [], platforms: [], projects: [] }).success,
    ).toBe(false);
  });

  it("accepts a client with facts, and rejects a file without the list of clients", () => {
    const contact = {
      id: "p1",
      name: "Anna Beispiel",
      role: "Projektleiterin",
      email: "anna@example.com",
      phone: "0221 456-0",
      note: "",
      reference: true,
    };
    const document = {
      id: "d1",
      title: "Rahmenvertrag",
      link: "https://1drv.ms/b/abc",
      note: "",
      cloudFile: null,
    };
    const client = {
      id: "c1",
      title: "Muster GmbH",
      validFrom: null,
      earlier: [],
      facts: [FACT],
      contacts: [contact],
      documents: [document],
    };
    const clients = (change: object) => ({
      groups: [],
      clients: [{ ...client, ...change }],
      platforms: [],
      projects: [],
      applications: [],
    });

    expect(schema.validate.safeParse(clients({})).success).toBe(true);
    expect(
      schema.validate.safeParse({
        groups: [],
        clients: [],
        platforms: [client],
        projects: [],
        applications: [],
      }).success,
    ).toBe(true);
    expect(schema.validate.safeParse({ groups: [], platforms: [], projects: [] }).success).toBe(
      false,
    );
    expect(schema.validate.safeParse({ groups: [], clients: [], projects: [] }).success).toBe(
      false,
    );
    expect(schema.validate.safeParse(clients({ contacts: undefined })).success).toBe(false);
    expect(schema.validate.safeParse(clients({ documents: undefined })).success).toBe(false);
    expect(
      schema.validate.safeParse(clients({ documents: [{ ...document, link: "" }] })).success,
    ).toBe(false);
    expect(
      schema.validate.safeParse(clients({ documents: [{ ...document, title: "" }] })).success,
    ).toBe(false);
    expect(
      schema.validate.safeParse(clients({ contacts: [{ ...contact, name: "" }] })).success,
    ).toBe(false);
  });

  it("gives equal data for each new file", () => {
    expect(schema.initial()).toEqual(schema.initial());
  });

  it("accepts a fact with documents, a first day and an earlier value", () => {
    expect(isValid(FACT)).toBe(true);
    expect(isValid({ ...FACT, value: "", documents: [], validFrom: null, earlier: [] })).toBe(true);
  });

  it("accepts a project with and without a client and days, and rejects a wrong day", () => {
    const project = {
      id: "p1",
      title: "Datenplattform",
      clientId: "c1",
      platformId: null,
      start: "2024-02-01",
      end: null,
      role: "",
      description: "",
      tech: "",
      contactId: null,
      documents: [
        {
          id: "d1",
          title: "Angebot",
          link: "https://drive.google.com/file/d/1",
          note: "",
          cloudFile: null,
        },
      ],
    };
    const file = (change: object) => ({
      groups: [],
      clients: [],
      platforms: [],
      projects: [{ ...project, ...change }],
      applications: [],
    });

    expect(schema.validate.safeParse(file({})).success).toBe(true);
    expect(schema.validate.safeParse(file({ clientId: null, start: null })).success).toBe(true);
    expect(schema.validate.safeParse(file({ start: "01.02.2024" })).success).toBe(false);
    expect(schema.validate.safeParse(file({ title: "" })).success).toBe(false);
    expect(schema.validate.safeParse(file({ documents: undefined })).success).toBe(false);
    expect(schema.validate.safeParse({ groups: [], clients: [], platforms: [] }).success).toBe(
      false,
    );
    expect(schema.validate.parse(schema.initial()).projects).toEqual([]);
  });

  it("accepts a group with an earlier state, and rejects a wrong first day of a state", () => {
    const file = (state: object, validFrom: unknown = "2026-10-27") => ({
      groups: [{ id: "g1", title: "Finanzamt", validFrom, facts: [FACT], earlier: [state] }],
      clients: [],
      platforms: [],
      projects: [],
      applications: [],
    });
    const state = { id: "s1", validFrom: null, facts: [{ ...FACT, id: "f0" }] };

    expect(schema.validate.safeParse(file(state)).success).toBe(true);
    expect(schema.validate.safeParse(file({ ...state, validFrom: "2023-12-05" })).success).toBe(
      true,
    );
    expect(schema.validate.safeParse(file({ ...state, validFrom: "05.12.2023" })).success).toBe(
      false,
    );
    expect(schema.validate.safeParse(file({ ...state, id: "" })).success).toBe(false);
    expect(schema.validate.safeParse(file(state, "27.10.2026")).success).toBe(false);
    expect(
      schema.validate.safeParse({
        groups: [{ id: "g1", title: "Finanzamt", validFrom: null, facts: [] }],
        clients: [],
        platforms: [],
        projects: [],
        applications: [],
      }).success,
    ).toBe(false);
  });

  it("rejects a fact without a label", () => {
    expect(isValid({ ...FACT, label: "" })).toBe(false);
  });

  it("rejects a document with a link that the browser must not open", () => {
    const document = {
      id: "d1",
      title: "Schreiben",
      link: "https://example.com/neu",
      note: "",
      cloudFile: null,
    };

    expect(isValid({ ...FACT, documents: [{ ...document, link: "javascript:alert(1)" }] })).toBe(
      false,
    );
    expect(isValid({ ...FACT, documents: [{ ...document, link: "www.example.com" }] })).toBe(false);
    expect(isValid({ ...FACT, documents: [{ ...document, title: "" }] })).toBe(false);
  });

  it("rejects a first day that is not an ISO day", () => {
    expect(isValid({ ...FACT, validFrom: "01.09.2026" })).toBe(false);
  });

  it("rejects an empty earlier value, and one without a list of documents", () => {
    const earlier = { id: "e1", value: "257/999/11111", validFrom: null, note: "", documents: [] };

    expect(isValid({ ...FACT, earlier: [earlier] })).toBe(true);
    expect(isValid({ ...FACT, earlier: [{ ...earlier, value: "" }] })).toBe(false);
    expect(
      isValid({ ...FACT, earlier: [{ id: "e1", value: "1", validFrom: null, note: "" }] }),
    ).toBe(false);
  });
});
