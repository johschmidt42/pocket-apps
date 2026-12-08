import { createDataFileStore, defineDataSchema } from "@pocket-apps/core/data-file";
import { z } from "zod";
import { presetGroups } from "./presets.ts";
import { isLink } from "./values.ts";

/** A value that a fact had before a change, for example the old tax number. */
const earlierValueSchema = z.object({
  id: z.string().min(1),
  value: z.string().min(1),
  /** The first day of this value. `null`: the day is not known. */
  validFrom: z.iso.date().nullable(),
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
  /** A web address that shows where the value comes from, or an empty text. */
  link: z.string().refine((text) => text === "" || isLink(text), {
    message: "A link is empty or starts with http:// or https://.",
  }),
  note: z.string(),
  /** The values before the value of today. The newest is first. */
  earlier: z.array(earlierValueSchema),
});

/** A group of facts, for example "Steuer". */
const groupSchema = z.object({
  id: z.string().min(1),
  title: z.string().min(1),
  /** The order of the array is the order on the screen. */
  facts: z.array(factSchema),
});

/** A link to a document that lies in another place, for example a contract in OneDrive. */
const documentLinkSchema = z.object({
  id: z.string().min(1),
  /** The name that the screen shows, for example "Rahmenvertrag". */
  title: z.string().min(1),
  /** The web address of the file or of the folder. */
  link: z.string().refine(isLink, { message: "A link starts with http:// or https://." }),
  note: z.string(),
});

/** A person at a partner, for example the contact for a project. */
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
  /** The links to the documents of the project, in the order of the screen. */
  documents: z.array(documentLinkSchema),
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
});

export type EarlierValue = z.infer<typeof earlierValueSchema>;
export type Fact = z.infer<typeof factSchema>;
export type Group = z.infer<typeof groupSchema>;
export type Contact = z.infer<typeof contactSchema>;
export type DocumentLink = z.infer<typeof documentLinkSchema>;
export type Partner = z.infer<typeof partnerSchema>;
export type Project = z.infer<typeof projectSchema>;
export type Business = z.infer<typeof businessSchema>;

export const schema = defineDataSchema<Business>({
  app: "selbstaendig",
  validate: businessSchema,
  initial: () => ({ groups: presetGroups(), clients: [], platforms: [], projects: [] }),
  // Version 1 has no migrations. Append new ones at the end. Never change old ones.
  migrations: [],
});

export const { DataFileProvider, useDataFile } = createDataFileStore(schema, {
  app: __POCKET_APP__,
});
