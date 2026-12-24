// Adds an order without the app: a job on GitHub (repository `automations`) runs this code in Node.js.
// An AI writes the entry. Nobody looks at it before the save, so this file checks what it can.
// Import only files without browser code.

import { newDataFile, readCurrentData, withData } from "@pocket-apps/core/data-file/shape";
import { uniqueName } from "@pocket-apps/core/receipt-file/names";
import { fileExtension } from "@pocket-apps/core/receipt-file/types";
import { z } from "zod";
import { orderSchema, schema, type Order } from "./data-shape.ts";
import { expectedCents, fits } from "./order-sum.ts";
import {
  duplicateOf,
  fileBaseName,
  isSameSecurity,
  saveOrder,
  securitiesOf,
  takenNames,
} from "./orders.ts";
import { READ_INSTRUCTIONS } from "./read-instructions.ts";

/** What the AI writes. The job adds the ID and the file. */
export const entrySchema = orderSchema.omit({ id: true, file: true });

/** The file that the entry comes from. */
export type Source = {
  /** The ID of the order. The same source never gives two orders. */
  id: string;
  /** For example "Kauf.pdf". The data does not keep it: it can have the number of the depot. */
  originalName: string;
  /** With the dot: ".pdf". */
  extension: string;
  /** The media type, for example "application/pdf". */
  type: string;
  /** Names in the app folder that the data does not know, for example of a run that stopped. */
  takenNames?: readonly string[];
};

export type AddResult =
  | { status: "known" }
  /** `problems`: for the AI, in English. It can correct the entry. */
  | { status: "wrong"; problems: string[] }
  /** `text`: the new data file. `fileName`: the name for the source file in the app folder. */
  | { status: "added"; text: string; fileName: string; title: string; notes: string[] };

/** A data file without orders, for the test of the job. */
export function emptyFile(): string {
  return newDataFile(schema);
}

/** True if the source is already in the data. It throws if this code does not fit the data file. */
export function isKnown(text: string, sourceId: string): boolean {
  return readCurrentData(text, schema).orders.some((order) => order.id === sourceId);
}

/** The JSON schema of the answer. */
export const answerSchema: unknown = z.toJSONSchema(entrySchema);

/** The instructions for the AI. It also gets the file, but no data of the user. */
export const instructions = [
  READ_INSTRUCTIONS,
  "",
  "Differences for this task:",
  "- feesCents, taxCents and totalCents are fees, tax and total in whole cents: 100000 for 1.000,00. price stays in euros.",
  "- If the price is only in another currency, compute it in euros: the total without fees and taxes, divided by the shares.",
  '- A text that the file does not show is "". time and settlementDate are then null.',
  "- There is no entry if the file is not the statement of a purchase or a sale, or if it has more than one order.",
].join("\n");

type Entry = z.infer<typeof entrySchema>;

function problemsOf(entry: Entry, now: Date): string[] {
  const problems: string[] = [];
  if (entry.isin === "") problems.push("The ISIN is missing.");
  if (entry.totalCents === 0) problems.push("totalCents is 0.");
  const expected = expectedCents(entry);
  if (!fits(entry, expected)) {
    problems.push(
      `shares, price, feesCents and taxCents give ${String(expected)} cents, but totalCents is ${String(entry.totalCents)}.`,
    );
  }
  // A day more: the job can run in another time zone.
  const tomorrow = new Date(now.getTime() + 24 * 60 * 60 * 1000).toISOString().slice(0, 10);
  if (entry.date > tomorrow) problems.push(`The date ${entry.date} is in the future.`);
  if (entry.settlementDate !== null && entry.settlementDate < entry.date) {
    problems.push(`The settlementDate ${entry.settlementDate} is before the date ${entry.date}.`);
  }
  return problems;
}

/** Checks the entry of the AI and adds it to the data file. The caller saves the result. */
export function addEntry(
  text: string,
  entry: unknown,
  source: Source,
  now: Date = new Date(),
): AddResult {
  const data = readCurrentData(text, schema);
  if (data.orders.some((order) => order.id === source.id)) return { status: "known" };

  const parsed = entrySchema.strict().safeParse(entry);
  if (!parsed.success) return { status: "wrong", problems: [z.prettifyError(parsed.error)] };
  const problems = problemsOf(parsed.data, now);
  if (problems.length > 0) return { status: "wrong", problems };

  // The name of the user wins: the AI can write it in another way each time.
  const known = securitiesOf(data).find((security) => isSameSecurity(security, parsed.data));
  const fields: Entry = {
    ...parsed.data,
    ...(known && { name: known.name, wkn: parsed.data.wkn || known.wkn }),
  };
  // The user can have entered the order in the app before.
  if (duplicateOf(data, fields, null)) return { status: "known" };

  // The same names as in the app: "2025-01-20-kauf-a0rpwh.pdf", and "-2" for the next one of the day.
  const fileName = uniqueName(
    fileBaseName(fields),
    fileExtension({ name: source.extension, type: source.type }),
    new Set([...takenNames(data, source.id), ...(source.takenNames ?? [])]),
  );
  const order: Order = {
    id: source.id,
    ...fields,
    file: { name: fileName, originalName: fileName, type: source.type },
  };
  return {
    status: "added",
    text: withData(text, schema, saveOrder(data, order), now),
    fileName,
    title: `${order.kind === "buy" ? "Kauf" : "Verkauf"}, ${order.name}, ${order.date}, ${String(order.shares).replace(".", ",")} Anteile, ${(order.totalCents / 100).toFixed(2).replace(".", ",")} €`,
    notes: [],
  };
}
