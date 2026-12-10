// The form of a receipt while the user types: texts of the inputs and the check marks of the
// lines. The sub-page keeps it in the browser history, so it stays over a reload.

import { z } from "zod";
import { fileExtension } from "./file-types.ts";
import { centsToInput, parseEuro } from "./money.ts";
import type { Group, Item, Receipt, ReceiptFile } from "./schema.ts";

const draftLineSchema = z.object({
  id: z.string().min(1),
  /** True: the line counts. The AI checks the lines that fit the group. */
  checked: z.boolean(),
  text: z.string(),
  /** The amount as the user types it, for example "12,99". */
  amount: z.string(),
  categoryId: z.string(),
});

export const draftSchema = z.object({
  groupId: z.string(),
  /** The day as an input of type "date" gives it: "2026-12-10", or "" when empty. */
  date: z.string(),
  vendor: z.string(),
  title: z.string(),
  /** The total of the whole invoice as the user types it. Empty: not known. */
  total: z.string(),
  note: z.string(),
  lines: z.array(draftLineSchema),
  /** The name of the picked file. The file itself is gone after a reload. */
  fileName: z.string().nullable(),
});

export type DraftLine = z.infer<typeof draftLineSchema>;
export type Draft = z.infer<typeof draftSchema>;

/** An empty form for a new receipt in a group, on a day. */
export function emptyDraft(group: Group, today: string): Draft {
  return {
    groupId: group.id,
    date: today,
    vendor: "",
    title: "",
    total: "",
    note: "",
    lines: [],
    fileName: null,
  };
}

/** The form of a saved receipt. All its lines are checked. */
export function draftOfReceipt(receipt: Receipt): Draft {
  return {
    groupId: receipt.groupId,
    date: receipt.date,
    vendor: receipt.vendor,
    title: receipt.title,
    total: receipt.invoiceTotalCents === null ? "" : centsToInput(receipt.invoiceTotalCents),
    note: receipt.note,
    lines: receipt.items.map((item) => ({
      id: item.id,
      checked: true,
      text: item.text,
      amount: centsToInput(item.amountCents),
      categoryId: item.categoryId,
    })),
    fileName: receipt.file?.originalName ?? null,
  };
}

/**
 * The form in another group. A line keeps its category only if the new group has it: else it
 * gets the first category of the new group.
 */
export function moveDraft(draft: Draft, group: Group): Draft {
  const fallback = group.categories[0]?.id ?? "";
  return {
    ...draft,
    groupId: group.id,
    lines: draft.lines.map((line) =>
      group.categories.some((category) => category.id === line.categoryId)
        ? line
        : { ...line, categoryId: fallback },
    ),
  };
}

/** The sum of the checked lines, in cents. A line with a wrong amount counts as 0. */
export function checkedSum(draft: Draft): number {
  return draft.lines
    .filter((line) => line.checked)
    .reduce((sum, line) => sum + (parseEuro(line.amount) ?? 0), 0);
}

const ISO_DAY = z.iso.date();

export type DraftCheck =
  | {
      kind: "ok";
      fields: Omit<Receipt, "id" | "file">;
    }
  | { kind: "error"; message: string };

/** Checks the form. Gives the fields of the receipt, or the first problem as a German sentence. */
export function checkDraft(draft: Draft, groups: readonly Group[]): DraftCheck {
  const group = groups.find((item) => item.id === draft.groupId);
  if (!group) return { kind: "error", message: "Wähle eine Gruppe." };
  if (!ISO_DAY.safeParse(draft.date).success) {
    return { kind: "error", message: "Gib das Datum der Zahlung ein." };
  }
  if (draft.title.trim() === "") return { kind: "error", message: "Gib dem Beleg einen Titel." };
  const total = draft.total.trim() === "" ? null : parseEuro(draft.total);
  if (total === null && draft.total.trim() !== "") {
    return { kind: "error", message: "Die Gesamtsumme ist kein Betrag." };
  }
  const checked = draft.lines.filter((line) => line.checked);
  if (checked.length === 0) return { kind: "error", message: "Hake mindestens eine Position an." };
  const items: Item[] = [];
  for (const [index, line] of checked.entries()) {
    const name = line.text.trim() === "" ? `Position ${String(index + 1)}` : `„${line.text}“`;
    if (line.text.trim() === "") return { kind: "error", message: `${name} hat keinen Text.` };
    const cents = parseEuro(line.amount);
    if (cents === null) return { kind: "error", message: `${name} hat keinen gültigen Betrag.` };
    if (!group.categories.some((category) => category.id === line.categoryId)) {
      return { kind: "error", message: `Wähle eine Kategorie für ${name}.` };
    }
    items.push({
      id: line.id,
      text: line.text.trim(),
      amountCents: cents,
      categoryId: line.categoryId,
    });
  }
  return {
    kind: "ok",
    fields: {
      groupId: group.id,
      date: draft.date,
      vendor: draft.vendor.trim(),
      title: draft.title.trim(),
      invoiceTotalCents: total,
      items,
      note: draft.note.trim(),
    },
  };
}

/** The extra file of a receipt: `beleg-<id>.<extension>`. */
export function receiptFile(receiptId: string, file: { name: string; type: string }): ReceiptFile {
  return {
    name: `beleg-${receiptId}.${fileExtension(file)}`,
    originalName: file.name,
    type: file.type,
  };
}
