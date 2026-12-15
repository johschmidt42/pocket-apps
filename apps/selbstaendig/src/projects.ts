import type { Business, Contact, Partner, Project } from "./schema.ts";

/** The fields of a project that the user types in the project dialog. */
export type ProjectInput = Omit<Project, "id" | "documents">;

/** Adds a project without documents at the end. */
export function addProject(data: Business, id: string, input: ProjectInput): Business {
  return { ...data, projects: [...data.projects, { ...input, id, documents: [] }] };
}

/** Changes the fields of the project `projectId`. The project keeps its documents. */
export function changeProject(data: Business, projectId: string, input: ProjectInput): Business {
  return {
    ...data,
    projects: data.projects.map((project) =>
      project.id === projectId ? { ...project, ...input } : project,
    ),
  };
}

export function removeProject(data: Business, projectId: string): Business {
  return { ...data, projects: data.projects.filter((project) => project.id !== projectId) };
}

/** The clients and the platforms that a project can name. */
type Partners = { clients: readonly Partner[]; platforms: readonly Partner[] };

/** The client and the platform with the IDs, if they have contacts: the partners of a contact. */
export function contactPartners(
  partners: Partners,
  clientId: string | null,
  platformId: string | null,
): Partner[] {
  const client = partners.clients.find((item) => item.id === clientId);
  const platform = partners.platforms.find((item) => item.id === platformId);
  return [client, platform].filter(
    (partner): partner is Partner => partner !== undefined && partner.contacts.length > 0,
  );
}

/** The contact of a project, with the client or the platform that has it. */
export type ProjectContact = { contact: Contact; partner: Partner };

/**
 * The contact of a project, with the partner that has it. `null`: the project has no contact, or
 * the contact is not at its client or its platform.
 */
export function projectContact(
  partners: Partners,
  project: Pick<Project, "clientId" | "platformId" | "contactId">,
): ProjectContact | null {
  for (const partner of contactPartners(partners, project.clientId, project.platformId)) {
    const contact = partner.contacts.find((item) => item.id === project.contactId);
    if (contact) return { contact, partner };
  }
  return null;
}

/** The projects with the newest first day first. A project without a first day is at the end. */
export function newestFirst(projects: readonly Project[]): Project[] {
  return projects.toSorted((a, b) => (b.start ?? "").localeCompare(a.start ?? ""));
}

/** The projects of a client or of a platform, the newest first. */
export function projectsOf(data: Business, partnerId: string): Project[] {
  return newestFirst(
    data.projects.filter(
      (project) => project.clientId === partnerId || project.platformId === partnerId,
    ),
  );
}

/** The kind of an item that has its own page. */
export type EntryKind = "clients" | "platforms" | "projects" | "applications";

/**
 * The kind of the item with the ID `id`: a client, a platform, a project or an application.
 * `null`: no such item.
 */
export function entryKind(data: Business, id: string): EntryKind | null {
  const kinds = ["clients", "platforms", "projects", "applications"] satisfies EntryKind[];
  return kinds.find((kind) => data[kind].some((entry) => entry.id === id)) ?? null;
}

/** The month of an ISO day: "2024-02-01" gives "02/2024". */
function monthText(day: string): string {
  const [year = "", month = ""] = day.split("-");
  return `${month}/${year}`;
}

/**
 * The time of a project as text: "02/2024 – 12/2024". Without a last day the project runs:
 * "seit 01/2025". A day that is not known is left out: "bis 12/2024" or "".
 */
export function periodText(start: string | null, end: string | null): string {
  if (start !== null && end !== null) return `${monthText(start)} – ${monthText(end)}`;
  if (start !== null) return `seit ${monthText(start)}`;
  if (end !== null) return `bis ${monthText(end)}`;
  return "";
}

/** The number of a month since the year 0: "2024-02-01" gives 2024 * 12 + 1. */
function monthNumber(day: string): number {
  const [year = "0", month = "1"] = day.split("-");
  return Number(year) * 12 + Number(month) - 1;
}

/**
 * How long a project is, in months that it touches: February to December is "11 Monate".
 * A project without a last day counts until `today`. "": the first day is not known, or the last
 * day is before the first day.
 */
export function durationText(start: string | null, end: string | null, today: string): string {
  if (start === null) return "";
  const months = monthNumber(end ?? today) - monthNumber(start) + 1;
  if (months < 1) return "";
  const years = Math.floor(months / 12);
  const rest = months % 12;
  const yearsText = years === 0 ? "" : years === 1 ? "1 Jahr" : `${String(years)} Jahre`;
  const restText = rest === 0 ? "" : rest === 1 ? "1 Monat" : `${String(rest)} Monate`;
  return [yearsText, restText].filter((part) => part !== "").join(" ");
}
