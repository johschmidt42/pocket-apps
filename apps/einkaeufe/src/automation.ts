// Adds a purchase without the app: a job on GitHub (repository `automations`) runs this code in Node.js.
// An AI writes the entry. Nobody looks at it before the save, so this file checks what it can.
// Import only files without browser code.

import { newDataFile, readCurrentData, withData } from "@pocket-apps/core/data-file/shape";
import { newId } from "@pocket-apps/core/new-id";
import { slugWords, uniqueName } from "@pocket-apps/core/receipt-file/names";
import { fileExtension } from "@pocket-apps/core/receipt-file/types";
import { z } from "zod";
import { itemSchema, purchaseSchema, schema, type Item, type Purchase } from "./data-shape.ts";
import { amountOf, duplicateOf, noteCount, savePurchase, takenNames } from "./purchases.ts";
import { READ_INSTRUCTIONS } from "./read-instructions.ts";

const fields = itemSchema.shape;

/**
 * One line, as the AI writes it. `category` is the last field on purpose: if each item ends with a free
 * text such as `note`, Claude can end the list after the first item.
 */
const entryItemSchema = z.strictObject({
  text: fields.text,
  name: fields.name,
  note: fields.note,
  quantity: fields.quantity,
  unit: fields.unit,
  amountCents: fields.amountCents,
  category: fields.category,
});

/** What the AI writes. The job adds the IDs and the file. */
export const entrySchema = purchaseSchema.omit({ id: true, file: true }).extend({
  /** The paid amount, in cents. */
  totalCents: fields.amountCents,
  items: z.array(entryItemSchema).min(1),
});

/** The file that the entry comes from. */
export type Source = {
  /** The ID of the purchase. The same source never gives two purchases. */
  id: string;
  /** For example "Kassenbon.pdf". */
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

/** A data file without purchases, for the test of the job. */
export function emptyFile(): string {
  return newDataFile(schema);
}

/** True if the source is already in the data. It throws if this code does not fit the data file. */
export function isKnown(text: string, sourceId: string): boolean {
  return readCurrentData(text, schema).purchases.some((purchase) => purchase.id === sourceId);
}

/** 1234 → "12,34", as a receipt prints it. */
const printed = (cents: number) => (cents / 100).toFixed(2).replace(".", ",");

/** The name of a discount depends on the article above it, so no other purchase gives it. */
const isDiscount = (name: string) => name.startsWith("Rabatt auf");

type Article = Pick<Item, "text" | "name" | "category" | "note">;

/** The articles by their text. An article without a doubt wins, then the newest one. */
function knownArticles(purchases: readonly Purchase[]): Map<string, Article> {
  const articles = new Map<string, Article>();
  const sorted = purchases.toSorted((a, b) => a.date.localeCompare(b.date));
  for (const { text, name, category, note } of sorted.flatMap((purchase) => purchase.items)) {
    if (text === "" || isDiscount(name)) continue;
    const old = articles.get(text);
    if (!old || note === "" || old.note !== "") articles.set(text, { text, name, category, note });
  }
  return articles;
}

/** The JSON schema of the answer. */
export const answerSchema: unknown = z.toJSONSchema(entrySchema);

/** The instructions for the AI. It also gets the file, but no data of the user. */
export const instructions = [
  READ_INSTRUCTIONS,
  "",
  "Differences for this task:",
  '- All amounts are whole cents: totalCents and amountCents are 199 for "1,99".',
  '- An empty text, note or branch is "", not null.',
].join("\n");

function problemsOf(entry: z.infer<typeof entrySchema>, now: Date): string[] {
  const problems: string[] = [];
  const sum = amountOf({ items: entry.items.map((item) => ({ ...item, id: "", photo: null })) });
  if (sum !== entry.totalCents) {
    problems.push(
      `The items add up to ${String(sum)} cents, but totalCents is ${String(entry.totalCents)}.`,
    );
  }
  // A day more: the job can run in another time zone.
  const tomorrow = new Date(now.getTime() + 24 * 60 * 60 * 1000).toISOString().slice(0, 10);
  if (entry.date > tomorrow) problems.push(`The date ${entry.date} is in the future.`);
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
  if (data.purchases.some((purchase) => purchase.id === source.id)) return { status: "known" };

  const parsed = entrySchema.strict().safeParse(entry);
  if (!parsed.success) return { status: "wrong", problems: [z.prettifyError(parsed.error)] };
  const problems = problemsOf(parsed.data, now);
  if (problems.length > 0) return { status: "wrong", problems };

  const known = knownArticles(data.purchases);
  // The same names as in the app: "2026-12-09-edeka.pdf", and "-2" for the next one of the day.
  const fileName = uniqueName(
    [parsed.data.date, ...slugWords(parsed.data.store)].join("-"),
    fileExtension({ name: source.extension, type: source.type }),
    new Set([...takenNames(data, source.id), ...(source.takenNames ?? [])]),
  );
  const purchase: Purchase = {
    id: source.id,
    ...parsed.data,
    // The names of the user win. The note too: an answered doubt does not come back with each receipt.
    items: parsed.data.items.map((item) => ({
      id: newId(),
      ...item,
      ...(isDiscount(item.name) ? {} : known.get(item.text)),
      photo: null,
    })),
    file: { name: fileName, originalName: source.originalName, type: source.type },
  };
  // The app asks the user if a time is missing. Nobody looks here, so a doubtful purchase comes in twice
  // rather than not at all. Two purchases without a time are doubtful too.
  const sameTime = data.purchases.filter(
    (other) => other.time !== null && other.time === purchase.time,
  );
  if (duplicateOf({ purchases: sameTime }, purchase, null)) return { status: "known" };

  const doubts = noteCount(purchase);
  return {
    status: "added",
    text: withData(text, schema, savePurchase(data, purchase), now),
    fileName,
    title: `${purchase.store}, ${purchase.date}, ${printed(parsed.data.totalCents)} €, ${String(purchase.items.length)} lines, ${String(doubts)} doubts`,
    notes: purchase.items.flatMap((item) =>
      item.note === "" ? [] : [`${item.name}: ${item.note}`],
    ),
  };
}
