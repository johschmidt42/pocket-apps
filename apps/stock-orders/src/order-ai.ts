// The request to the AI that reads the statement of an order, and how its answer fills the form.

import { centsToInput } from "@pocket-apps/core/euro";
import { z } from "zod";
import { numberToInput, optionalCents, type Draft } from "./draft.ts";
import { READ_INSTRUCTIONS } from "./read-instructions.ts";
import { KINDS } from "./schema.ts";
import { cleanId } from "./security-ids.ts";

/** The answer of the AI. Empty fields are `null`: OpenAI needs every field. */
export const aiAnswerSchema = z.object({
  status: z.enum(["order", "no_order"]),
  /** Only for "no_order": what the AI saw, in German. */
  message: z.string().nullable(),
  kind: z.enum(KINDS).nullable(),
  name: z.string().nullable(),
  isin: z.string().nullable(),
  wkn: z.string().nullable(),
  /** "2025-01-20" */
  date: z.string().nullable(),
  /** "10:15" */
  time: z.string().nullable(),
  shares: z.number().nullable(),
  /** In euros, as all amounts here. */
  price: z.number().nullable(),
  fees: z.number().nullable(),
  tax: z.number().nullable(),
  total: z.number().nullable(),
  savingsPlan: z.boolean().nullable(),
  broker: z.string().nullable(),
  venue: z.string().nullable(),
  orderNumber: z.string().nullable(),
  settlementDate: z.string().nullable(),
});

export type AiAnswer = z.infer<typeof aiAnswerSchema>;

/** The instructions for the answer above. */
export const INSTRUCTIONS = [
  READ_INSTRUCTIONS,
  "Set a field to null if the file does not show it. Also set price to null if it is only in another currency.",
  'If the file is not the statement of a purchase or a sale, or if it has more than one order, set status to "no_order", say in message in one short German sentence what it is, and set the other fields to null.',
].join("\n");

/** The text of the message that holds the file. */
export const FILE_TEXT = "Lies diese Wertpapierabrechnung.";

const ISO_DAY = z.iso.date();
const TIME = z.iso.time({ precision: -1 });

/** The text without spaces at its ends, or `fallback` if nothing is left. */
function textOr(text: string | null, fallback: string): string {
  const trimmed = text?.trim() ?? "";
  return trimmed === "" ? fallback : trimmed;
}

const toCents = (euros: number) => Math.round(euros * 100);

/** The price from the answer, or else from the amount and the shares. */
function priceOf(answer: AiAnswer): number | null {
  if (answer.price !== null) return answer.price;
  if (answer.total === null || answer.shares === null || answer.shares <= 0) return null;
  const costs = (answer.fees ?? 0) + (answer.tax ?? 0);
  const value = answer.kind === "sell" ? answer.total + costs : answer.total - costs;
  return Math.round((value / answer.shares) * 10_000) / 10_000;
}

/**
 * The form with the answer of the AI. A field that the AI left empty keeps its value. Only the day
 * and the time go empty: the form starts with today, and the order of another day must not get them.
 */
export function draftFromAnswer(draft: Draft, answer: AiAnswer): Draft {
  const price = priceOf(answer);
  return {
    ...draft,
    kind: answer.kind ?? draft.kind,
    name: textOr(answer.name, draft.name),
    isin: cleanId(textOr(answer.isin, draft.isin)),
    wkn: cleanId(textOr(answer.wkn, draft.wkn)),
    date: ISO_DAY.safeParse(answer.date).data ?? "",
    time: TIME.safeParse(answer.time).data ?? "",
    shares: answer.shares === null ? draft.shares : numberToInput(answer.shares),
    price: price === null ? draft.price : numberToInput(price),
    fees: answer.fees === null ? draft.fees : optionalCents(toCents(answer.fees)),
    tax: answer.tax === null ? draft.tax : optionalCents(toCents(answer.tax)),
    total: answer.total === null ? draft.total : centsToInput(Math.abs(toCents(answer.total))),
    savingsPlan: answer.savingsPlan ?? draft.savingsPlan,
    broker: textOr(answer.broker, draft.broker),
    venue: textOr(answer.venue, draft.venue),
    orderNumber: textOr(answer.orderNumber, draft.orderNumber),
    settlementDate: ISO_DAY.safeParse(answer.settlementDate).data ?? draft.settlementDate,
  };
}
