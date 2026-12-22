// The form of a purchase while the user types: the texts of the inputs. The sub-page keeps it in
// the browser history, so it stays over a reload.

import { centsToInput, parseEuro } from "@pocket-apps/core/euro";
import { newId } from "@pocket-apps/core/new-id";
import { parseNumber } from "@pocket-apps/core/numbers";
import { z } from "zod";
import { categorySchema, unitSchema, type Item, type Purchase } from "./schema.ts";

const draftLineSchema = z.object({
  id: z.string().min(1),
  /** The text on the receipt. The form shows it, but does not change it. */
  text: z.string(),
  name: z.string(),
  /** The quantity as the user types it, for example "0,532". */
  quantity: z.string(),
  unit: unitSchema,
  amount: z.string(),
  category: categorySchema,
  /** The doubt about this line. The user cannot edit it: a correction of the line removes it. */
  note: z.string(),
});

export const draftSchema = z.object({
  store: z.string(),
  branch: z.string(),
  /** The day as an input of type "date" gives it: "2026-12-10", or "" when empty. */
  date: z.string(),
  /** The time as an input of type "time" gives it: "19:26", or "" when empty. */
  time: z.string(),
  /** The paid amount as the user types it. Empty: not known. */
  total: z.string(),
  lines: z.array(draftLineSchema),
  /** The name of the picked file. The file itself is gone after a reload. */
  fileName: z.string().nullable(),
});

export type DraftLine = z.infer<typeof draftLineSchema>;
export type Draft = z.infer<typeof draftSchema>;

export function emptyDraft(today: string): Draft {
  return { store: "", branch: "", date: today, time: "", total: "", lines: [], fileName: null };
}

export function emptyLine(): DraftLine {
  return {
    id: newId(),
    text: "",
    name: "",
    quantity: "1",
    unit: "piece",
    amount: "",
    category: "other",
    note: "",
  };
}

/** A quantity for its input: 0.532 → "0,532". */
export function quantityToInput(quantity: number): string {
  return String(quantity).replace(".", ",");
}

export function lineOfItem(item: Item): DraftLine {
  return {
    id: item.id,
    text: item.text,
    name: item.name,
    quantity: quantityToInput(item.quantity),
    unit: item.unit,
    amount: centsToInput(item.amountCents),
    category: item.category,
    note: item.note,
  };
}

export function draftOfPurchase(purchase: Purchase): Draft {
  return {
    store: purchase.store,
    branch: purchase.branch,
    date: purchase.date,
    time: purchase.time ?? "",
    total: purchase.totalCents === null ? "" : centsToInput(purchase.totalCents),
    lines: purchase.items.map(lineOfItem),
    fileName: purchase.file?.originalName ?? null,
  };
}

/** The sum of the lines, in cents. A line with a wrong amount counts as 0. */
export function draftSum(draft: Draft): number {
  return draft.lines.reduce((sum, line) => sum + (parseEuro(line.amount) ?? 0), 0);
}

/** The name of a line for labels and messages. `number` is its number on the screen, from 1. */
export function lineName(line: DraftLine, number: number): string {
  return line.name.trim() || `Position ${String(number)}`;
}

/** The id of an input of a line. */
export function lineFieldId(
  lineId: string,
  field: "name" | "quantity" | "amount" | "category",
): string {
  return `line-${lineId}-${field}`;
}

export const STORE_ID = "purchase-store";
export const DATE_ID = "purchase-date";
export const TOTAL_ID = "purchase-total";
export const ADD_LINE_ID = "purchase-add-line";

/** `fieldId` is the id of the input with the problem. */
type Problem = { kind: "error"; message: string; fieldId: string };

export type DraftCheck = { kind: "ok"; fields: Omit<Purchase, "id" | "file"> } | Problem;

const ISO_DAY = z.iso.date();

function problem(message: string, fieldId: string): Problem {
  return { kind: "error", message, fieldId };
}

/** Checks one line. `number` is its number on the screen, from 1. The form has no photos. */
export function checkLine(
  line: DraftLine,
  number: number,
): { kind: "ok"; item: Omit<Item, "photo"> } | Problem {
  const name = line.name.trim();
  if (name === "") {
    return problem(`Position ${String(number)} hat keinen Namen.`, lineFieldId(line.id, "name"));
  }
  const quantity = parseNumber(line.quantity);
  if (quantity === null || quantity <= 0) {
    return problem(`„${name}“ hat keine gültige Menge.`, lineFieldId(line.id, "quantity"));
  }
  const amountCents = parseEuro(line.amount);
  if (amountCents === null) {
    return problem(`„${name}“ hat keinen gültigen Betrag.`, lineFieldId(line.id, "amount"));
  }
  return {
    kind: "ok",
    item: {
      id: line.id,
      text: line.text.trim(),
      name,
      quantity,
      unit: line.unit,
      amountCents,
      category: line.category,
      note: line.note.trim(),
    },
  };
}

/**
 * Checks the form. Gives the fields of the purchase, or the first problem as a German sentence.
 * The form does not change the photos: `photoOf` gives the photo of each line of the saved
 * purchase. A new line has no photo.
 */
export function checkDraft(draft: Draft, photoOf: (lineId: string) => string | null): DraftCheck {
  if (draft.store.trim() === "") return problem("Gib den Laden ein.", STORE_ID);
  if (!ISO_DAY.safeParse(draft.date).success) {
    return problem("Gib das Datum des Einkaufs ein.", DATE_ID);
  }
  const total = draft.total.trim() === "" ? null : parseEuro(draft.total);
  if (total === null && draft.total.trim() !== "") {
    return problem("Die Summe auf dem Bon ist kein Betrag.", TOTAL_ID);
  }
  if (draft.lines.length === 0) return problem("Füge mindestens eine Position hinzu.", ADD_LINE_ID);
  const items: Item[] = [];
  for (const [index, line] of draft.lines.entries()) {
    const check = checkLine(line, index + 1);
    if (check.kind === "error") return check;
    items.push({ ...check.item, photo: photoOf(line.id) });
  }
  return {
    kind: "ok",
    fields: {
      store: draft.store.trim(),
      branch: draft.branch.trim(),
      date: draft.date,
      time: draft.time === "" ? null : draft.time,
      totalCents: total,
      items,
    },
  };
}
