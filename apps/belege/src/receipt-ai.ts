// The request to the AI that reads a receipt, and how its answer fills the form.

import { centsToInput } from "@pocket-apps/core/euro";
import { newId } from "@pocket-apps/core/new-id";
import { z } from "zod";
import type { Draft } from "./draft.ts";
import type { Group } from "./schema.ts";

/**
 * The answer of the AI. The root is an object, and empty fields are `null`: OpenAI needs every
 * field. `status` tells if the file is a receipt at all.
 */
export const aiAnswerSchema = z.object({
  status: z.enum(["receipt", "no_receipt"]),
  /** Only for "no_receipt": what the AI saw, in German. */
  message: z.string().nullable(),
  vendor: z.string().nullable(),
  /** The day of the invoice or of the payment: "2026-12-10". */
  date: z.string().nullable(),
  /** The total of the whole invoice, in euros. */
  total: z.number().nullable(),
  /** A short German name for the lines that fit the group. */
  title: z.string().nullable(),
  items: z.array(
    z.object({
      text: z.string(),
      /** The gross amount of the line, in euros. A discount is negative. */
      amount: z.number(),
      /** The name of a category of the group. */
      category: z.string().nullable(),
      /** True: the line fits the group, for example a book for work in "Werbungskosten". */
      fits: z.boolean(),
    }),
  ),
});

export type AiAnswer = z.infer<typeof aiAnswerSchema>;

/** The text of the message that holds the file. */
export const FILE_TEXT = "Lies diesen Beleg.";

/**
 * The format of a title, for the AI. All titles look the same: what the user bought, without the
 * vendor, the day and the amount (the screen shows them next to the title).
 */
const TITLE_RULE = [
  "A title is a short German name of what the person bought, at most 40 characters.",
  "It has no vendor, no date and no amount.",
  'For one line, it is the short name of the article, for example "Fachbuch TypeScript".',
  'For two or three lines, it names the main articles, for example "Monitor und Tastatur".',
  'For more lines, it is a common term, for example "Büromaterial" or "Druckerpatronen und Papier".',
].join(" ");

/** The answer of the AI for a title. */
export const titleAnswerSchema = z.object({ title: z.string() });

/** The task for the AI: give a title for the checked lines of a receipt. */
export function buildTitleInstructions(group: Group): string {
  return [
    `You give a title to a receipt of a person in Germany, in the group "${group.name}".`,
    "The person sends the vendor and the lines that count.",
    TITLE_RULE,
  ].join("\n");
}

/** The message for a title: the vendor and the checked lines with a text. Only these go to the AI. */
export function titleRequest(draft: Draft): string {
  const lines = draft.lines
    .filter((line) => line.checked && line.text.trim() !== "")
    .map((line) => `- ${line.text.trim()}`);
  const vendor = draft.vendor.trim();
  return [...(vendor === "" ? [] : [`Händler: ${vendor}`]), "Positionen:", ...lines].join("\n");
}

/** True if the form has a checked line with a text: then the AI can give a title. */
export function canSuggestTitle(draft: Draft): boolean {
  return draft.lines.some((line) => line.checked && line.text.trim() !== "");
}

/** The task for the AI: read the lines of one receipt for one group of costs. */
export function buildInstructions(group: Group): string {
  const categories = group.categories.map((category) => `- ${category.name}`).join("\n");
  return [
    "You read a receipt or an invoice (a photo or a PDF file) for a person in Germany.",
    `The person collects costs of the group "${group.name}" for the tax return.`,
    "",
    "Give:",
    '- vendor: the short, well-known name of the shop or the company that sent the invoice, without the legal form, for example "Edeka", "Thalia" or "Amazon".',
    "- date: the day of the invoice as YYYY-MM-DD.",
    "- total: the total amount of the whole invoice in euros, with VAT.",
    "- items: one entry for each line of the invoice. text: a short German name of the article. amount: the gross amount of the line in euros (with VAT, after the discount of the line). Give shipping as its own line. Give a discount on the whole invoice as its own line with a negative amount.",
    `- category: for each line, the best category of this list, with the exact name:\n${categories}`,
    `- fits: true if the line is a cost of the group "${group.name}". For "Werbungskosten", these are costs for the job of an employee: work tools, books for the job, courses, a part of phone and internet. Private things (food, clothes, toys, cosmetics) are false. Food and drinks are false. If you are not sure, give false: the person checks the lines.`,
    `- title: the title of the lines with fits true. ${TITLE_RULE} If no line fits, give null.`,
    "",
    'If the file is not a receipt or an invoice, set status to "no_receipt", give a short German message, and set all other fields to null and items to an empty list.',
    "Write all texts in German. Do not invent lines or amounts that the file does not show.",
  ].join("\n");
}

const ISO_DAY = z.iso.date();

/** The text without spaces at the ends, or `null` if nothing is left. */
function nonEmpty(text: string | null): string | null {
  const trimmed = text?.trim() ?? "";
  return trimmed === "" ? null : trimmed;
}

/**
 * The form with the answer of the AI. The AI lines replace the lines of the form. A field that
 * the AI left empty keeps its value. The group and the note do not change. An AI line with the
 * text of an old line keeps the ID of the old line: then it keeps its photo too.
 */
export function draftFromAnswer(draft: Draft, answer: AiAnswer, group: Group): Draft {
  const byName = new Map(
    group.categories.map((category) => [category.name.trim().toLowerCase(), category.id]),
  );
  const fallback =
    byName.get("sonstiges") ?? group.categories[group.categories.length - 1]?.id ?? "";
  const key = (text: string) => text.trim().toLowerCase();
  // The IDs of the old lines by their text. Each old ID goes to one AI line only.
  const oldIds = new Map<string, string[]>();
  for (const line of draft.lines) {
    oldIds.set(key(line.text), [...(oldIds.get(key(line.text)) ?? []), line.id]);
  }
  return {
    ...draft,
    vendor: nonEmpty(answer.vendor) ?? draft.vendor,
    date: answer.date !== null && ISO_DAY.safeParse(answer.date).success ? answer.date : draft.date,
    title: nonEmpty(answer.title) ?? draft.title,
    total: answer.total === null ? draft.total : centsToInput(Math.round(answer.total * 100)),
    lines: answer.items.map((item) => ({
      id: oldIds.get(key(item.text))?.shift() ?? newId(),
      checked: item.fits,
      text: item.text.trim(),
      amount: centsToInput(Math.round(item.amount * 100)),
      categoryId:
        (item.category === null ? undefined : byName.get(item.category.trim().toLowerCase())) ??
        fallback,
    })),
  };
}
