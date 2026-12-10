import { createDataFileStore, defineDataSchema } from "@pocket-apps/core/data-file";
import { newId } from "@pocket-apps/core/new-id";
import { z } from "zod";

/** The largest amount, in cents: 10 million euros. */
export const MAX_CENTS = 1_000_000_000;

const amountSchema = z.number().int().min(-MAX_CENTS).max(MAX_CENTS);

/** A category of a group, for example "Fachliteratur". */
const categorySchema = z.object({
  id: z.string().min(1),
  name: z.string().trim().min(1),
});

/**
 * A lump sum of a group, for example the "Arbeitnehmer-Pauschbetrag". It is valid from `year`
 * until the next entry: 1,230 € from 2023 is also the sum for 2026.
 */
const allowanceSchema = z.object({
  year: z.number().int().min(2000).max(2100),
  amountCents: z.number().int().min(0).max(MAX_CENTS),
});

/** A group of receipts, for example "Werbungskosten" or "Auto". */
const groupSchema = z.object({
  id: z.string().min(1),
  name: z.string().trim().min(1),
  /** The order of the array is the order on the screen and of the chart colors. */
  categories: z.array(categorySchema).min(1),
  /** The lump sums, by year. Empty: the group has no lump sum. */
  allowances: z.array(allowanceSchema),
});

/** One line of a receipt that the user took, for example a book of an Amazon order. */
const itemSchema = z.object({
  id: z.string().min(1),
  text: z.string().trim().min(1),
  /** The gross amount, in cents. A discount is negative. */
  amountCents: amountSchema,
  /** The ID of a category of the group of the receipt. */
  categoryId: z.string().min(1),
});

/** The file of a receipt: an extra file in the app folder, for example `beleg-1a2b.pdf`. */
const receiptFileSchema = z.object({
  /** The name of the extra file. */
  name: z.string().min(1),
  /** The name of the file on the device, for example "Rechnung 4711.pdf". */
  originalName: z.string(),
  /** The media type, for example "application/pdf". A cloud storage gives files without it. */
  type: z.string(),
});

const receiptSchema = z.object({
  id: z.string().min(1),
  groupId: z.string().min(1),
  /** The day of the payment. It gives the year of the receipt. */
  date: z.iso.date(),
  /** The shop or the company, for example "Thalia". Empty: not known. */
  vendor: z.string(),
  /** A short name for the receipt, for example "Fachbuch TypeScript". */
  title: z.string().trim().min(1),
  /** The total of the whole invoice, also of the lines that the user did not take. */
  invoiceTotalCents: amountSchema.nullable(),
  /** The lines that count. */
  items: z.array(itemSchema).min(1),
  /** `null`: a receipt without a file, for example typed by hand. */
  file: receiptFileSchema.nullable(),
  note: z.string(),
});

const receiptDataSchema = z
  .object({
    /** The order of the array is the order on the screen. */
    groups: z.array(groupSchema).min(1),
    /** In the order in which the user added them. The screen sorts them by their day. */
    receipts: z.array(receiptSchema),
  })
  .refine(
    (data) =>
      data.receipts.every((receipt) => {
        const group = data.groups.find((item) => item.id === receipt.groupId);
        return (
          group !== undefined &&
          receipt.items.every((item) =>
            group.categories.some((category) => category.id === item.categoryId),
          )
        );
      }),
    { message: "Each receipt needs a group, and each line a category of this group." },
  );

export type Category = z.infer<typeof categorySchema>;
export type Allowance = z.infer<typeof allowanceSchema>;
export type Group = z.infer<typeof groupSchema>;
export type Item = z.infer<typeof itemSchema>;
export type ReceiptFile = z.infer<typeof receiptFileSchema>;
export type Receipt = z.infer<typeof receiptSchema>;
export type ReceiptData = z.infer<typeof receiptDataSchema>;

/** The categories of "Werbungskosten" in a new file: the costs of the form "Anlage N". */
export const WORK_CATEGORIES = [
  "Arbeitsmittel",
  "Fachliteratur",
  "Fortbildung",
  "Telefon & Internet",
  "Bewerbungen",
  "Reisekosten",
  "Sonstiges",
] as const;

/** The "Arbeitnehmer-Pauschbetrag": 1,230 € since 2023. */
export const WORK_ALLOWANCE: Allowance = { year: 2023, amountCents: 123_000 };

/** A new file: the group "Werbungskosten" with its categories and its lump sum. */
export function initialData(): ReceiptData {
  return {
    groups: [
      {
        id: newId(),
        name: "Werbungskosten",
        categories: WORK_CATEGORIES.map((name) => ({ id: newId(), name })),
        allowances: [WORK_ALLOWANCE],
      },
    ],
    receipts: [],
  };
}

export const schema = defineDataSchema<ReceiptData>({
  app: "belege",
  validate: receiptDataSchema,
  initial: initialData,
  // Version 1 has no migrations. Append new ones at the end. Never change old ones.
  migrations: [],
});

export const { DataFileProvider, useDataFile } = createDataFileStore(schema, {
  app: __POCKET_APP__,
});
