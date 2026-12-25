// The accounts: their numbers, and which account a statement belongs to. Without browser code.

import type { Account, AccountKind, StatementData } from "./data-shape.ts";

/** The number without spaces, in capital letters: "de80 1203" → "DE801203". */
export function cleanNumber(text: string): string {
  return text.toUpperCase().replace(/[^A-Z0-9*]/g, "");
}

/** True for a text that looks like an IBAN: two letters, two digits, then more. */
export function looksLikeIban(number: string): boolean {
  return /^[A-Z]{2}\d{2}[A-Z0-9]{11,30}$/.test(number);
}

/** True for an IBAN with the right check digits (ISO 7064). Thus a wrong digit shows. */
export function isIban(number: string): boolean {
  if (!looksLikeIban(number)) return false;
  const moved = number.slice(4) + number.slice(0, 4);
  let rest = 0;
  for (const char of moved) {
    const value = Number.parseInt(char, 36);
    rest = (rest * (value > 9 ? 100 : 10) + value) % 97;
  }
  return rest === 1;
}

/** The end of the number, to tell two accounts apart: "…7925". Empty: no number. */
export function shortNumber(number: string): string {
  return number === "" ? "" : `…${number.slice(-4)}`;
}

/** An IBAN in groups of four, as a bank prints it. Any other number stays as it is. */
export function formatNumber(number: string): string {
  return looksLikeIban(number) ? number.replace(/(.{4})(?=.)/g, "$1 ") : number;
}

/**
 * The number of a German account in its IBAN: the last 10 digits, without the zeros at the start.
 * A bank hides digits of a card with "X" or "*": "4998XXXX1234" and "4998****1234" are the same.
 */
function accountPart(number: string): string {
  const part = looksLikeIban(number) ? number.slice(-10) : number.replace(/[X*]{2,}/g, "*");
  return part.replace(/^0+/, "");
}

/** What tells accounts apart. */
export type AccountFacts = Pick<Account, "bank" | "kind" | "number">;

const sameBank = (a: string, b: string) => a.trim().toLowerCase() === b.trim().toLowerCase();

/**
 * True if both are the same account. An old statement can show only the number of the account, and
 * a new one the IBAN with this number in it. Without a number, the bank and the kind must be equal.
 */
export function isSameAccount(a: AccountFacts, b: AccountFacts): boolean {
  if ((a.kind === "depot") !== (b.kind === "depot")) return false;
  if (a.number !== "" && b.number !== "") {
    if (a.number === b.number) return true;
    if (looksLikeIban(a.number) && looksLikeIban(b.number)) return false;
    return sameBank(a.bank, b.bank) && accountPart(a.number) === accountPart(b.number);
  }
  return sameBank(a.bank, b.bank) && a.kind === b.kind;
}

/** The account of a statement, or `null`: a new one, or not sure. */
export function findAccount(accounts: readonly Account[], facts: AccountFacts): Account | null {
  const same = accounts.filter((account) => isSameAccount(account, facts));
  const exact = same.find(({ number }) => number !== "" && facts.number !== "");
  // Without a number, two accounts of one bank look the same: then the user must choose.
  return exact ?? (same.length === 1 ? (same[0] ?? null) : null);
}

export const isDepot = (kind: AccountKind): boolean => kind === "depot";

export function renameAccount(data: StatementData, id: string, name: string): StatementData {
  return {
    ...data,
    accounts: data.accounts.map((account) => (account.id === id ? { ...account, name } : account)),
  };
}
