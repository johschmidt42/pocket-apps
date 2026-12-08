import { currentVersion } from "@pocket-apps/core/data-file";
import { describe, expect, it } from "vitest";
import { schema, type Fact } from "./schema.ts";

const FACT: Fact = {
  id: "f1",
  label: "Steuernummer",
  value: "257/123/45678",
  validFrom: "2026-09-01",
  link: "https://www.finanzamt.bayern.de/",
  note: "",
  earlier: [{ id: "e1", value: "257/999/11111", validFrom: null }],
};

function isValid(fact: unknown): boolean {
  return schema.validate.safeParse({
    groups: [{ id: "g1", title: "Steuer", facts: [fact] }],
    clients: [],
    platforms: [],
    projects: [],
  }).success;
}

describe("selbstaendig schema", () => {
  it("has the app ID of the data file", () => {
    expect(schema.app).toBe("selbstaendig");
  });

  it("is at version 1", () => {
    // When you add a migration, update this test and add a test for the migration.
    expect(currentVersion(schema)).toBe(1);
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
    };
    const client = {
      id: "c1",
      title: "Muster GmbH",
      facts: [FACT],
      contacts: [contact],
      documents: [document],
    };
    const clients = (change: object) => ({
      groups: [],
      clients: [{ ...client, ...change }],
      platforms: [],
      projects: [],
    });

    expect(schema.validate.safeParse(clients({})).success).toBe(true);
    expect(
      schema.validate.safeParse({ groups: [], clients: [], platforms: [client], projects: [] })
        .success,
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

  it("accepts a fact with a link, a first day and an earlier value", () => {
    expect(isValid(FACT)).toBe(true);
    expect(isValid({ ...FACT, value: "", link: "", validFrom: null, earlier: [] })).toBe(true);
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
      documents: [
        { id: "d1", title: "Angebot", link: "https://drive.google.com/file/d/1", note: "" },
      ],
    };
    const file = (change: object) => ({
      groups: [],
      clients: [],
      platforms: [],
      projects: [{ ...project, ...change }],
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

  it("rejects a fact without a label", () => {
    expect(isValid({ ...FACT, label: "" })).toBe(false);
  });

  it("rejects a link that the browser must not open", () => {
    expect(isValid({ ...FACT, link: "javascript:alert(1)" })).toBe(false);
    expect(isValid({ ...FACT, link: "www.example.com" })).toBe(false);
  });

  it("rejects a first day that is not an ISO day", () => {
    expect(isValid({ ...FACT, validFrom: "01.09.2026" })).toBe(false);
  });

  it("rejects an empty earlier value", () => {
    expect(isValid({ ...FACT, earlier: [{ id: "e1", value: "", validFrom: null }] })).toBe(false);
  });
});
