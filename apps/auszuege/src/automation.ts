// Adds statements without the app: a job on GitHub (repository `automations`) runs this code in Node.js.
// An AI writes the entry. Nobody looks at it before the save, so this file checks what it can.
// Import only files without browser code.

import { newDataFile, readCurrentData, withData } from "@pocket-apps/core/data-file/shape";
import { uniqueName } from "@pocket-apps/core/receipt-file/names";
import { fileExtension } from "@pocket-apps/core/receipt-file/types";
import { z } from "zod";
import {
  cleanNumber,
  findAccount,
  isDepot,
  isIban,
  looksLikeIban,
  shortNumber,
} from "./accounts.ts";
import { statementAnswerSchema, type StatementAnswer } from "./answer-shape.ts";
import {
  schema,
  type Account,
  type Statement,
  type StatementData,
  type StatementFile,
} from "./data-shape.ts";
import { countText, formatDay, KIND_LABELS } from "./format.ts";
import { READ_INSTRUCTIONS } from "./read-instructions.ts";
import {
  daysBetween,
  differenceOf,
  duplicateOf,
  fileBaseName,
  saveStatements,
  takenNames,
} from "./statements.ts";

/** What the AI writes. One file can have the statements of several accounts. */
export const entrySchema = z.object({ statements: z.array(statementAnswerSchema).min(1) });

/** The file that the entry comes from. */
export type Source = {
  /** The ID of the first statement in the file. The same source never gives a statement twice. */
  id: string;
  /** The data does not keep it: it can have the number of the account. */
  originalName: string;
  /** With the dot: ".pdf". */
  extension: string;
  /** The media type, for example "application/pdf". */
  type: string;
  /** Names in the app folder that the data does not know, for example of a run that stopped. */
  takenNames?: readonly string[];
};

export type AddResult =
  | { status: "known" }
  /**
   * `problems`: for the AI, in English. It can correct the entry. `final`: only the user can solve it,
   * so the job does not ask the AI again. An AI that "corrects" the days would add bookings twice.
   */
  | { status: "wrong"; problems: string[]; final?: true }
  /** `text`: the new data file. `fileName`: the name for the source file in the app folder. */
  | { status: "added"; text: string; fileName: string; title: string; notes: string[] };

/** A data file without statements, for the test of the job. */
export function emptyFile(): string {
  return newDataFile(schema);
}

/** "abc" for the first statement in the file, then "abc-2", "abc-3". */
const statementId = (sourceId: string, index: number) =>
  index === 0 ? sourceId : `${sourceId}-${String(index + 1)}`;

const hasSource = (data: StatementData, sourceId: string) =>
  data.statements.some(({ id }) => id === sourceId || id.startsWith(`${sourceId}-`));

/** True if the source is already in the data. It throws if this code does not fit the data file. */
export function isKnown(text: string, sourceId: string): boolean {
  return hasSource(readCurrentData(text, schema), sourceId);
}

/** The JSON schema of the answer. */
export const answerSchema: unknown = z.toJSONSchema(entrySchema);

/** The instructions for the AI. It also gets the file, but no data of the user. */
export const instructions = [
  READ_INSTRUCTIONS,
  "",
  "Differences for this task:",
  "- Nobody checks your answer. If you cannot read a number, there is no entry.",
  "- There is no entry if the file is not a statement of an account, a card or a depot.",
].join("\n");

/** A booking of a card can be older than its statement, and a bank can print a day after its end. */
const MAX_DAYS_BEFORE = 60;
const MAX_DAYS_AFTER = 7;

const cents = (euros: number) => Math.round(euros * 100);
/** The text if it is a day (YYYY-MM-DD). */
const dayOf = (text: string | null) => z.iso.date().safeParse(text).data ?? null;
const pageOf = (page: number | null) =>
  page !== null && Number.isInteger(page) && page > 0 ? page : null;
const textOf = (text: string | null) => text?.trim() ?? "";

type NewStatement = Omit<Statement, "file">;
type ReadResult =
  | { status: "ok"; account: Omit<Account, "id">; statement: Omit<NewStatement, "accountId"> }
  | { status: "wrong"; problems: string[] };

/** The statement of the AI with the types of the data, or what is wrong with it. */
function readStatement(answer: StatementAnswer, id: string, now: Date): ReadResult {
  const { kind } = answer;
  const depot = isDepot(kind);
  const number = cleanNumber(answer.number ?? "");
  const problems: string[] = [];
  if (answer.bank.trim() === "") problems.push("The bank is missing.");
  if (number === "") problems.push("The number is missing.");
  if (looksLikeIban(number) && !isIban(number)) {
    problems.push(`The check digits of the IBAN ${number} are wrong. Read it again.`);
  }
  const to = dayOf(answer.to);
  if (to === null)
    return { status: "wrong", problems: [...problems, "to is not a day (YYYY-MM-DD)."] };
  // A day more: the job can run in another time zone.
  if (daysBetween(now.toISOString().slice(0, 10), to) > 1)
    problems.push(`to ${to} is in the future.`);
  const from = dayOf(answer.from);
  if (!depot && from === null) problems.push("from is not a day (YYYY-MM-DD).");
  if (from !== null && from > to) problems.push(`from ${from} is after to ${to}.`);
  if (answer.closing === null) problems.push("closing is missing.");
  if (!depot && answer.opening === null) problems.push("opening is missing.");

  const bookings = (depot ? [] : answer.bookings).filter(({ amount }) => cents(amount) !== 0);
  for (const { date, amount } of bookings) {
    if (dayOf(date) === null) {
      problems.push(`The date "${date}" of a booking is not a day (YYYY-MM-DD).`);
    } else if (
      daysBetween(date, from ?? to) > MAX_DAYS_BEFORE ||
      daysBetween(to, date) > MAX_DAYS_AFTER
    ) {
      problems.push(`The booking of ${String(amount)} on ${date} is outside of the period.`);
    }
  }
  const holdings = depot ? answer.holdings : [];
  if (holdings.some(({ shares }) => shares <= 0)) problems.push("The shares of a security are 0.");
  if (holdings.some(({ name }) => name.trim() === "")) problems.push("A security has no name.");

  const statement: Omit<NewStatement, "accountId"> = {
    id,
    label: textOf(answer.label),
    from: depot ? null : from,
    to,
    openingCents: depot ? null : cents(answer.opening ?? 0),
    closingCents: cents(answer.closing ?? 0),
    bookings: bookings.map((row, index) => ({
      id: `${id}-b${String(index + 1)}`,
      date: row.date,
      amountCents: cents(row.amount),
      party: textOf(row.party),
      purpose: textOf(row.purpose),
      type: textOf(row.type),
      note: "",
      page: pageOf(row.page),
    })),
    holdings: holdings.map((row, index) => ({
      id: `${id}-h${String(index + 1)}`,
      name: row.name.trim(),
      isin: cleanNumber(row.isin ?? ""),
      wkn: cleanNumber(row.wkn ?? ""),
      shares: row.shares,
      price: row.price,
      valueCents: cents(row.value),
      page: pageOf(row.page),
    })),
    note: "",
  };
  const difference = differenceOf(kind, statement);
  if (problems.length === 0 && difference !== 0) {
    problems.push(
      depot
        ? `The values of the securities and closing differ by ${String(difference)} cents.`
        : `opening plus all ${String(bookings.length)} bookings and closing differ by ${String(difference)} cents. Look for a missing booking or a wrong sign.`,
    );
  }
  if (problems.length > 0) return { status: "wrong", problems };
  const name = answer.name.trim() || KIND_LABELS[kind];
  const account = { bank: answer.bank.trim(), kind, name, number };
  return { status: "ok", account, statement };
}

/** True if both have the same last day or a day in common: their bookings would be in the data twice. */
function overlap(a: NewStatement, b: NewStatement): boolean {
  if (a.accountId !== b.accountId) return false;
  if (a.to === b.to) return true;
  return a.from !== null && b.from !== null && a.from < b.to && b.from < a.to;
}

const periodOf = ({ from, to, closingCents }: NewStatement) =>
  `${from === null ? to : `${from} to ${to}`} (closing ${String(closingCents / 100)})`;

/** Checks the entry of the AI and adds it to the data file. The caller saves the result. */
export function addEntry(
  text: string,
  entry: unknown,
  source: Source,
  now: Date = new Date(),
): AddResult {
  const data = readCurrentData(text, schema);
  if (hasSource(data, source.id)) return { status: "known" };

  const parsed = entrySchema.strict().safeParse(entry);
  if (!parsed.success) return { status: "wrong", problems: [z.prettifyError(parsed.error)] };

  const accounts: Account[] = [];
  const added: { account: Account; statement: NewStatement }[] = [];
  const problems: string[] = [];
  const finalProblems: string[] = [];
  for (const [index, answer] of parsed.data.statements.entries()) {
    const id = statementId(source.id, index);
    const place = parsed.data.statements.length > 1 ? `Statement ${String(index + 1)}: ` : "";
    const read = readStatement(answer, id, now);
    if (read.status === "wrong") {
      problems.push(...read.problems.map((problem) => `${place}${problem}`));
      continue;
    }
    let account = findAccount([...data.accounts, ...accounts], read.account);
    if (!account) {
      account = { id: `${id}-a`, ...read.account };
      accounts.push(account);
    }
    const statement = { ...read.statement, accountId: account.id };
    // The user can have added the statement in the app before, or the bank sent it twice.
    const duplicate = duplicateOf(data, statement, null);
    if (duplicate?.closingCents === statement.closingCents) continue;
    const saved = data.statements.find((other) => overlap(other, statement));
    if (saved) {
      finalProblems.push(
        `${place}The app already has another statement of ${account.name} ${shortNumber(account.number)} for ${periodOf(saved)}. This one is for ${periodOf(statement)}.`,
      );
      continue;
    }
    if (added.some((other) => overlap(other.statement, statement))) {
      problems.push(
        `${place}Your answer has another statement of this account with the same days. Write each statement once, with all its bookings.`,
      );
      continue;
    }
    added.push({ account, statement });
  }
  if (problems.length > 0) return { status: "wrong", problems };
  if (finalProblems.length > 0) return { status: "wrong", problems: finalProblems, final: true };
  const [first] = added;
  if (!first) return { status: "known" };

  // The same names as in the app: "2024-02-02-dkb-tagesgeld-7925.pdf". All statements share the file.
  const fileName = uniqueName(
    fileBaseName(first.account, first.statement.to),
    fileExtension({ name: source.extension, type: source.type }),
    new Set([...takenNames(data, source.id), ...(source.takenNames ?? [])]),
  );
  const file: StatementFile = { name: fileName, originalName: fileName, type: source.type };
  const statements = added.map(({ statement }) => ({ ...statement, file }));
  const next = schema.validate.safeParse(saveStatements(data, accounts, statements));
  // For example an amount that is too large, or a negative price.
  if (!next.success) return { status: "wrong", problems: [z.prettifyError(next.error)] };
  const nameOf = ({ bank, name, number }: Account) => `${bank} ${name} ${shortNumber(number)}`;
  return {
    status: "added",
    text: withData(text, schema, next.data, now),
    fileName,
    title: added
      .map(({ account, statement }) => {
        const count = isDepot(account.kind)
          ? countText(statement.holdings.length, "Wertpapier", "Wertpapiere")
          : countText(statement.bookings.length, "Buchung", "Buchungen");
        return `${nameOf(account)}, ${formatDay(statement.to)}, ${count}`;
      })
      .join("; "),
    notes: accounts
      .filter((account) => added.some((item) => item.account === account))
      .map((account) => `Neues Konto: ${nameOf(account)}`),
  };
}
