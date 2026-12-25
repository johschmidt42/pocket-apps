// The form of statements while the user types: the texts of the inputs. One file can have the
// statements of several accounts. The sub-page keeps the form in the browser history.

import { centsToInput, parseEuro } from "@pocket-apps/core/euro";
import { newId } from "@pocket-apps/core/new-id";
import { parseNumber } from "@pocket-apps/core/numbers";
import { z } from "zod";
import { cleanNumber, isDepot, isIban, looksLikeIban } from "./accounts.ts";
import { ACCOUNT_KINDS, type Account, type Statement } from "./schema.ts";
import { differenceOf } from "./statements.ts";

export const bookingDraftSchema = z.object({
  /** The ID of the booking. */
  key: z.string(),
  date: z.string(),
  amount: z.string(),
  party: z.string(),
  purpose: z.string(),
  type: z.string(),
  note: z.string(),
  page: z.number().nullable(),
});

export const holdingDraftSchema = z.object({
  /** The ID of the holding. */
  key: z.string(),
  name: z.string(),
  isin: z.string(),
  wkn: z.string(),
  shares: z.string(),
  price: z.string(),
  value: z.string(),
  page: z.number().nullable(),
});

export const statementDraftSchema = z.object({
  /** The ID of the statement, also of a new one. */
  id: z.string(),
  /** A known account, or "" for a new one with the fields below. */
  accountId: z.string(),
  bank: z.string(),
  kind: z.enum(ACCOUNT_KINDS),
  name: z.string(),
  number: z.string(),
  label: z.string(),
  from: z.string(),
  to: z.string(),
  opening: z.string(),
  closing: z.string(),
  bookings: z.array(bookingDraftSchema),
  holdings: z.array(holdingDraftSchema),
  note: z.string(),
});

export const draftSchema = z.object({
  /** The name of the picked file. The file itself is gone after a reload. */
  fileName: z.string().nullable(),
  statements: z.array(statementDraftSchema).min(1),
  /** The account whose page opened the form: "Abbrechen" goes back to it. `null`: the main page. */
  returnTo: z.string().nullable(),
});

export type BookingDraft = z.infer<typeof bookingDraftSchema>;
export type HoldingDraft = z.infer<typeof holdingDraftSchema>;
export type StatementDraft = z.infer<typeof statementDraftSchema>;
export type Draft = z.infer<typeof draftSchema>;

export function emptyStatement(): StatementDraft {
  return {
    id: newId(),
    accountId: "",
    bank: "",
    kind: "giro",
    name: "",
    number: "",
    label: "",
    from: "",
    to: "",
    opening: "",
    closing: "",
    bookings: [],
    holdings: [],
    note: "",
  };
}

/** An empty form. `account`: the account whose page opens it. */
export function emptyDraft(account: Account | null = null): Draft {
  const { id: accountId = "", ...facts } = account ?? {};
  return {
    fileName: null,
    statements: [{ ...emptyStatement(), accountId, ...facts }],
    returnTo: account?.id ?? null,
  };
}

export function emptyBooking(): BookingDraft {
  return {
    key: newId(),
    date: "",
    amount: "",
    party: "",
    purpose: "",
    type: "",
    note: "",
    page: null,
  };
}

export function emptyHolding(): HoldingDraft {
  return {
    key: newId(),
    name: "",
    isin: "",
    wkn: "",
    shares: "",
    price: "",
    value: "",
    page: null,
  };
}

/** A number for its input: 2.4691 → "2,4691". */
export function numberToInput(value: number): string {
  return value.toLocaleString("de-DE", { useGrouping: false, maximumFractionDigits: 8 });
}

export function draftOfStatement(statement: Statement, account: Account): Draft {
  const { id, accountId, label, from, to, note, openingCents, closingCents } = statement;
  const { bank, kind, name, number } = account;
  return {
    fileName: statement.file?.originalName ?? null,
    returnTo: accountId,
    statements: [
      {
        ...{ id, accountId, bank, kind, name, number, label, to, note },
        from: from ?? "",
        opening: openingCents === null ? "" : centsToInput(openingCents),
        closing: centsToInput(closingCents),
        bookings: statement.bookings.map(({ id: key, amountCents, ...booking }) => ({
          ...booking,
          key,
          amount: centsToInput(amountCents),
        })),
        holdings: statement.holdings.map(({ id: key, shares, price, valueCents, ...holding }) => ({
          ...holding,
          key,
          shares: numberToInput(shares),
          price: price === null ? "" : numberToInput(price),
          value: centsToInput(valueCents),
        })),
      },
    ],
  };
}

export type DraftProblem = {
  kind: "error";
  message: string;
  /** The statement with the problem. */
  statementId: string;
  /** The key of the booking or the security with the problem, or `null`. */
  rowKey: string | null;
  /** The input with the problem, see `fieldId()`. */
  field: string;
};

/** The HTML ID of an input. `owner`: the ID of the statement, or the key of its row. */
export function fieldId(owner: string, field: string): string {
  return `${owner}-${field}`;
}

/** What the form says about one statement: its account (without an ID) and its values. */
export type CheckedStatement = {
  account: Omit<Account, "id">;
  statement: Omit<Statement, "accountId" | "file">;
};

const ISO_DAY = z.iso.date();
const isDay = (text: string) => ISO_DAY.safeParse(text).success;

type Checked<T> = { kind: "ok"; value: T } | { kind: "error"; field: string; message: string };

const wrong = (field: string, message: string) => ({ kind: "error", field, message }) as const;

function checkBooking(draft: BookingDraft): Checked<Statement["bookings"][number]> {
  const amountCents = parseEuro(draft.amount);
  if (!isDay(draft.date)) return wrong("date", "Gib den Tag der Buchung ein.");
  if (amountCents === null) return wrong("amount", "Gib den Betrag der Buchung ein.");
  return {
    kind: "ok",
    value: {
      id: draft.key,
      date: draft.date,
      amountCents,
      party: draft.party.trim(),
      purpose: draft.purpose.trim(),
      type: draft.type.trim(),
      note: draft.note.trim(),
      page: draft.page,
    },
  };
}

function checkHolding(draft: HoldingDraft): Checked<Statement["holdings"][number]> {
  const shares = parseNumber(draft.shares);
  const price = draft.price.trim() === "" ? null : parseNumber(draft.price);
  const valueCents = parseEuro(draft.value);
  if (draft.name.trim() === "") return wrong("name", "Gib den Namen des Wertpapiers ein.");
  if (shares === null || shares <= 0) return wrong("shares", "Gib die Zahl der Anteile ein.");
  if (price !== null && price < 0) return wrong("price", "Der Kurs ist keine Zahl.");
  if (valueCents === null) return wrong("value", "Gib den Wert des Wertpapiers ein.");
  return {
    kind: "ok",
    value: {
      id: draft.key,
      name: draft.name.trim(),
      isin: cleanNumber(draft.isin),
      wkn: cleanNumber(draft.wkn),
      shares,
      price,
      valueCents,
      page: draft.page,
    },
  };
}

/** Checks one statement. `account` is its known account, or `null` for a new one. */
export function checkStatement(
  draft: StatementDraft,
  account: Account | null,
): ({ kind: "ok" } & CheckedStatement) | DraftProblem {
  const problem = (field: string, message: string, rowKey: string | null = null): DraftProblem => ({
    kind: "error",
    statementId: draft.id,
    ...{ field, message, rowKey },
  });
  const facts = account ?? {
    bank: draft.bank.trim(),
    kind: draft.kind,
    name: draft.name.trim(),
    number: cleanNumber(draft.number),
  };
  if (facts.bank === "") return problem("bank", "Gib die Bank ein.");
  if (facts.name === "") return problem("name", "Gib dem Konto einen Namen.");
  if (looksLikeIban(facts.number) && !isIban(facts.number)) {
    return problem("number", "Die IBAN stimmt nicht. Vergleiche sie mit dem Auszug.");
  }
  if (!isDay(draft.to)) return problem("to", "Gib das Ende des Zeitraums ein.");
  if (draft.from !== "" && draft.from > draft.to) {
    return problem("from", "Der Anfang des Zeitraums liegt nach dem Ende.");
  }
  const depot = isDepot(facts.kind);
  const openingCents = depot || draft.opening.trim() === "" ? null : parseEuro(draft.opening);
  if (!depot && draft.opening.trim() !== "" && openingCents === null) {
    return problem("opening", "Der Anfangsstand ist kein Betrag.");
  }
  const closingCents = parseEuro(draft.closing);
  if (closingCents === null) {
    return problem("closing", depot ? "Gib den Wert des Depots ein." : "Gib den Endstand ein.");
  }

  const bookings: Statement["bookings"] = [];
  const holdings: Statement["holdings"] = [];
  for (const row of depot ? [] : draft.bookings) {
    const check = checkBooking(row);
    if (check.kind === "error") return problem(check.field, check.message, row.key);
    bookings.push(check.value);
  }
  for (const row of depot ? draft.holdings : []) {
    const check = checkHolding(row);
    if (check.kind === "error") return problem(check.field, check.message, row.key);
    holdings.push(check.value);
  }
  const { bank, kind, name, number } = facts;
  return {
    kind: "ok",
    account: { bank, kind, name, number },
    statement: {
      id: draft.id,
      label: draft.label.trim(),
      from: draft.from === "" ? null : draft.from,
      to: draft.to,
      note: draft.note.trim(),
      ...{ openingCents, closingCents, bookings, holdings },
    },
  };
}

/**
 * The missing cents of a form, see `differenceOf()`. `null`: a number is missing, so the app cannot
 * say it. It does not need the rest of the form.
 */
export function draftDifference(draft: StatementDraft): number | null {
  const closingCents = parseEuro(draft.closing);
  const amounts = draft.bookings.map(({ amount }) => parseEuro(amount));
  const values = draft.holdings.map(({ value }) => parseEuro(value));
  const used = isDepot(draft.kind) ? values : amounts;
  if (closingCents === null || used.includes(null)) return null;
  return differenceOf(draft.kind, {
    openingCents: parseEuro(draft.opening),
    closingCents,
    bookings: amounts.map((cents) => ({ amountCents: cents ?? 0 })),
    holdings: values.map((cents) => ({ valueCents: cents ?? 0 })),
  });
}
