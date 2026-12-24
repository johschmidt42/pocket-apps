import { describe, expect, it } from "vitest";
import {
  checkDraft,
  draftOfOrder,
  emptyDraft,
  knownSecurity,
  sumState,
  withSecurity,
  type Draft,
} from "./draft.ts";
import { draftFromAnswer, type AiAnswer } from "./order-ai.ts";
import { securitiesOf } from "./orders.ts";
import { APPLE, APPLE_SALE, testData, WORLD } from "./test-data.ts";

const ANSWER: AiAnswer = {
  status: "order",
  message: null,
  kind: "buy",
  name: " MSCI World ETF ",
  isin: "IE00 B4L5 Y983",
  wkn: "a0rpwh",
  date: "2025-01-20",
  time: "10:15",
  shares: 2.4691,
  price: 405.01,
  fees: 0,
  tax: 0,
  total: 1000,
  savingsPlan: true,
  broker: "DKB",
  venue: null,
  orderNumber: "111111/11.00",
  settlementDate: "2025-01-22",
};

const EMPTY = emptyDraft("2026-12-24");

describe("the form of an order", () => {
  it("gives a saved order back without a change", () => {
    for (const order of testData().orders) {
      const { id, file, ...fields } = order;
      const draft = draftOfOrder(order);
      expect(id).not.toBe("");
      expect(draft.fileName).toBe(file?.originalName ?? null);
      expect(checkDraft(draft)).toEqual({ kind: "ok", fields });
    }
  });

  it.each<[Partial<Draft>, string]>([
    [{ name: " " }, "name"],
    [{ isin: "IE00B4L5Y984" }, "isin"],
    [{ wkn: "A0" }, "wkn"],
    [{ date: "" }, "date"],
    [{ shares: "0" }, "shares"],
    [{ shares: "viele" }, "shares"],
    [{ price: "" }, "price"],
    [{ fees: "-1" }, "fees"],
    [{ tax: "x" }, "tax"],
    [{ total: "" }, "total"],
  ])("finds the problem in %o", (change, field) => {
    expect(checkDraft({ ...draftOfOrder(WORLD), ...change })).toMatchObject({
      kind: "error",
      field,
    });
  });

  it("compares the amount with shares, price and costs", () => {
    const state = (order: typeof WORLD, change: Partial<Draft> = {}) =>
      sumState({ ...draftOfOrder(order), ...change });
    expect(state(WORLD)).toEqual({ kind: "fits" });
    expect(state(APPLE)).toEqual({ kind: "fits" });
    expect(state(APPLE_SALE)).toEqual({ kind: "fits" });
    expect(state(APPLE, { fees: "" })).toEqual({ kind: "different", expected: 40_000 });
    expect(state(APPLE, { total: "" })).toEqual({ kind: "missing", expected: 41_000 });
    for (const change of [
      { shares: "" },
      { fees: "x" },
      { total: "x" },
      { shares: "0", fees: "" },
    ]) {
      expect(state(APPLE, change)).toEqual({ kind: "open" });
    }
  });

  it("knows a security by its ISIN", () => {
    const securities = securitiesOf(testData());
    const known = knownSecurity({ ...EMPTY, isin: "us0378331005" }, securities);
    expect(known?.name).toBe("Apple");
    expect(withSecurity(EMPTY, known!)).toMatchObject({ name: "Apple", wkn: "865985" });
    expect(knownSecurity({ ...EMPTY, wkn: "865985" }, securities)?.name).toBe("Apple");
    expect(knownSecurity(EMPTY, securities)).toBeNull();
  });
});

describe("the answer of the AI", () => {
  it("fills the form", () => {
    const draft = draftFromAnswer(EMPTY, ANSWER);
    expect(sumState(draft)).toEqual({ kind: "fits" });
    expect(checkDraft(draft)).toEqual({
      kind: "ok",
      fields: {
        kind: "buy",
        name: "MSCI World ETF",
        isin: "IE00B4L5Y983",
        wkn: "A0RPWH",
        date: "2025-01-20",
        time: "10:15",
        shares: 2.4691,
        price: 405.01,
        feesCents: 0,
        taxCents: 0,
        totalCents: 100_000,
        savingsPlan: true,
        broker: "DKB",
        venue: "",
        orderNumber: "111111/11.00",
        settlementDate: "2025-01-22",
      },
    });
  });

  it("takes a negative amount as positive, and computes a missing price", () => {
    const change = { price: null, shares: 2, total: -110, fees: 10 };
    expect(draftFromAnswer(EMPTY, { ...ANSWER, ...change, total: 110 }).price).toBe("50");
    expect(draftFromAnswer(EMPTY, { ...ANSWER, ...change, total: 110, kind: "sell" }).price).toBe(
      "60",
    );
    expect(draftFromAnswer(EMPTY, { ...ANSWER, ...change }).total).toBe("110");
  });

  it("keeps the fields that the AI left empty, but not the day and the time", () => {
    const nothing = Object.fromEntries(
      Object.keys(ANSWER).map((key) => [key, null]),
    ) as unknown as AiAnswer;
    const draft = draftOfOrder(WORLD);
    expect(draftFromAnswer(draft, nothing)).toEqual({ ...draft, date: "", time: "" });
  });
});
