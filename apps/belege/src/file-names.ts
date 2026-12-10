// The names of the extra files: readable and the same format for all receipts, for example
// "2026-12-09-edeka-wocheneinkauf.pdf". The day comes first, so a folder sorts them by day.

import { fileExtension } from "./file-types.ts";
import type { Receipt, ReceiptFile } from "./schema.ts";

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

/** The words of a text in lowercase, without umlauts and accents: "Bücher & Co." → ["buecher", "co"]. */
export function slugWords(text: string): string[] {
  return text
    .toLowerCase()
    .replaceAll("ä", "ae")
    .replaceAll("ö", "oe")
    .replaceAll("ü", "ue")
    .replaceAll("ß", "ss")
    .normalize("NFD")
    .replace(/[̀-ͯ]/g, "")
    .split(/[^a-z0-9]+/)
    .filter((word) => word !== "");
}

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

/** `base.extension`, or `base-2.extension` and so on if another receipt has the name. */
export function uniqueName(base: string, extension: string, taken: ReadonlySet<string>): string {
  let name = `${base}.${extension}`;
  for (let number = 2; taken.has(name); number++) name = `${base}-${String(number)}.${extension}`;
  return name;
}

/** The names of the files of all other receipts. */
export function takenNames(receipts: readonly Receipt[], ownId: string): Set<string> {
  return new Set(
    receipts.flatMap((receipt) =>
      receipt.id !== ownId && receipt.file ? [receipt.file.name] : [],
    ),
  );
}

/**
 * The name of the file of a receipt: day, vendor and title, with the extension of `file`. It
 * changes when the day, the vendor or the title changes.
 */
export function fileNameFor(
  receipt: Pick<Receipt, "date" | "vendor" | "title">,
  file: { name: string; type: string },
  taken: ReadonlySet<string>,
): string {
  return uniqueName(fileBaseName(receipt), fileExtension(file), taken);
}

/** The file of a receipt for a picked file. */
export function newReceiptFile(
  receipt: Pick<Receipt, "date" | "vendor" | "title">,
  file: { name: string; type: string },
  taken: ReadonlySet<string>,
): ReceiptFile {
  return { name: fileNameFor(receipt, file, taken), originalName: file.name, type: file.type };
}
