// The shape of the data, without browser code: later an automation can use it in Node.js.

import { defineDataSchema } from "@pocket-apps/core/data-file/shape";
import { MAX_CENTS } from "@pocket-apps/core/euro/cents";
import { z } from "zod";
import { toV2 } from "./migrations/to-v2.ts";

/** The kinds of an account. A "depot" has securities, all others have bookings. */
export const ACCOUNT_KINDS = ["giro", "savings", "fixed", "card", "other", "depot"] as const;

const centsSchema = z.number().int().min(-MAX_CENTS).max(MAX_CENTS);
const pageSchema = z.number().int().positive().nullable();

/** An account or a depot at a bank. */
const accountSchema = z.object({
  id: z.string().min(1),
  /** The short name of the bank, for example "DKB". */
  bank: z.string().trim().min(1),
  kind: z.enum(ACCOUNT_KINDS),
  /** The name that the user sees, for example "Tagesgeld". */
  name: z.string().trim().min(1),
  /** The IBAN, or the number of the depot or the card, without spaces. Empty: not known. */
  number: z.string().regex(/^[A-Z0-9*]*$/),
});

/** One line of a statement. */
const bookingSchema = z.object({
  id: z.string().min(1),
  date: z.iso.date(),
  /** Positive: money came in. */
  amountCents: centsSchema,
  /** Who paid or got the money. Empty: not known. */
  party: z.string(),
  /** The purpose ("Verwendungszweck"). */
  purpose: z.string(),
  /** For example "Überweisung" or "Lastschrift". */
  type: z.string(),
  /** A note of the user. Empty: no note. */
  note: z.string(),
  /** The page of the file. `null`: not known. */
  page: pageSchema,
});

/** One security in a depot on the day of the statement. */
const holdingSchema = z.object({
  id: z.string().min(1),
  name: z.string().trim().min(1),
  isin: z.string(),
  wkn: z.string(),
  shares: z.number().positive(),
  /** The price of one share in euros. `null`: not known, or in another currency. */
  price: z.number().nonnegative().nullable(),
  valueCents: centsSchema,
  /** The page of the file. `null`: not known. */
  page: pageSchema,
});

const statementFileSchema = z.object({
  /** The name of the extra file. Statements of several accounts can share one file. */
  name: z.string().min(1),
  /** The same as `name`: the name on the device can have the number of the account. */
  originalName: z.string(),
  type: z.string(),
});

const statementSchema = z.object({
  id: z.string().min(1),
  accountId: z.string().min(1),
  /** As the bank prints it, for example "2/2024". Empty: not known. */
  label: z.string(),
  /** The day of the opening balance. `null`: only one day, for example of a depot. */
  from: z.iso.date().nullable(),
  /** The day of the closing balance. */
  to: z.iso.date(),
  /** `null` for a depot, or not known. */
  openingCents: centsSchema.nullable(),
  /** The balance at the end, or the value of the depot. */
  closingCents: centsSchema,
  bookings: z.array(bookingSchema),
  holdings: z.array(holdingSchema),
  /** A note of the user. Empty: no note. */
  note: z.string(),
  file: statementFileSchema.nullable(),
});

const statementDataSchema = z.object({
  accounts: z.array(accountSchema),
  /** In the order in which they were added. */
  statements: z.array(statementSchema),
});

export type AccountKind = (typeof ACCOUNT_KINDS)[number];
export type Account = z.infer<typeof accountSchema>;
export type Booking = z.infer<typeof bookingSchema>;
export type Holding = z.infer<typeof holdingSchema>;
export type StatementFile = z.infer<typeof statementFileSchema>;
export type Statement = z.infer<typeof statementSchema>;
export type StatementData = z.infer<typeof statementDataSchema>;

export const schema = defineDataSchema<StatementData>({
  app: "auszuege",
  validate: statementDataSchema,
  initial: () => ({ accounts: [], statements: [] }),
  // Append new ones at the end. Never change old ones.
  migrations: [toV2],
});
