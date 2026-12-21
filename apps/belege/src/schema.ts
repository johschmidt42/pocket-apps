import { AiSettingsButton } from "@pocket-apps/core/ai";
import { createDataFileStore, defineDataSchema } from "@pocket-apps/core/data-file";
import { newId } from "@pocket-apps/core/new-id";
import { z } from "zod";
import { toV2 } from "./migrations/to-v2.ts";
import { toV3 } from "./migrations/to-v3.ts";
import { toV4 } from "./migrations/to-v4.ts";

/** The largest amount, in cents: 10 million euros. */
export const MAX_CENTS = 1_000_000_000;

const amountSchema = z.number().int().min(-MAX_CENTS).max(MAX_CENTS);

/** A category of a group, for example "Fachliteratur". */
const categorySchema = z.object({
  id: z.string().min(1),
  name: z.string().trim().min(1),
});

/** A group of receipts, for example "Werbungskosten" or "Auto". */
const groupSchema = z.object({
  id: z.string().min(1),
  name: z.string().trim().min(1),
  /** The order of the array is the order on the screen and of the chart colors. */
  categories: z.array(categorySchema).min(1),
});

/**
 * The photo of a line: the name of an extra file in the app folder, for example
 * `foto-1a2b3c4d5e6f7a8b.jpg`. The user adds it after the save, to see later what the item was.
 * `null`: no photo.
 */
const linePhotoSchema = z.string().min(1).nullable();

/** One line of a receipt that the user took, for example a book of an Amazon order. */
const itemSchema = z.object({
  id: z.string().min(1),
  text: z.string().trim().min(1),
  /** The gross amount, in cents. A discount is negative. */
  amountCents: amountSchema,
  /** The ID of a category of the group of the receipt. */
  categoryId: z.string().min(1),
  photo: linePhotoSchema,
});

/**
 * A line of the invoice that the user did not take, for example a toothbrush on an invoice with
 * a book. It does not count. The user sees it and can take it later.
 */
const skippedItemSchema = z.object({
  id: z.string().min(1),
  text: z.string().trim(),
  /** The gross amount, in cents. `null`: the form had no valid amount. */
  amountCents: amountSchema.nullable(),
  /** The category in the form. It can be a category that the group no longer has. */
  categoryId: z.string(),
  /** The photo stays when the user takes the check mark away. */
  photo: linePhotoSchema,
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
  /** The other lines of the invoice. The form shows them after the lines that count. */
  skipped: z.array(skippedItemSchema),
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
export type Group = z.infer<typeof groupSchema>;
export type Item = z.infer<typeof itemSchema>;
export type SkippedItem = z.infer<typeof skippedItemSchema>;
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

/** A new file: the group "Werbungskosten" with its categories. */
export function initialData(): ReceiptData {
  return {
    groups: [
      {
        id: newId(),
        name: "Werbungskosten",
        categories: WORK_CATEGORIES.map((name) => ({ id: newId(), name })),
      },
    ],
    receipts: [],
  };
}

export const schema = defineDataSchema<ReceiptData>({
  app: "belege",
  validate: receiptDataSchema,
  initial: initialData,
  // Append new migrations at the end. Never change old ones.
  migrations: [toV2, toV3, toV4],
});

export const { DataFileProvider, useDataFile } = createDataFileStore(schema, {
  app: __POCKET_APP__,
  headerButton: AiSettingsButton,
});
