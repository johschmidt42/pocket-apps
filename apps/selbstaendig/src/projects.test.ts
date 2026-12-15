import { describe, expect, it } from "vitest";
import { removeGroup } from "./facts.ts";
import {
  addProject,
  changeProject,
  contactPartners,
  durationText,
  entryKind,
  newestFirst,
  periodText,
  projectContact,
  projectsOf,
  removeProject,
  type ProjectInput,
} from "./projects.ts";
import { schema, type Business, type Project } from "./schema.ts";

function project(id: string, more: Partial<Project> = {}): Project {
  return {
    id,
    title: `Projekt ${id}`,
    clientId: null,
    platformId: null,
    start: null,
    end: null,
    role: "",
    description: "",
    tech: "",
    contactId: null,
    documents: [],
    ...more,
  };
}

const DATA: Business = {
  groups: [{ id: "g1", title: "Steuer", validFrom: null, earlier: [], facts: [] }],
  clients: [
    {
      id: "c1",
      title: "Muster GmbH",
      validFrom: null,
      earlier: [],
      facts: [],
      contacts: [],
      documents: [],
    },
  ],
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
  applications: [],
  projects: [
    project("old", { clientId: "c1", start: "2024-02-01", end: "2024-12-31" }),
    project("new", { clientId: "c1", platformId: "a1", start: "2025-01-01" }),
    project("undated"),
  ],
};

const INPUT: ProjectInput = {
  title: "Datenplattform",
  clientId: "c1",
  platformId: null,
  start: "2026-01-01",
  end: null,
  role: "Data Engineer",
  description: "Aufbau einer Plattform.",
  tech: "Python, SQL",
  contactId: null,
};

describe("projects", () => {
  it("adds a project at the end", () => {
    const next = addProject(DATA, "p4", INPUT);

    expect(next.projects.at(-1)).toEqual({ ...INPUT, id: "p4", documents: [] });
    expect(next.projects).toHaveLength(4);
    expect(schema.validate.safeParse(next).success).toBe(true);
  });

  it("changes only the project with the ID, and keeps the ID and the documents", () => {
    const document = {
      id: "d1",
      title: "Vertrag",
      link: "https://1drv.ms/b/abc",
      note: "",
      cloudFile: null,
    };
    const withDocument = {
      ...DATA,
      projects: DATA.projects.map((item) =>
        item.id === "old" ? { ...item, documents: [document] } : item,
      ),
    };
    const next = changeProject(withDocument, "old", INPUT);

    expect(next.projects[0]).toEqual({ ...INPUT, id: "old", documents: [document] });
    expect(next.projects[1]).toBe(withDocument.projects[1]);
  });

  it("removes a project", () => {
    expect(removeProject(DATA, "old").projects.map((item) => item.id)).toEqual(["new", "undated"]);
  });

  it("shows the newest first day first, and a project without a first day at the end", () => {
    expect(newestFirst(DATA.projects).map((item) => item.id)).toEqual(["new", "old", "undated"]);
    expect(DATA.projects.map((item) => item.id)).toEqual(["old", "new", "undated"]);
  });

  it("gives the projects of a client and of a platform", () => {
    expect(projectsOf(DATA, "c1").map((item) => item.id)).toEqual(["new", "old"]);
    expect(projectsOf(DATA, "a1").map((item) => item.id)).toEqual(["new"]);
    expect(projectsOf(DATA, "g1")).toEqual([]);
  });

  it("finds a client, a platform and a project by the ID, but no group", () => {
    expect(entryKind(DATA, "c1")).toBe("clients");
    expect(entryKind(DATA, "a1")).toBe("platforms");
    expect(entryKind(DATA, "new")).toBe("projects");
    expect(entryKind(DATA, "g1")).toBeNull();
  });

  it("gives the contacts of the client and of the platform of a project", () => {
    const person = (id: string) => ({
      id,
      name: `Person ${id}`,
      role: "",
      email: "",
      phone: "",
      note: "",
      reference: false,
    });
    const [client] = DATA.clients;
    const [platform] = DATA.platforms;
    const partners = {
      clients: [{ ...client!, contacts: [person("k1")] }],
      platforms: [{ ...platform!, contacts: [person("k2")] }],
    };

    expect(contactPartners(partners, "c1", "a1").map((item) => item.id)).toEqual(["c1", "a1"]);
    expect(contactPartners(partners, null, "a1").map((item) => item.id)).toEqual(["a1"]);
    expect(contactPartners(DATA, "c1", "a1")).toEqual([]);

    const ofProject = (contactId: string | null, clientId: string | null = "c1") =>
      projectContact(partners, { clientId, platformId: "a1", contactId });
    expect(ofProject("k1")).toEqual({ contact: person("k1"), partner: partners.clients[0] });
    expect(ofProject("k2")?.partner.id).toBe("a1");
    expect(ofProject(null)).toBeNull();
    expect(ofProject("gone")).toBeNull();
    // The contact of a client that the project no longer names is not its contact.
    expect(ofProject("k1", null)).toBeNull();
  });

  it("removes the link of a project when its client or platform goes away", () => {
    const withoutClient = removeGroup(DATA, "c1");
    expect(withoutClient.projects.map((item) => item.clientId)).toEqual([null, null, null]);
    expect(withoutClient.projects[1]?.platformId).toBe("a1");

    expect(removeGroup(DATA, "a1").projects[1]).toMatchObject({ clientId: "c1", platformId: null });
    expect(removeGroup(DATA, "g1").projects).toEqual(DATA.projects);
  });

  it("finds an application by the ID, and removes its link to a platform that goes away", () => {
    const application = {
      id: "b1",
      title: "Data Engineer",
      company: "",
      platformId: "a1",
      rate: "",
      note: "",
      steps: [{ id: "s1", kind: "applied" as const, day: "2026-12-01", note: "", documents: [] }],
      contacts: [],
    };
    const data = { ...DATA, applications: [application] };

    expect(entryKind(data, "b1")).toBe("applications");
    expect(removeGroup(data, "a1").applications[0]?.platformId).toBeNull();
    expect(removeGroup(data, "c1").applications[0]?.platformId).toBe("a1");
  });
});

describe("periodText", () => {
  it("names the months of the first and the last day", () => {
    expect(periodText("2024-02-01", "2024-12-31")).toBe("02/2024 – 12/2024");
  });

  it("says that a project without a last day runs", () => {
    expect(periodText("2025-01-01", null)).toBe("seit 01/2025");
  });

  it("leaves out a day that is not known", () => {
    expect(periodText(null, "2024-12-31")).toBe("bis 12/2024");
    expect(periodText(null, null)).toBe("");
  });
});

describe("durationText", () => {
  it("counts each month that the project touches", () => {
    expect(durationText("2024-02-01", "2024-12-31", "2026-12-07")).toBe("11 Monate");
    expect(durationText("2024-02-15", "2024-02-20", "2026-12-07")).toBe("1 Monat");
  });

  it("counts years and months", () => {
    expect(durationText("2024-01-01", "2024-12-31", "2026-12-07")).toBe("1 Jahr");
    expect(durationText("2023-01-01", "2025-03-31", "2026-12-07")).toBe("2 Jahre 3 Monate");
    expect(durationText("2024-01-01", "2025-01-31", "2026-12-07")).toBe("1 Jahr 1 Monat");
  });

  it("counts a project without a last day until today", () => {
    expect(durationText("2025-01-01", null, "2026-12-07")).toBe("2 Jahre");
  });

  it("gives nothing without a first day, or for a last day before the first day", () => {
    expect(durationText(null, "2024-12-31", "2026-12-07")).toBe("");
    expect(durationText("2025-01-01", "2024-12-31", "2026-12-07")).toBe("");
    expect(durationText("2027-01-01", null, "2026-12-07")).toBe("");
  });
});
