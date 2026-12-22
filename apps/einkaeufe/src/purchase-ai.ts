// The request to the AI that reads a receipt, and how its answer fills the form.

import { centsToInput } from "@pocket-apps/core/euro";
import { lineIds } from "@pocket-apps/core/receipt-file";
import { z } from "zod";
import { quantityToInput, type Draft } from "./draft.ts";
import { READ_INSTRUCTIONS } from "./read-instructions.ts";
import { categorySchema, unitSchema } from "./schema.ts";

/** The answer of the AI. Empty fields are `null`: OpenAI needs every field. */
export const aiAnswerSchema = z.object({
  status: z.enum(["receipt", "no_receipt"]),
  /** Only for "no_receipt": what the AI saw, in German. */
  message: z.string().nullable(),
  store: z.string().nullable(),
  branch: z.string().nullable(),
  /** "2026-12-10" */
  date: z.string().nullable(),
  /** "19:26" */
  time: z.string().nullable(),
  /** The paid amount, in euros. */
  total: z.number().nullable(),
  items: z.array(
    z.object({
      text: z.string().nullable(),
      name: z.string(),
      quantity: z.number(),
      unit: unitSchema,
      /** The amount of the whole line, in euros. A discount is negative. */
      amount: z.number(),
      category: categorySchema,
      /** A doubt about this line, in German. */
      note: z.string().nullable(),
    }),
  ),
});

export type AiAnswer = z.infer<typeof aiAnswerSchema>;

/** The instructions for the answer above. */
export const APP_INSTRUCTIONS = [
  READ_INSTRUCTIONS,
  'If the file is not a receipt, set status to "no_receipt", give a short German message, set the other fields to null and items to an empty list.',
].join("\n");

/** The text of the message that holds the file. */
export const FILE_TEXT = "Lies diesen Kassenbon.";

const ISO_DAY = z.iso.date();
const TIME = z.iso.time({ precision: -1 });

/** The text without spaces at its ends, or `fallback` if nothing is left. */
function textOr(text: string | null, fallback: string): string {
  const trimmed = text?.trim() ?? "";
  return trimmed === "" ? fallback : trimmed;
}

/**
 * The form with the answer of the AI. A field that the AI left empty keeps its value. Only the day
 * goes empty: the form starts with today, and the receipt of another day must not get this day.
 */
export function draftFromAnswer(draft: Draft, answer: AiAnswer): Draft {
  // The text on the receipt is the same at each reading. A discount can have only a name.
  const idOf = lineIds(
    draft.lines.map((line) => ({ id: line.id, text: textOr(line.text, line.name) })),
  );
  return {
    ...draft,
    store: textOr(answer.store, draft.store),
    branch: textOr(answer.branch, draft.branch),
    date: ISO_DAY.safeParse(answer.date).data ?? "",
    time: TIME.safeParse(answer.time).data ?? draft.time,
    total: answer.total === null ? draft.total : centsToInput(Math.round(answer.total * 100)),
    lines: answer.items.map((item) => ({
      id: idOf(textOr(item.text, item.name)),
      text: item.text?.trim() ?? "",
      name: item.name.trim(),
      quantity: quantityToInput(item.quantity > 0 ? item.quantity : 1),
      unit: item.unit,
      amount: centsToInput(Math.round(item.amount * 100)),
      category: item.category,
      note: item.note?.trim() ?? "",
    })),
  };
}
