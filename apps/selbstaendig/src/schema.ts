import { createDataFileStore, defineDataSchema } from "@pocket-apps/core/data-file";
import { z } from "zod";
import { toV2 } from "./migrations/to-v2.ts";
import { toV3 } from "./migrations/to-v3.ts";
import { toV4 } from "./migrations/to-v4.ts";
import { toV5 } from "./migrations/to-v5.ts";
import { toV6 } from "./migrations/to-v6.ts";
import { toV7 } from "./migrations/to-v7.ts";
import { presetGroups } from "./presets.ts";
import { isLink } from "./values.ts";

/**
 * The file of a link in OneDrive or Dropbox, as it was when the user picked it, or at the last
 * check. The ID finds the file again after a move; the folder helps the user to find the file
 * when it is gone.
 */
const cloudFileSchema = z.object({
  service: z.enum(["onedrive", "dropbox"]),
  /** The ID of the file in the cloud. It stays the same after a move and a new name. */
  fileId: z.string().min(1),
  /** The folder of the file, for example "/Steuer/2024". "": the cloud did not tell. */
  folder: z.string(),
  /** The name of the file in the cloud, for example "Bescheid 2024.pdf". */
  fileName: z.string(),
  /**
   * False: at the last check the cloud had no such file, or it was in the recycle bin. Then the
   * folder and the name are from the check before.
   */
  found: z.boolean(),
  /** The time of the last check. */
  checkedAt: z.iso.datetime(),
});

/** A link to a document that lies in another place, for example a contract in OneDrive. */
const documentLinkSchema = z.object({
  id: z.string().min(1),
  /** The name that the screen shows, for example "Rahmenvertrag". */
  title: z.string().min(1),
  /**
   * The web address of the file or of the folder. For a file in Dropbox it has the path at the
   * last check: `useCurrentLink` gives the address of today.
   */
  link: z.string().refine(isLink, { message: "A link starts with http:// or https://." }),
  note: z.string(),
  /** The file in the cloud. `null`: a link to another place, or a pasted link without a check. */
  cloudFile: cloudFileSchema.nullable(),
});

/**
 * A value that a fact had before a change, for example the old tax number. It keeps its own note
 * and documents, for example the old letter of the tax office.
 */
const earlierValueSchema = z.object({
  id: z.string().min(1),
  value: z.string().min(1),
  /** The first day of this value. `null`: the day is not known. */
  validFrom: z.iso.date().nullable(),
  note: z.string(),
  /** The links to the documents that show this value, in the order of the screen. */
  documents: z.array(documentLinkSchema),
});

/** One fact of the business, for example the VAT ID or the IBAN of the business account. */
const factSchema = z.object({
  id: z.string().min(1),
  /** The name of the fact, for example "Steuernummer". */
  label: z.string().min(1),
  /** The value of today. Empty: the user did not fill it in yet. */
  value: z.string(),
  /** The first day of the value of today. `null`: the day is not known. */
  validFrom: z.iso.date().nullable(),
  note: z.string(),
  /** The links to the documents that show the value of today, in the order of the screen. */
  documents: z.array(documentLinkSchema),
  /** The values before the value of today. The newest is first. */
  earlier: z.array(earlierValueSchema),
});

/**
 * The facts that a group had before a change of the whole entry, for example the tax office
 * before a move. An earlier state ends on the first day of the next state.
 */
const earlierStateSchema = z.object({
  id: z.string().min(1),
  /** The first day of this state. `null`: the day is not known. */
  validFrom: z.iso.date().nullable(),
  /** The order of the array is the order on the screen. */
  facts: z.array(factSchema),
});

/** A group of facts, for example "Steuer". */
const groupSchema = z.object({
  id: z.string().min(1),
  title: z.string().min(1),
  /** The first day of the facts of today, after a change of the whole entry. `null`: not known. */
  validFrom: z.iso.date().nullable(),
  /** The facts of today. The order of the array is the order on the screen. */
  facts: z.array(factSchema),
  /** The states before the facts of today. The newest is first. */
  earlier: z.array(earlierStateSchema),
});

/** A person at a partner or in an application, for example the contact for a project. */
const contactSchema = z.object({
  id: z.string().min(1),
  name: z.string().min(1),
  /** What the person does at the partner, or an empty text. */
  role: z.string(),
  email: z.string(),
  phone: z.string(),
  note: z.string(),
  /** True if the user can name the person as a reference for the work. */
  reference: z.boolean(),
});

/**
 * A partner of the business: a client, or a platform that offers projects (an agency or a
 * portal). It is a group of facts with the name of the partner as title, and the persons there.
 */
const partnerSchema = groupSchema.extend({
  /** The order of the array is the order on the screen. */
  contacts: z.array(contactSchema),
  /** The links to the documents of the partner, in the order of the screen. */
  documents: z.array(documentLinkSchema),
});

/** A project: work for a client in a time. */
const projectSchema = z.object({
  id: z.string().min(1),
  title: z.string().min(1),
  /** The ID of the client in `clients`. `null`: the user picked no client. */
  clientId: z.string().nullable(),
  /** The ID of the platform that arranged the project. `null`: a direct contract, or not picked. */
  platformId: z.string().nullable(),
  /** The first day. `null`: the day is not known. */
  start: z.iso.date().nullable(),
  /** The last day. `null`: the project runs, or the day is not known. */
  end: z.iso.date().nullable(),
  /** What the user was in the project, for example "Data Engineer", or an empty text. */
  role: z.string(),
  /** What the project was about. */
  description: z.string(),
  /** The tools and languages, as free text. */
  tech: z.string(),
  /**
   * The ID of the contact for the project: a contact of its client or of its platform. `null`: the
   * user picked no contact.
   */
  contactId: z.string().nullable(),
  /** The links to the documents of the project, in the order of the screen. */
  documents: z.array(documentLinkSchema),
});

/**
 * What can happen in an application. The newest step of an application is its status. The order
 * is the order of the select box.
 */
export const STEP_KINDS = [
  "applied",
  "contacted",
  "replied",
  "followedUp",
  "presented",
  "interview",
  "accepted",
  "rejected",
  "withdrawn",
  "ghosted",
] as const;

/** One step of an application, for example "the platform showed the profile to the client". */
const applicationStepSchema = z.object({
  id: z.string().min(1),
  kind: z.enum(STEP_KINDS),
  /** The day of the step. A talk that the partners planned can be in the future. */
  day: z.iso.date(),
  note: z.string(),
  /** The links to the documents that the other side got with this step, for example the CV. */
  documents: z.array(documentLinkSchema),
});

/**
 * An application for a project: the user applied, or a platform or a client asked the user. It
 * has at least one step.
 */
const applicationSchema = z.object({
  id: z.string().min(1),
  title: z.string().min(1),
  /** The company that has the project, or an empty text: a platform does not always name it. */
  company: z.string(),
  /** The ID of the platform between the user and the company. `null`: direct, or not picked. */
  platformId: z.string().nullable(),
  /** The rate that the user named, as free text, for example "95 € pro Stunde". */
  rate: z.string(),
  note: z.string(),
  /** The steps in the order in which the user added them. The screen sorts them by their day. */
  steps: z.array(applicationStepSchema).min(1),
  /** The persons of this application. The order of the array is the order on the screen. */
  contacts: z.array(contactSchema),
});

const businessSchema = z.object({
  /** The master data. The order of the array is the order on the screen. */
  groups: z.array(groupSchema),
  /** The clients. The order of the array is the order on the screen. */
  clients: z.array(partnerSchema),
  /** The agencies and portals. The order of the array is the order on the screen. */
  platforms: z.array(partnerSchema),
  /** The projects, in the order in which the user added them. The screen shows the newest first. */
  projects: z.array(projectSchema),
  /** The applications, in the order in which the user added them. The screen sorts them. */
  applications: z.array(applicationSchema),
});

export type EarlierValue = z.infer<typeof earlierValueSchema>;
export type Fact = z.infer<typeof factSchema>;
export type EarlierState = z.infer<typeof earlierStateSchema>;
export type Group = z.infer<typeof groupSchema>;
export type Contact = z.infer<typeof contactSchema>;
export type DocumentLink = z.infer<typeof documentLinkSchema>;
export type CloudFile = z.infer<typeof cloudFileSchema>;
export type Partner = z.infer<typeof partnerSchema>;
export type Project = z.infer<typeof projectSchema>;
export type StepKind = (typeof STEP_KINDS)[number];
export type ApplicationStep = z.infer<typeof applicationStepSchema>;
export type Application = z.infer<typeof applicationSchema>;
export type Business = z.infer<typeof businessSchema>;

export const schema = defineDataSchema<Business>({
  app: "selbstaendig",
  validate: businessSchema,
  initial: () => ({
    groups: presetGroups(),
    clients: [],
    platforms: [],
    projects: [],
    applications: [],
  }),
  // Append new migrations at the end. Never change old ones.
  migrations: [toV2, toV3, toV4, toV5, toV6, toV7],
});

export const { DataFileProvider, useDataFile } = createDataFileStore(schema, {
  app: __POCKET_APP__,
});
