// The form of a receipt while the user types: texts of the inputs and the check marks of the
// lines. The sub-page keeps it in the browser history, so it stays over a reload.

import { centsToInput, parseEuro } from "@pocket-apps/core/euro";
import { z } from "zod";
import type { Group, Item, Receipt, SkippedItem } from "./schema.ts";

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

/**
 * The form of a saved receipt. Its lines are checked, its skipped lines follow unchecked. A
 * skipped line with a category that the group no longer has gets the first category of the group.
 */
export function draftOfReceipt(receipt: Receipt, groups: readonly Group[]): Draft {
  const draft: Draft = {
    groupId: receipt.groupId,
    date: receipt.date,
    vendor: receipt.vendor,
    title: receipt.title,
    total: receipt.invoiceTotalCents === null ? "" : centsToInput(receipt.invoiceTotalCents),
    note: receipt.note,
    lines: [
      ...receipt.items.map((item) => ({
        id: item.id,
        checked: true,
        text: item.text,
        amount: centsToInput(item.amountCents),
        categoryId: item.categoryId,
      })),
      ...receipt.skipped.map((item) => ({
        id: item.id,
        checked: false,
        text: item.text,
        amount: item.amountCents === null ? "" : centsToInput(item.amountCents),
        categoryId: item.categoryId,
      })),
    ],
    fileName: receipt.file?.originalName ?? null,
  };
  const group = groups.find((item) => item.id === receipt.groupId);
  return group ? moveDraft(draft, group) : draft;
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
  | { kind: "error"; message: string; field: DraftField };

/** The field of the form with a problem: a field of the receipt, the lines, or a part of a line. */
export type DraftField =
  | { kind: "group" | "date" | "title" | "total" | "lines" }
  | { kind: "text" | "amount" | "category"; lineId: string };

/** A part of a line in the form. */
export type LinePart = "check" | "text" | "amount" | "category";

/** The id of the input of one part of a line. The form uses it to focus a part with a problem. */
export function linePartId(lineId: string, part: LinePart): string {
  return `line-${lineId}-${part}`;
}

/** True if `a` and `b` are the same field. */
export function sameField(a: DraftField, b: DraftField): boolean {
  if (a.kind !== b.kind) return false;
  return !("lineId" in a) || !("lineId" in b) || a.lineId === b.lineId;
}

function problem(message: string, field: DraftField): DraftCheck {
  return { kind: "error", message, field };
}

/** The photo of a line of the saved receipt, by the ID of the line. */
export type PhotoOf = (lineId: string) => string | null;

/**
 * Checks the form. Gives the fields of the receipt, or the first problem as a German sentence
 * with its field. The form does not change the photos: `photoOf` gives the photo of each line
 * from the saved receipt. A new line has no photo.
 */
export function checkDraft(
  draft: Draft,
  groups: readonly Group[],
  photoOf: PhotoOf = () => null,
): DraftCheck {
  const group = groups.find((item) => item.id === draft.groupId);
  if (!group) return problem("Wähle eine Gruppe.", { kind: "group" });
  if (!ISO_DAY.safeParse(draft.date).success) {
    return problem("Gib das Datum der Zahlung ein.", { kind: "date" });
  }
  if (draft.title.trim() === "") return problem("Gib dem Beleg einen Titel.", { kind: "title" });
  const total = draft.total.trim() === "" ? null : parseEuro(draft.total);
  if (total === null && draft.total.trim() !== "") {
    return problem("Die Gesamtsumme ist kein Betrag.", { kind: "total" });
  }
  const checked = draft.lines.filter((line) => line.checked);
  if (checked.length === 0) return problem("Hake mindestens eine Position an.", { kind: "lines" });
  const items: Item[] = [];
  for (const [index, line] of checked.entries()) {
    const name = line.text.trim() === "" ? `Position ${String(index + 1)}` : `„${line.text}“`;
    if (line.text.trim() === "") {
      return problem(`${name} hat keinen Text.`, { kind: "text", lineId: line.id });
    }
    const cents = parseEuro(line.amount);
    if (cents === null) {
      return problem(`${name} hat keinen gültigen Betrag.`, { kind: "amount", lineId: line.id });
    }
    if (!group.categories.some((category) => category.id === line.categoryId)) {
      return problem(`Wähle eine Kategorie für ${name}.`, { kind: "category", lineId: line.id });
    }
    items.push({
      id: line.id,
      text: line.text.trim(),
      amountCents: cents,
      categoryId: line.categoryId,
      photo: photoOf(line.id),
    });
  }
  // The unchecked lines stay, so that the user can take them later. An empty line goes.
  const skipped: SkippedItem[] = draft.lines
    .filter((line) => !line.checked && (line.text.trim() !== "" || line.amount.trim() !== ""))
    .map((line) => ({
      id: line.id,
      text: line.text.trim(),
      amountCents: parseEuro(line.amount),
      categoryId: line.categoryId,
      photo: photoOf(line.id),
    }));
  return {
    kind: "ok",
    fields: {
      groupId: group.id,
      date: draft.date,
      vendor: draft.vendor.trim(),
      title: draft.title.trim(),
      invoiceTotalCents: total,
      items,
      skipped,
      note: draft.note.trim(),
    },
  };
}
