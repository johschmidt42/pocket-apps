// The request to the AI that reads a statement, and how its answer fills the form.

import { centsToInput } from "@pocket-apps/core/euro";
import { newId } from "@pocket-apps/core/new-id";
import { z } from "zod";
import { statementAnswerSchema, type StatementAnswer } from "./answer-shape.ts";
import { cleanNumber, findAccount } from "./accounts.ts";
import { numberToInput, type Draft, type StatementDraft } from "./draft.ts";
import { formatDay, KIND_LABELS } from "./format.ts";
import { READ_INSTRUCTIONS } from "./read-instructions.ts";
import type { Statement, StatementData } from "./schema.ts";

/** The answer of the AI. See `answer-shape.ts` for one statement. */
export const aiAnswerSchema = z.object({
  status: z.enum(["statement", "no_statement"]),
  /** Only for "no_statement": what the AI saw, in German. */
  message: z.string().nullable(),
  statements: z.array(statementAnswerSchema),
});

export type AiAnswer = z.infer<typeof aiAnswerSchema>;

/** The instructions for the answer above. */
export const INSTRUCTIONS = [
  READ_INSTRUCTIONS,
  'If the file is not such a statement, set status to "no_statement", say in message in one short German sentence what it is, and give an empty list of statements.',
].join("\n");

/** The text of the message that holds the file. */
export const FILE_TEXT = "Lies diesen Auszug.";

const ISO_DAY = z.iso.date();
const dayOr = (text: string | null) => ISO_DAY.safeParse(text).data ?? "";
const euros = (value: number | null) =>
  value === null ? "" : centsToInput(Math.round(value * 100));
const textOf = (text: string | null) => text?.trim() ?? "";

function statementFrom(answer: StatementAnswer, data: StatementData): StatementDraft {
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
      note: "",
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
    note: "",
  };
}

/**
 * The AI does not know the notes of the user. A booking with the same day, amount and party keeps
 * its note. The party can have a new spelling: then the only booking of the day with the amount gets it.
 * The note of a booking that is gone goes to the statement: no note gets lost.
 */
function withNotes(read: StatementDraft, old: StatementDraft | undefined): StatementDraft {
  const bookings = [...read.bookings];
  const notes = old?.note ? [old.note] : [];
  for (const { date, amount, party, note } of old?.bookings ?? []) {
    if (note === "") continue;
    const same = bookings.filter((row) => row.date === date && row.amount === amount);
    const booking =
      same.find((row) => row.party === party && row.note === "") ??
      (same.length === 1 && same[0]?.note === "" ? same[0] : undefined);
    if (booking) bookings[bookings.indexOf(booking)] = { ...booking, note };
    else
      notes.push(
        `${[party, date && formatDay(date), `${amount} €`].filter(Boolean).join(", ")}: ${note}`,
      );
  }
  return { ...read, bookings, note: notes.join("\n") };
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
  if (!saved) {
    // The user can have typed notes already, and then the AI reads the file again.
    return {
      ...draft,
      statements: statements.map((item, i) => withNotes(item, draft.statements[i])),
    };
  }
  const own = statements.find(({ accountId }) => accountId === saved.accountId);
  // One statement of another account: the user corrects a wrong account.
  if (!own && statements.length > 1) return null;
  const [old] = draft.statements;
  return { ...draft, statements: [{ ...withNotes(own ?? first, old), id: saved.id }] };
}
