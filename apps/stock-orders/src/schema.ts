import { AiSettingsButton } from "@pocket-apps/core/ai";
import { createDataFileStore, defineDataSchema } from "@pocket-apps/core/data-file";
import { MAX_CENTS } from "@pocket-apps/core/euro";
import { z } from "zod";
import { isIsin, isWkn } from "./security-ids.ts";

export const KINDS = ["buy", "sell"] as const;

const amountSchema = z.number().int().min(0).max(MAX_CENTS);

/** The statement of the bank: an extra file in the app folder. */
const orderFileSchema = z.object({
  /** The name of the extra file, for example `2025-01-20-kauf-a0rpwh.pdf`. */
  name: z.string().min(1),
  /** The same as `name`: the name on the device can have the number of the depot. */
  originalName: z.string(),
  /** The media type, for example "application/pdf". */
  type: z.string(),
});

/** One order that the bank carried out: a purchase or a sale of one security. */
const orderSchema = z.object({
  id: z.string().min(1),
  kind: z.enum(KINDS),
  /** The readable name of the security, for example "Amundi MSCI All Country World UCITS ETF (Acc)". */
  name: z.string().trim().min(1),
  /** Empty: not known. */
  isin: z.string().refine((isin) => isin === "" || isIsin(isin)),
  /** The German number of the security, for example "A0RPWH". Empty: not known. */
  wkn: z.string().refine((wkn) => wkn === "" || isWkn(wkn)),
  /** The day of the trade ("Schlusstag"), not the day of the statement. */
  date: z.iso.date(),
  /** The time of the trade, "10:15". `null`: not known. */
  time: z.iso.time({ precision: -1 }).nullable(),
  /** The number of shares, also a part of one: 2.4691. */
  shares: z.number().positive(),
  /** The price of one share, in euros. Not in cents: a price can have four decimals. */
  price: z.number().positive(),
  /** Fees of the bank and of the exchange, in cents. */
  feesCents: amountSchema,
  /** Taxes that the bank kept, in cents. Negative: the bank gave taxes back. */
  taxCents: z.number().int().min(-MAX_CENTS).max(MAX_CENTS),
  /** The amount that left the account (purchase) or came to it (sale), in cents. */
  totalCents: amountSchema,
  /** True if a savings plan placed the order. */
  savingsPlan: z.boolean(),
  /** The bank, for example "DKB". Empty: not known. */
  broker: z.string(),
  /** The place of the trade, for example "Außerbörslich (Tradegate)". Empty: not known. */
  venue: z.string(),
  /** As the statement prints it, for example "111111/11.00". Empty: not known. */
  orderNumber: z.string(),
  /** The day when the money moves ("Valuta"). `null`: not known. */
  settlementDate: z.iso.date().nullable(),
  file: orderFileSchema.nullable(),
});

const orderDataSchema = z.object({
  /** In the order in which they were added. The screen sorts them by their day. */
  orders: z.array(orderSchema),
});

export type Kind = (typeof KINDS)[number];
export type OrderFile = z.infer<typeof orderFileSchema>;
export type Order = z.infer<typeof orderSchema>;
export type OrderData = z.infer<typeof orderDataSchema>;

export const schema = defineDataSchema<OrderData>({
  app: "stock-orders",
  validate: orderDataSchema,
  initial: () => ({ orders: [] }),
  // Version 1 has no migrations. Append new ones at the end. Never change old ones.
  migrations: [],
});

export const { DataFileProvider, useDataFile } = createDataFileStore(schema, {
  app: __POCKET_APP__,
  headerButton: AiSettingsButton,
});
