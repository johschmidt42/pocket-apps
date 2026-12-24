// Turns the checked form into the accounts and the statements of the data file.

import { newId } from "@pocket-apps/core/new-id";
import { findAccount } from "./accounts.ts";
import { checkStatement, type Draft, type DraftProblem } from "./draft.ts";
import type { Account, Statement, StatementData } from "./schema.ts";

export type NewItems = {
  /** Only the accounts that the data does not have yet. */
  accounts: Account[];
  /** Without the file: the app writes it first. */
  statements: Omit<Statement, "file">[];
};

/** Checks all statements of the form. Two statements of one new account share this account. */
export function itemsOf(
  data: StatementData,
  draft: Draft,
): ({ kind: "ok" } & NewItems) | DraftProblem {
  const accounts: Account[] = [];
  const statements: NewItems["statements"] = [];
  for (const item of draft.statements) {
    const chosen = data.accounts.find(({ id }) => id === item.accountId) ?? null;
    const check = checkStatement(item, chosen);
    if (check.kind === "error") return check;
    // The user chose "Neues Konto": only the same number is a known account.
    const known =
      check.account.number === "" ? [] : data.accounts.filter(({ number }) => number !== "");
    let account = chosen ?? findAccount([...known, ...accounts], check.account);
    if (!account) {
      account = { id: newId(), ...check.account };
      accounts.push(account);
    }
    statements.push({ ...check.statement, accountId: account.id });
  }
  return { kind: "ok", accounts, statements };
}
