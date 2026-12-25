import { describe, expect, it } from "vitest";
import type { StatementAnswer } from "./answer-shape.ts";
import { addEntry, answerSchema, emptyFile, isKnown, type Source } from "./automation.ts";
import { schema } from "./data-shape.ts";
import { fileText, SAVINGS, testData, WORLD } from "./test-data.ts";

const NOW = new Date("2026-12-24T12:00:00.000Z");

const SOURCE: Source = {
  id: "abc123",
  originalName: "Auszug_DE02120300000000202051.pdf",
  extension: ".pdf",
  type: "application/pdf",
};

const BOOKING: StatementAnswer["bookings"][number] = {
  date: "2024-02-15",
  amount: -800.1,
  party: "Hausverwaltung Muster ",
  purpose: "Miete Februar",
  type: null,
  page: 1,
};

/** February of the savings account in the test data, as the AI writes it. */
const FEBRUARY: StatementAnswer = {
  bank: "DKB",
  kind: "savings",
  name: "Mein Geld",
  number: "DE02 1203 0000 0000 2020 51",
  label: "2/2024",
  from: "2024-01-31",
  to: "2024-02-29",
  opening: 2700,
  closing: 1899.9,
  bookings: [BOOKING, { ...BOOKING, amount: 0, page: 0 }],
  holdings: [],
};

const DEPOT: StatementAnswer = {
  bank: "ING",
  kind: "depot",
  name: "Depot",
  number: "7001234567",
  label: null,
  from: null,
  to: "2024-03-31",
  opening: null,
  closing: 1005,
  bookings: [],
  holdings: [{ ...WORLD, isin: null, wkn: null, value: 1005, page: 0 }].map(
    ({ name, isin, wkn, shares, price, value, page }) => ({
      ...{ name, isin, wkn, shares, price, value, page },
    }),
  ),
};

const CARD: StatementAnswer = {
  ...FEBRUARY,
  kind: "card",
  name: " ",
  number: "4998 98XX XXXX 1234",
  opening: 0,
  closing: -800.1,
  bookings: [{ ...BOOKING, page: null }],
};

const TEXT = fileText(testData());
const add = (text: string, ...statements: StatementAnswer[]) =>
  addEntry(text, { statements }, SOURCE, NOW);
const dataIn = (text: string) =>
  schema.validate.parse((JSON.parse(text) as { data: unknown }).data);

function added(text: string, ...statements: StatementAnswer[]) {
  const result = add(text, ...statements);
  if (result.status !== "added") throw new Error(JSON.stringify(result));
  return result;
}

describe("the automation", () => {
  it("adds a statement to the known account, without a row of 0 € and the name of the source", () => {
    const result = added(TEXT, FEBRUARY);
    expect(result).toMatchObject({
      fileName: "2024-02-29-dkb-tagesgeld-2051.pdf",
      title: "DKB Tagesgeld …2051, 29.02.2024, 1 Buchung",
      notes: [],
    });
    const data = dataIn(result.text);
    expect(data.accounts).toEqual(testData().accounts);
    expect(data.statements.slice(0, 3)).toEqual(testData().statements);
    expect(data.statements[3]).toMatchObject({
      ...{ id: "abc123", accountId: SAVINGS.id, openingCents: 270_000, closingCents: 189_990 },
      bookings: [{ amountCents: -80_010, party: "Hausverwaltung Muster", type: "", page: 1 }],
    });
    expect(result.text).not.toContain("Auszug_DE");
    expect([isKnown(TEXT, "abc123"), isKnown(result.text, "abc123")]).toEqual([false, true]);
    expect(add(result.text, FEBRUARY)).toEqual({ status: "known" });
  });

  it("adds all statements of one file, and makes a new account", () => {
    const result = added(TEXT, DEPOT, CARD, { ...CARD, to: "2024-03-22", from: "2024-02-29" });
    expect(result).toMatchObject({
      fileName: "2024-03-31-ing-depot-4567.pdf",
      title:
        "ING Depot …4567, 31.03.2024, 1 Wertpapier; DKB Kreditkarte …1234, 29.02.2024, 1 Buchung; DKB Kreditkarte …1234, 22.03.2024, 1 Buchung",
      notes: ["Neues Konto: DKB Kreditkarte …1234"],
    });
    const data = dataIn(result.text);
    expect(data.accounts).toHaveLength(3);
    expect(data.statements.slice(3).map(({ id, file }) => [id, file?.name])).toEqual([
      ["abc123", result.fileName],
      ["abc123-2", result.fileName],
      ["abc123-3", result.fileName],
    ]);
    expect(data.statements[3]).toMatchObject({
      ...{ from: null, openingCents: null },
      holdings: [{ isin: "", valueCents: 100_500, page: null }],
    });
  });

  it("starts with an empty file, and takes the next free file name", () => {
    const source = { ...SOURCE, takenNames: ["2024-02-29-dkb-mein-geld-2051.pdf"] };
    const result = addEntry(emptyFile(), { statements: [FEBRUARY] }, source);
    expect(result).toMatchObject({ fileName: "2024-02-29-dkb-mein-geld-2051-2.pdf" });
  });

  it("knows a statement that the user added in the app", () => {
    const january = {
      ...FEBRUARY,
      from: "2024-01-01",
      to: "2024-01-31",
      opening: 3500.1,
      closing: 2700,
    };
    january.bookings = [{ ...BOOKING, date: "2024-01-15" }];
    expect(add(TEXT, january)).toEqual({ status: "known" });
    // The other statement of the file is new.
    const data = dataIn(added(TEXT, january, DEPOT).text);
    expect(data.statements.slice(3).map(({ id }) => id)).toEqual(["abc123-2"]);
  });

  it("does not take the same days twice", () => {
    // Only the user can solve this: the AI must not change the days.
    expect(add(TEXT, { ...FEBRUARY, from: "2024-01-20" })).toEqual({
      status: "wrong",
      problems: [
        "The app already has another statement of Tagesgeld …2051 for 2024-01-01 to 2024-01-31 (closing 2700). This one is for 2024-01-20 to 2024-02-29 (closing 1899.9).",
      ],
      final: true,
    });
    // The same last day with another balance is not the same statement.
    const saved = added(TEXT, DEPOT).text;
    const [holding] = DEPOT.holdings;
    const other = { ...DEPOT, closing: 1, holdings: [{ ...holding!, value: 1 }] };
    expect(addEntry(saved, { statements: [other] }, { ...SOURCE, id: "def" }, NOW)).toMatchObject({
      problems: [
        expect.stringContaining(
          "for 2024-03-31 (closing 1005). This one is for 2024-03-31 (closing 1).",
        ),
      ],
      final: true,
    });
  });

  it("does not take a statement twice from one answer", () => {
    for (const second of [FEBRUARY, { ...FEBRUARY, from: "2024-02-10", to: "2024-03-01" }]) {
      const result = add(TEXT, FEBRUARY, second);
      expect(result).toMatchObject({
        status: "wrong",
        problems: [expect.stringContaining("Statement 2: Your answer has another statement")],
      });
      expect(result).not.toHaveProperty("final");
    }
  });

  it("refuses values that the data cannot have", () => {
    const [holding] = DEPOT.holdings;
    const result = add(TEXT, { ...DEPOT, holdings: [{ ...holding!, price: -1 }] });
    expect(result.status === "wrong" && result.problems.join()).toContain("price");
  });

  it.each<[Partial<StatementAnswer>, string]>([
    [{ bank: " " }, "bank is missing"],
    [{ number: null }, "number is missing"],
    [{ number: "DE02120300000000202052" }, "check digits"],
    [{ to: "29.02.2024" }, "to is not a day"],
    [{ to: "2027-02-28" }, "in the future"],
    [{ from: null }, "from is not a day"],
    [{ from: "2024-03-01" }, "is after to"],
    [{ opening: null }, "opening is missing"],
    [{ closing: null }, "closing is missing"],
    [{ closing: 1900 }, "differ by"],
    [{ bookings: [{ ...BOOKING, date: "15.02." }] }, 'date "15.02."'],
    [{ bookings: [{ ...BOOKING, date: "2023-02-15" }] }, "outside of the period"],
    [{ bookings: [{ ...BOOKING, date: "2025-02-15" }] }, "outside of the period"],
  ])("tells the AI what is wrong with %o", (change, text) => {
    const result = add(TEXT, { ...FEBRUARY, ...change });
    expect(result.status === "wrong" && result.problems.join(" ")).toContain(text);
  });

  it("checks the securities of a depot, and says which statement is wrong", () => {
    const [holding] = DEPOT.holdings;
    if (!holding) throw new Error("no holding");
    const wrong = { ...DEPOT, holdings: [{ ...holding, name: "", shares: 0 }] };
    expect(add(TEXT, FEBRUARY, wrong)).toEqual({
      status: "wrong",
      problems: [
        "Statement 2: The shares of a security are 0.",
        "Statement 2: A security has no name.",
      ],
    });
    const result = add(TEXT, { ...DEPOT, closing: 1000 });
    expect(result.status === "wrong" && result.problems.join()).toContain("differ by");
  });

  it("refuses an answer with another shape", () => {
    expect(addEntry(TEXT, { statements: [] }, SOURCE, NOW).status).toBe("wrong");
    expect(addEntry(TEXT, null, SOURCE, NOW).status).toBe("wrong");
    expect(answerSchema).toMatchObject({ required: ["statements"], additionalProperties: false });
  });
});
