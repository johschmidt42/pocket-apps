import { describe, expect, it } from "vitest";
import { emptyBooking, emptyDraft } from "./draft.ts";
import { draftFromAnswer, type AiAnswer } from "./statement-ai.ts";
import { testData } from "./test-data.ts";

type Item = AiAnswer["statements"][number];

const ITEM: Item = {
  bank: "DKB",
  kind: "giro",
  name: "Konto",
  number: "DE02 1203 0000 0000 2020 51",
  label: null,
  from: "2024-02-01",
  to: "2024-02-29",
  opening: 2700,
  closing: 2699.9,
  bookings: [
    { date: "2024-02-02", amount: -0.1, party: null, purpose: " Porto ", type: null, page: 1 },
    { date: "2.2.", amount: 0, party: null, purpose: null, type: null, page: 0 },
  ],
  holdings: [],
};

const answer = (...statements: Item[]): AiAnswer => ({
  status: "statement",
  message: null,
  statements,
});

describe("draftFromAnswer", () => {
  it("finds the known account and fills the form", () => {
    const { statements } = draftFromAnswer(emptyDraft(), answer(ITEM), testData(), null)!;
    expect(statements).toHaveLength(1);
    expect(statements[0]).toMatchObject({
      ...{ accountId: "a1", kind: "savings", name: "Tagesgeld" },
      ...{ opening: "2700", closing: "2699,90", label: "" },
      bookings: [
        { date: "2024-02-02", amount: "-0,10", purpose: "Porto", party: "", page: 1 },
        // A wrong day stays empty: the user sees it.
        { date: "", amount: "0", page: null },
      ],
    });
  });

  it("makes a new account for a depot", () => {
    const holding = {
      name: " ETF ",
      isin: null,
      wkn: null,
      shares: 2.4691,
      price: null,
      value: 9,
      page: 2,
    };
    const depot: Item = {
      ...{ ...ITEM, bank: "1822direkt", kind: "depot", name: " ", number: null },
      ...{ opening: null, bookings: [], holdings: [holding, { ...holding, price: 98.1234 }] },
    };
    const { statements } = draftFromAnswer(emptyDraft(), answer(depot), testData(), null)!;
    expect(statements[0]).toMatchObject({
      ...{ accountId: "", name: "Depot", number: "", opening: "" },
      holdings: [
        { name: "ETF", shares: "2,4691", price: "", value: "9", page: 2 },
        { price: "98,1234" },
      ],
    });
  });

  it("takes only the statement of the account that the user edits", () => {
    const other = { ...ITEM, bank: "ING", number: "123" };
    const saved = { id: "s1", accountId: "a1" };
    const read = (...items: Item[]) =>
      draftFromAnswer(emptyDraft(), answer(...items), testData(), saved)?.statements;
    expect(read(other, ITEM)).toMatchObject([{ id: "s1", accountId: "a1" }]);
    expect(read(other, other)).toBeUndefined();
    expect(read(other)).toMatchObject([{ id: "s1", bank: "ING" }]);
  });

  it("keeps the notes of the user when the AI reads a saved statement again", () => {
    const [form] = emptyDraft().statements;
    const row = { ...emptyBooking(), date: "2024-02-02", amount: "-0,10", party: "Post" };
    const read = (note: string, ...notes: string[]) => {
      const bookings = notes.map((text) => ({ ...row, note: text }));
      const draft = { ...emptyDraft(), statements: [{ ...form!, note, bookings }] };
      return draftFromAnswer(draft, answer(ITEM), testData(), { id: "s1", accountId: "a1" })!
        .statements[0]!;
    };
    expect(read("Alt", "", "Brief")).toMatchObject({
      note: "Alt",
      bookings: [{ note: "Brief" }, {}],
    });
    // The second booking is gone: its note goes to the statement.
    expect(read("", "Brief", "Paket").note).toBe("Post, 02.02.2024, -0,10 €: Paket");
  });

  it("gives a note to the booking with the same party, also before the first save", () => {
    const [form] = emptyDraft().statements;
    const [row] = ITEM.bookings;
    const old = { ...emptyBooking(), date: "2024-02-02", amount: "-0,10", note: "Käse" };
    const read = (party: string) => {
      const draft = { ...emptyDraft(), statements: [{ ...form!, bookings: [{ ...old, party }] }] };
      const bookings = ["Rewe", "Edeka"].map((name) => ({ ...row!, party: name }));
      return draftFromAnswer(draft, answer({ ...ITEM, bookings }), testData(), null)!
        .statements[0]!;
    };
    expect(read("Edeka").bookings.map(({ note }) => note)).toEqual(["", "Käse"]);
    // Not clear which one it is.
    expect(read("Markt").bookings.map(({ note }) => note)).toEqual(["", ""]);
    expect(read("Markt").note).toBe("Markt, 02.02.2024, -0,10 €: Käse");
  });

  it("keeps the form if the answer has no statement", () => {
    const draft = emptyDraft();
    expect(draftFromAnswer(draft, answer(), testData(), null)).toBe(draft);
  });
});
