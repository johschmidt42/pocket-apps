import { describe, expect, it } from "vitest";
import {
  accountState,
  balancePoints,
  differenceOf,
  duplicateOf,
  flowPoints,
  fileBaseName,
  gapsOf,
  removeStatement,
  saveStatements,
  searchBookings,
  setNote,
  takenNames,
} from "./statements.ts";
import type { Statement } from "./schema.ts";
import { DEPOT, DEPOT_2023, JANUARY, MARCH, SAVINGS, testData } from "./test-data.ts";

const FEBRUARY: Statement = {
  ...JANUARY,
  id: "s4",
  from: "2024-01-31",
  to: "2024-02-29",
  openingCents: 270_000,
  closingCents: 300_000,
};

describe("differenceOf", () => {
  it("compares the balances with the bookings, and a depot with its securities", () => {
    expect(differenceOf("savings", JANUARY)).toBe(0);
    expect(differenceOf("savings", MARCH)).toBe(100);
    expect(differenceOf("savings", { ...JANUARY, openingCents: null })).toBeNull();
    expect(differenceOf("depot", DEPOT_2023)).toBe(0);
    expect(differenceOf("depot", { ...DEPOT_2023, holdings: [] })).toBe(120_500);
  });
});

describe("gapsOf", () => {
  it("finds a missing month, in any order of the statements", () => {
    expect(gapsOf("savings", [MARCH, JANUARY])).toEqual([
      { after: "2024-01-31", before: "2024-03-01" },
    ]);
    expect(gapsOf("savings", [MARCH, JANUARY, FEBRUARY])).toEqual([]);
  });

  it("finds a gap also without a pause, if the balances differ", () => {
    expect(gapsOf("savings", [JANUARY, { ...FEBRUARY, openingCents: 1 }])).toHaveLength(1);
  });

  it("finds a missing quarter of a depot", () => {
    const depot = (to: string) => ({ ...DEPOT_2023, id: to, to });
    const days = ["2023-03-31", "2023-06-30", "2023-09-30", "2024-03-31"];
    expect(gapsOf("depot", days.map(depot))).toEqual([
      { after: "2023-09-30", before: "2024-03-31" },
    ]);
    // Of two pauses, the shorter one is the usual one.
    expect(gapsOf("depot", ["2021-12-31", "2022-12-31", "2024-12-31"].map(depot))).toHaveLength(1);
    // Two statements do not say how often the bank sends one.
    expect(gapsOf("depot", [depot("2023-03-31"), depot("2024-03-31")])).toEqual([]);
  });

  it("knows that a card has no statement for a month without purchases", () => {
    const paid = { ...MARCH, openingCents: 0 };
    expect(gapsOf("card", [JANUARY, paid])).toEqual([]);
    expect(gapsOf("savings", [JANUARY, paid])).toHaveLength(1);
    // The card was not paid: there were purchases in the month between.
    expect(gapsOf("card", [JANUARY, { ...paid, openingCents: -500 }])).toHaveLength(1);
    // No month between: the payment is missing.
    expect(gapsOf("card", [JANUARY, { ...FEBRUARY, openingCents: 0 }])).toHaveLength(1);
  });

  it("ignores two statements with the same end", () => {
    expect(gapsOf("savings", [JANUARY, { ...JANUARY, id: "copy" }])).toEqual([]);
  });
});

describe("the state of an account", () => {
  it("has the newest statement first", () => {
    const state = accountState(testData(), SAVINGS);
    expect(state.statements.map(({ id }) => id)).toEqual(["s2", "s1"]);
    expect(state.latest?.id).toBe("s2");
    expect(accountState({ accounts: [], statements: [] }, SAVINGS).latest).toBeNull();
    const [a, b] = [
      { ...DEPOT_2023, id: "x" },
      { ...DEPOT_2023, id: "y", from: "2023-10-01" },
    ];
    const sorted = accountState({ accounts: [DEPOT], statements: [a, b] }, DEPOT).statements;
    expect(sorted.map(({ id }) => id)).toEqual(["y", "x"]);
  });

  it("gives the balances for the chart", () => {
    expect(balancePoints([FEBRUARY, JANUARY])).toEqual([
      { day: "2024-01-01", cents: 100_000 },
      { day: "2024-01-31", cents: 270_000 },
      { day: "2024-02-29", cents: 300_000 },
    ]);
    expect(balancePoints([DEPOT_2023])).toEqual([{ day: "2023-12-31", cents: 120_500 }]);
  });
});

describe("flowPoints", () => {
  it("gives what came in and went out for each statement, or for each year if there are many", () => {
    expect(flowPoints([MARCH, JANUARY])).toEqual([
      { key: "2024-01-31", inCents: 250_000, outCents: -80_000 },
      { key: "2024-03-31", inCents: 400, outCents: 0 },
    ]);
    const many = Array.from({ length: 37 }, (_, index) => ({
      ...JANUARY,
      to: `${String(2020 + Math.floor(index / 12))}-01-31`,
    }));
    expect(flowPoints(many).map(({ key }) => key)).toEqual(["2020", "2021", "2022", "2023"]);
    expect(flowPoints(many)[3]).toMatchObject({ inCents: 250_000, outCents: -80_000 });
  });
});

describe("searchBookings", () => {
  const found = (query: string) =>
    searchBookings([JANUARY, MARCH], query).map(({ booking }) => booking.date);

  it("finds words, amounts and days, the newest first", () => {
    expect(found("miete MUSTER")).toEqual(["2024-01-15"]);
    expect(found("miete gehalt")).toEqual([]);
    expect(found("-800,00 €")).toEqual(["2024-01-15"]);
    expect(found("2.500,00")).toEqual(["2024-01-30"]);
    expect(found("15.01.2024")).toEqual(["2024-01-15"]);
    expect(found("2024")).toEqual(["2024-03-28", "2024-01-30", "2024-01-15"]);
    expect(found("  ")).toEqual([]);
  });
});

describe("changes", () => {
  it("changes the note of a statement or of a booking, and finds it", () => {
    const own = setNote(testData(), { statementId: "s1", bookingId: null }, "Umzug");
    expect(own.statements.map(({ note }) => note)).toEqual(["Umzug", "", ""]);
    const { statements } = setNote(own, { statementId: "s1", bookingId: "b1" }, "zu viel");
    expect(statements[0]?.bookings.map(({ note }) => note)).toEqual(["zu viel", ""]);
    expect(statements.slice(1)).toEqual(testData().statements.slice(1));
    expect(searchBookings(statements, "miete VIEL")).toHaveLength(1);
  });

  it("finds a duplicate, but not the statement itself", () => {
    const same = { accountId: "a1", to: "2024-01-31" };
    expect(duplicateOf(testData(), same, null)?.id).toBe("s1");
    expect(duplicateOf(testData(), same, "s1")).toBeNull();
  });

  it("changes a statement, adds a new one, and drops an account without statements", () => {
    const moved = { ...DEPOT_2023, accountId: "a3" };
    const added = { ...JANUARY, id: "new" };
    const data = saveStatements(testData(), [{ ...DEPOT, id: "a3" }], [moved, added]);
    expect(data.accounts.map(({ id }) => id)).toEqual(["a1", "a3"]);
    expect(data.statements.map(({ id }) => id)).toEqual(["s1", "s2", "s3", "new"]);
    expect(removeStatement(data, "s3").accounts.map(({ id }) => id)).toEqual(["a1"]);
  });
});

describe("the names of the files", () => {
  it("have the day, the bank, the account and the end of its number", () => {
    expect(fileBaseName(SAVINGS, "2024-01-31")).toBe("2024-01-31-dkb-tagesgeld-2051");
    expect(fileBaseName({ ...DEPOT, number: "" }, "2023-12-31")).toBe("2023-12-31-ing-depot");
  });

  it("are taken by the other statements", () => {
    const name = "2024-01-31-dkb-tagesgeld-2051.pdf";
    expect([...takenNames(testData(), "s1")]).toEqual([name]);
    const data = { ...testData(), statements: [JANUARY] };
    expect([...takenNames(data, null)]).toEqual([name]);
    expect([...takenNames(data, "s1")]).toEqual([]);
  });
});
