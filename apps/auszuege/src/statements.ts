// The statements of the accounts: checks, gaps, search and changes. Without browser code.

import { slugWords } from "@pocket-apps/core/receipt-file/names";
import type { Account, AccountKind, Booking, Statement, StatementData } from "./data-shape.ts";

const DAY_MS = 24 * 60 * 60 * 1000;

export function daysBetween(from: string, to: string): number {
  return Math.round((Date.parse(to) - Date.parse(from)) / DAY_MS);
}

/** The statements of an account, the newest first. */
export function statementsOf(data: StatementData, accountId: string): Statement[] {
  return data.statements
    .filter((statement) => statement.accountId === accountId)
    .toSorted((a, b) => b.to.localeCompare(a.to) || (b.from ?? "").localeCompare(a.from ?? ""));
}

type Sums = Pick<Statement, "openingCents" | "closingCents"> & {
  bookings: readonly Pick<Booking, "amountCents">[];
  holdings: readonly { valueCents: number }[];
};

/**
 * How many cents are missing between the numbers of a statement: 0 if they fit. An account: the
 * opening balance plus all bookings gives the closing balance. A depot: the values of the
 * securities give the value of the depot. `null`: the opening balance is not known.
 */
export function differenceOf(kind: AccountKind, sums: Sums): number | null {
  if (kind === "depot") {
    return sums.closingCents - sums.holdings.reduce((sum, item) => sum + item.valueCents, 0);
  }
  if (sums.openingCents === null) return null;
  const moved = sums.bookings.reduce((sum, item) => sum + item.amountCents, 0);
  return sums.closingCents - sums.openingCents - moved;
}

/** A place in the list where a statement is probably missing. The days are of its neighbors. */
export type Gap = { after: string; before: string };

/** Two statements of an account follow each other if at most this many days are between them. */
const MAX_PAUSE_DAYS = 5;

/** The value in the middle. Of two, the lower one: a gap makes a pause longer, never shorter. */
function median(values: readonly number[]): number {
  return values.toSorted((a, b) => a - b)[Math.floor((values.length - 1) / 2)] ?? 0;
}

/**
 * The gaps between the statements of an account. The end of one statement must be the start of the
 * next one: the same balance, and no days between them. A statement of a depot shows only one day:
 * there, a gap is a pause that is much longer than the usual one of this depot.
 *
 * A bank makes no statement of a card for a month without purchases. After such a month, the card is
 * paid: the next statement starts at 0. After a month with purchases, it starts with their sum.
 */
export function gapsOf(kind: AccountKind, statements: readonly Statement[]): Gap[] {
  const sorted = statements.toSorted((a, b) => a.to.localeCompare(b.to));
  const pairs = sorted.flatMap((next, index) => {
    const last = sorted[index - 1];
    return last && last.to !== next.to ? [{ last, next }] : [];
  });
  const usual = median(pairs.map(({ last, next }) => daysBetween(last.to, next.to)));
  return pairs
    .filter(({ last, next }) => {
      if (next.from === null || next.openingCents === null) {
        return pairs.length > 1 && daysBetween(last.to, next.to) > usual * 1.5;
      }
      const paused = daysBetween(last.to, next.from) > MAX_PAUSE_DAYS;
      if (kind === "card" && paused && next.openingCents === 0) return false;
      return paused || next.openingCents !== last.closingCents;
    })
    .map(({ last, next }) => ({ after: last.to, before: next.from ?? next.to }));
}

export type AccountState = {
  account: Account;
  statements: Statement[];
  /** The newest statement. */
  latest: Statement | null;
  gaps: Gap[];
};

export function accountState(data: StatementData, account: Account): AccountState {
  const statements = statementsOf(data, account.id);
  return {
    account,
    statements,
    latest: statements[0] ?? null,
    gaps: gapsOf(account.kind, statements),
  };
}

/** The balances of an account by day, the oldest first: for the chart. */
export function balancePoints(statements: readonly Statement[]): { day: string; cents: number }[] {
  const points = new Map<string, number>();
  for (const statement of statements.toSorted((a, b) => a.to.localeCompare(b.to))) {
    if (statement.from !== null && statement.openingCents !== null && !points.has(statement.from)) {
      points.set(statement.from, statement.openingCents);
    }
    points.set(statement.to, statement.closingCents);
  }
  return Array.from(points, ([day, cents]) => ({ day, cents })).toSorted((a, b) =>
    a.day.localeCompare(b.day),
  );
}

/** The money that came in and went out, in cents. `outCents` is 0 or negative. */
export type Flow = { inCents: number; outCents: number };

export function flowOf(bookings: readonly Pick<Booking, "amountCents">[]): Flow {
  const flow = { inCents: 0, outCents: 0 };
  for (const { amountCents } of bookings) {
    if (amountCents > 0) flow.inCents += amountCents;
    else flow.outCents += amountCents;
  }
  return flow;
}

/** More bars than this are too thin: then one bar is a year. */
const MAX_BARS = 36;

/** The flow of each statement for the chart, the oldest first, or of each year if there are many. */
export function flowPoints(statements: readonly Statement[]): (Flow & { key: string })[] {
  const sorted = statements.toSorted((a, b) => a.to.localeCompare(b.to));
  const length = sorted.length > MAX_BARS ? 4 : 10;
  const keys = [...new Set(sorted.map(({ to }) => to.slice(0, length)))];
  return keys.map((key) => {
    const items = sorted.filter(({ to }) => to.startsWith(key));
    return { key, ...flowOf(items.flatMap(({ bookings }) => bookings)) };
  });
}

export type FoundBooking = { statement: Statement; booking: Booking };

/** Each word must be in the text. An amount fits with or without its sign and its dots. */
function matches(booking: Booking, words: readonly string[]): boolean {
  const amount = (Math.abs(booking.amountCents) / 100).toFixed(2).replace(".", ",");
  const text =
    `${booking.party} ${booking.purpose} ${booking.type} ${booking.note} ${amount} ${booking.date.split("-").toReversed().join(".")}`.toLowerCase();
  return words.every((word) => text.includes(word));
}

/** The bookings with all words of `query`, over all statements, the newest first. */
export function searchBookings(statements: readonly Statement[], query: string): FoundBooking[] {
  const words = query
    .replaceAll("€", " ")
    .toLowerCase()
    .split(/\s+/)
    .map((word) => (/^[-+]?[\d.]+,\d*$/.test(word) ? word.replace(/[-+.]/g, "") : word))
    .filter((word) => word !== "");
  if (words.length === 0) return [];
  return statements
    .flatMap((statement) => statement.bookings.map((booking) => ({ statement, booking })))
    .filter(({ booking }) => matches(booking, words))
    .toSorted((a, b) => b.booking.date.localeCompare(a.booking.date));
}

/** A saved statement of the same account that ends on the same day, or `null`. */
export function duplicateOf(
  data: StatementData,
  statement: Pick<Statement, "accountId" | "to">,
  id: string | null,
): Statement | null {
  return (
    data.statements.find(
      (other) =>
        other.id !== id && other.accountId === statement.accountId && other.to === statement.to,
    ) ?? null
  );
}

/** Changes the saved statements with the same IDs, or adds them. New accounts come first. */
export function saveStatements(
  data: StatementData,
  accounts: readonly Account[],
  statements: readonly Statement[],
): StatementData {
  const changed = new Map(statements.map((statement) => [statement.id, statement]));
  const known = new Set(data.statements.map(({ id }) => id));
  return withoutEmptyAccounts({
    accounts: [...data.accounts, ...accounts],
    statements: [
      ...data.statements.map((statement) => changed.get(statement.id) ?? statement),
      ...statements.filter(({ id }) => !known.has(id)),
    ],
  });
}

/** Changes the note of a statement, or of one of its bookings. */
export function setNote(
  data: StatementData,
  target: { statementId: string; bookingId: string | null },
  note: string,
): StatementData {
  return {
    ...data,
    statements: data.statements.map((statement) => {
      if (statement.id !== target.statementId) return statement;
      if (target.bookingId === null) return { ...statement, note };
      const bookings = statement.bookings.map((booking) =>
        booking.id === target.bookingId ? { ...booking, note } : booking,
      );
      return { ...statement, bookings };
    }),
  };
}

export function removeStatement(data: StatementData, id: string): StatementData {
  return withoutEmptyAccounts({
    ...data,
    statements: data.statements.filter((statement) => statement.id !== id),
  });
}

/** An account lives only as long as it has a statement. */
function withoutEmptyAccounts(data: StatementData): StatementData {
  const used = new Set(data.statements.map(({ accountId }) => accountId));
  return { ...data, accounts: data.accounts.filter(({ id }) => used.has(id)) };
}

/** The names of the files of all other statements. */
export function takenNames(data: StatementData, exceptId: string | null): Set<string> {
  return new Set(
    data.statements.flatMap(({ id, file }) =>
      file !== null && id !== exceptId ? [file.name] : [],
    ),
  );
}

/** The name for the file, without its extension: "2024-02-02-dkb-tagesgeld-7925". */
export function fileBaseName(account: Omit<Account, "id">, to: string): string {
  const words = [...slugWords(account.bank).slice(0, 2), ...slugWords(account.name).slice(0, 3)];
  return [to, ...words, ...slugWords(account.number.slice(-4))].join("-");
}
