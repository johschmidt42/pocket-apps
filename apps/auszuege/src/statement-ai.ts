// The request to the AI that reads a statement, and how its answer fills the form.

import { centsToInput } from "@pocket-apps/core/euro";
import { newId } from "@pocket-apps/core/new-id";
import { z } from "zod";
import { cleanNumber, findAccount } from "./accounts.ts";
import { numberToInput, type Draft, type StatementDraft } from "./draft.ts";
import { KIND_LABELS } from "./format.ts";
import { READ_INSTRUCTIONS } from "./read-instructions.ts";
import { ACCOUNT_KINDS, type Statement, type StatementData } from "./schema.ts";

/** The answer of the AI. All amounts are in euros. Empty fields are `null`: OpenAI needs every field. */
export const aiAnswerSchema = z.object({
  status: z.enum(["statement", "no_statement"]),
  /** Only for "no_statement": what the AI saw, in German. */
  message: z.string().nullable(),
  statements: z.array(
    z.object({
      bank: z.string(),
      kind: z.enum(ACCOUNT_KINDS),
      name: z.string(),
      number: z.string().nullable(),
      label: z.string().nullable(),
      from: z.string().nullable(),
      to: z.string().nullable(),
      opening: z.number().nullable(),
      closing: z.number().nullable(),
      bookings: z.array(
        z.object({
          date: z.string(),
          amount: z.number(),
          party: z.string().nullable(),
          purpose: z.string().nullable(),
          type: z.string().nullable(),
          page: z.number().nullable(),
        }),
      ),
      holdings: z.array(
        z.object({
          name: z.string(),
          isin: z.string().nullable(),
          wkn: z.string().nullable(),
          shares: z.number(),
          price: z.number().nullable(),
          value: z.number(),
          page: z.number().nullable(),
        }),
      ),
    }),
  ),
});

export type AiAnswer = z.infer<typeof aiAnswerSchema>;

/** The instructions for the answer above. */
export const INSTRUCTIONS = [
  READ_INSTRUCTIONS,
  "Set a field to null if the file does not show it. Set price to null if it is only in another currency.",
  'If the file is not such a statement, set status to "no_statement", say in message in one short German sentence what it is, and give an empty list of statements.',
].join("\n");

/** The text of the message that holds the file. */
export const FILE_TEXT = "Lies diesen Auszug.";

const ISO_DAY = z.iso.date();
const dayOr = (text: string | null) => ISO_DAY.safeParse(text).data ?? "";
const euros = (value: number | null) =>
  value === null ? "" : centsToInput(Math.round(value * 100));
const textOf = (text: string | null) => text?.trim() ?? "";

function statementFrom(
  answer: AiAnswer["statements"][number],
  data: StatementData,
): StatementDraft {
  const facts = {
    bank: answer.bank.trim(),
    kind: answer.kind,
    number: cleanNumber(answer.number ?? ""),
  };
  const known = findAccount(data.accounts, facts);
  const page = (value: number | null) =>
    value !== null && Number.isInteger(value) && value > 0 ? value : null;
  return {
    ...facts,
    id: newId(),
    accountId: known?.id ?? "",
    // The kind of the known account wins: it decides which rows the form shows.
    kind: known?.kind ?? facts.kind,
    name: known?.name ?? (answer.name.trim() || KIND_LABELS[answer.kind]),
    label: textOf(answer.label),
    from: dayOr(answer.from),
    to: dayOr(answer.to),
    opening: euros(answer.opening),
    closing: euros(answer.closing),
    bookings: answer.bookings.map((row) => ({
      key: newId(),
      date: dayOr(row.date),
      amount: euros(row.amount),
      party: textOf(row.party),
      purpose: textOf(row.purpose),
      type: textOf(row.type),
      page: page(row.page),
    })),
    holdings: answer.holdings.map((row) => ({
      key: newId(),
      name: row.name.trim(),
      isin: cleanNumber(row.isin ?? ""),
      wkn: cleanNumber(row.wkn ?? ""),
      shares: numberToInput(row.shares),
      price: row.price === null ? "" : numberToInput(row.price),
      value: euros(row.value),
      page: page(row.page),
    })),
  };
}

/**
 * The form with the answer of the AI. `saved`: the saved statement that the user edits. Its file
 * can also have statements of other accounts: the form then takes only the one of this account.
 * `null`: the file has several statements, but none of this account.
 */
export function draftFromAnswer(
  draft: Draft,
  answer: AiAnswer,
  data: StatementData,
  saved: Pick<Statement, "id" | "accountId"> | null,
): Draft | null {
  const statements = answer.statements.map((statement) => statementFrom(statement, data));
  const [first] = statements;
  if (!first) return draft;
  if (!saved) return { ...draft, statements };
  const own = statements.find(({ accountId }) => accountId === saved.accountId);
  // One statement of another account: the user corrects a wrong account.
  if (!own && statements.length > 1) return null;
  return { ...draft, statements: [{ ...(own ?? first), id: saved.id }] };
}
