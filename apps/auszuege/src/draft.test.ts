import { describe, expect, it } from "vitest";
import {
  checkStatement,
  draftDifference,
  draftOfStatement,
  emptyBooking,
  emptyDraft,
  emptyHolding,
  emptyStatement,
  type StatementDraft,
} from "./draft.ts";
import type { Statement } from "./schema.ts";
import { itemsOf } from "./save-draft.ts";
import { DEPOT, DEPOT_2023, JANUARY, MARCH, SAVINGS, testData } from "./test-data.ts";

const FORM = draftOfStatement(JANUARY, SAVINGS).statements[0]!;
const DEPOT_FORM = draftOfStatement(DEPOT_2023, DEPOT).statements[0]!;

/** The values that the form has: all but the account and the file. */
function factsOf(statement: Statement): Partial<Statement> {
  const facts: Partial<Statement> = { ...statement };
  delete facts.accountId;
  delete facts.file;
  return facts;
}

describe("checkStatement", () => {
  it.each([
    [JANUARY, SAVINGS],
    [MARCH, SAVINGS],
    [DEPOT_2023, DEPOT],
  ])("gives back the saved statement", (statement, account) => {
    const form = draftOfStatement(statement, account).statements[0]!;
    expect(checkStatement(form, account)).toMatchObject({
      kind: "ok",
      statement: factsOf(statement),
    });
  });

  it("takes an account without a start and an opening balance", () => {
    const check = checkStatement({ ...FORM, from: "", opening: " " }, SAVINGS);
    expect(check).toMatchObject({ statement: { from: null, openingCents: null } });
    const form = draftOfStatement({ ...JANUARY, openingCents: null }, SAVINGS).statements[0]!;
    expect(form.opening).toBe("");
  });

  it.each<[Partial<StatementDraft>, string]>([
    [{ bank: " " }, "bank"],
    [{ name: "" }, "name"],
    [{ number: "DE03120300000000202051" }, "number"],
    [{ to: "" }, "to"],
    [{ from: "2025-01-01" }, "from"],
    [{ opening: "viel" }, "opening"],
    [{ closing: "" }, "closing"],
  ])("finds the problem in %o", (change, field) => {
    const check = checkStatement({ ...FORM, ...change }, null);
    expect(check).toMatchObject({ kind: "error", field, rowKey: null, statementId: "s1" });
  });

  it("asks for the value of a depot", () => {
    const check = checkStatement({ ...DEPOT_FORM, closing: "" }, DEPOT);
    expect(check).toMatchObject({ message: "Gib den Wert des Depots ein." });
  });

  it.each([
    [{ date: "" }, "date"],
    [{ date: "2024-01-15", amount: "x" }, "amount"],
  ])("finds the booking with the problem: %o", (change, field) => {
    const row = { ...emptyBooking(), ...change };
    const check = checkStatement({ ...FORM, bookings: [...FORM.bookings, row] }, SAVINGS);
    expect(check).toMatchObject({ kind: "error", field, rowKey: row.key });
  });

  it.each([
    [{}, "name"],
    [{ name: "ETF", shares: "0" }, "shares"],
    [{ name: "ETF", shares: "1", price: "-1" }, "price"],
    [{ name: "ETF", shares: "1", price: "1" }, "value"],
  ])("finds the security with the problem: %o", (change, field) => {
    const row = { ...emptyHolding(), ...change };
    const check = checkStatement({ ...DEPOT_FORM, holdings: [row] }, DEPOT);
    expect(check).toMatchObject({ kind: "error", field, rowKey: row.key });
  });
});

describe("draftDifference", () => {
  it("is null while a number is missing", () => {
    expect(draftDifference(emptyStatement())).toBeNull();
    expect(draftDifference(FORM)).toBe(0);
    expect(draftDifference({ ...FORM, bookings: [emptyBooking()] })).toBeNull();
    expect(draftDifference({ ...FORM, closing: "2.700,50" })).toBe(50);
    expect(draftDifference(DEPOT_FORM)).toBe(0);
    expect(draftDifference({ ...DEPOT_FORM, holdings: [emptyHolding()] })).toBeNull();
  });
});

describe("itemsOf", () => {
  const fresh = (change: Partial<StatementDraft>) => ({ ...FORM, accountId: "", ...change });

  it("gives two statements of one new account the same account", () => {
    const facts = { bank: "Volkswagen Bank", number: "" };
    const statements = [fresh({ id: "n1", ...facts }), fresh({ id: "n2", ...facts })];
    const items = itemsOf(testData(), { fileName: null, returnTo: null, statements });
    if (items.kind !== "ok") throw new Error(items.message);
    expect(items.accounts).toHaveLength(1);
    expect(items.statements.map(({ accountId }) => accountId)).toEqual([
      items.accounts[0]!.id,
      items.accounts[0]!.id,
    ]);
  });

  it("finds a known account by its number", () => {
    const items = itemsOf(testData(), {
      fileName: null,
      returnTo: null,
      statements: [fresh({ number: "202051" })],
    });
    expect(items).toMatchObject({ kind: "ok", accounts: [], statements: [{ accountId: "a1" }] });
  });

  it("makes a second account without a number if the user wants a new one", () => {
    const statements = [fresh({ number: "", name: "Urlaub" })];
    const items = itemsOf(testData(), { fileName: null, returnTo: null, statements });
    expect(items).toMatchObject({ accounts: [{ name: "Urlaub" }] });
  });

  it("gives the first problem", () => {
    expect(itemsOf(testData(), emptyDraft())).toMatchObject({ kind: "error", field: "bank" });
  });
});
