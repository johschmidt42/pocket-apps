// The names of the extra files: readable and the same format for all receipts, for example
// "2026-12-09-edeka-wocheneinkauf.pdf". The day comes first, so a folder sorts them by day.

import { slugWords } from "@pocket-apps/core/receipt-file";
import type { Receipt } from "./schema.ts";

/** Words of a company name that tell only its legal form, for example "GmbH" or "KG". */
const LEGAL_WORDS = new Set([
  "gmbh",
  "mbh",
  "kg",
  "ag",
  "se",
  "ohg",
  "gbr",
  "ug",
  "ek",
  "ev",
  "co",
  "inc",
  "ltd",
  "llc",
  "sarl",
  "bv",
  "haftungsbeschraenkt",
]);

/** The most characters of the vendor and of the title in a file name. */
const MAX_VENDOR = 20;
const MAX_TITLE = 40;

/** The first words that fit into `max` characters, joined with "-". At least a part of one word. */
function takeWords(words: readonly string[], max: number): string {
  let result = "";
  for (const word of words) {
    const next = result === "" ? word : `${result}-${word}`;
    if (next.length > max) break;
    result = next;
  }
  return result === "" ? (words[0] ?? "").slice(0, max) : result;
}

/**
 * The short vendor for a file name: the name in brackets if there is one ("Sczygiel & Pfrang KG
 * (Edeka)" → "edeka"), without the legal form and without single letters, at most two words.
 */
export function vendorSlug(vendor: string): string {
  const inBrackets = /\(([^()]+)\)\s*$/.exec(vendor)?.[1];
  const words = slugWords(inBrackets ?? vendor).filter(
    (word) => word.length > 1 && !LEGAL_WORDS.has(word),
  );
  return takeWords(words.slice(0, 2), MAX_VENDOR);
}

/** The name of the file without its extension: day, vendor and title. */
export function fileBaseName(receipt: Pick<Receipt, "date" | "vendor" | "title">): string {
  return [receipt.date, vendorSlug(receipt.vendor), takeWords(slugWords(receipt.title), MAX_TITLE)]
    .filter((part) => part !== "")
    .join("-");
}

/** The names of the files of all other receipts. */
export function takenNames(receipts: readonly Receipt[], ownId: string): Set<string> {
  return new Set(
    receipts.flatMap((receipt) =>
      receipt.id !== ownId && receipt.file ? [receipt.file.name] : [],
    ),
  );
}
