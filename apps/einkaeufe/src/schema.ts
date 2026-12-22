import { AiSettingsButton } from "@pocket-apps/core/ai";
import { createDataFileStore, defineDataSchema } from "@pocket-apps/core/data-file";
import { MAX_CENTS } from "@pocket-apps/core/euro";
import { z } from "zod";

const amountSchema = z.number().int().min(-MAX_CENTS).max(MAX_CENTS);

/** What an article is. The order is the order of the chart colors. `other` is gray. */
export const CATEGORIES = [
  "produce",
  "dairy",
  "meat",
  "pantry",
  "frozen",
  "sweets",
  "drinks",
  "household",
  "other",
] as const;

export const categorySchema = z.enum(CATEGORIES);

/** The unit of a quantity: a number of pieces, or a weight. */
export const unitSchema = z.enum(["piece", "kg"]);

/** One line of a receipt: an article, or a discount with a negative amount. */
const itemSchema = z.object({
  id: z.string().min(1),
  /** The text as the receipt prints it, for example "G&G THUNFISCHFILET". Empty: not known. */
  text: z.string().trim(),
  /** The readable name, for example "Thunfischfilet (Gut & Günstig)". */
  name: z.string().trim().min(1),
  /** 2 for "2 x 1,49", 0.532 for "0,532 kg". */
  quantity: z.number().positive(),
  unit: unitSchema,
  /** The amount of the whole line, in cents: 298 for "2 x 1,49". */
  amountCents: amountSchema,
  category: categorySchema,
  /**
   * A doubt about this line, in one short German sentence, for example "Frisch oder tiefgekühlt?".
   * The AI or an agent writes it, and still picks a value for each field. Empty: no doubt.
   */
  note: z.string().trim(),
  /**
   * The photo of the item: the name of an extra file in the app folder, for example
   * `foto-1a2b3c4d5e6f7a8b.jpg`. The user adds it after the save. `null`: no photo.
   */
  photo: z.string().min(1).nullable(),
});

/** The file of a receipt: an extra file in the app folder, for example `2026-12-09-edeka.pdf`. */
const purchaseFileSchema = z.object({
  /** The name of the extra file. */
  name: z.string().min(1),
  /** The name of the file on the device, for example "Kassenbon.pdf". */
  originalName: z.string(),
  /** The media type, for example "application/pdf". */
  type: z.string(),
});

const purchaseSchema = z.object({
  id: z.string().min(1),
  /** The short name of the chain, for example "Edeka" or "Lidl". */
  store: z.string().trim().min(1),
  /** The shop, for example "Esser, Eichendorffstr. 3, Würzburg". Empty: not known. */
  branch: z.string(),
  date: z.iso.date(),
  /** The time on the receipt, "19:26". `null`: not known. */
  time: z.iso.time({ precision: -1 }).nullable(),
  /**
   * The amount that the receipt shows as paid, in cents. The app adds up the items itself, and
   * compares the two. `null`: not known.
   */
  totalCents: amountSchema.nullable(),
  /** In the order of the receipt. */
  items: z.array(itemSchema).min(1),
  file: purchaseFileSchema.nullable(),
});

const purchaseDataSchema = z.object({
  /** In the order in which they were added. The screen sorts them by their day. */
  purchases: z.array(purchaseSchema),
});

export type Category = z.infer<typeof categorySchema>;
export type Item = z.infer<typeof itemSchema>;
export type PurchaseFile = z.infer<typeof purchaseFileSchema>;
export type Purchase = z.infer<typeof purchaseSchema>;
export type PurchaseData = z.infer<typeof purchaseDataSchema>;

export const schema = defineDataSchema<PurchaseData>({
  app: "einkaeufe",
  validate: purchaseDataSchema,
  initial: () => ({ purchases: [] }),
  // Version 1 has no migrations. Append new ones at the end. Never change old ones.
  migrations: [],
});

export const { DataFileProvider, useDataFile } = createDataFileStore(schema, {
  app: __POCKET_APP__,
  headerButton: AiSettingsButton,
});
