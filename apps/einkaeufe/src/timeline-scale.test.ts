import { describe, expect, it } from "vitest";
import { EDEKA, EDEKA_OCTOBER } from "./test-data.ts";
import { daysInMonth, placeOf, scaleTop, unitsOf } from "./timeline-scale.ts";

const YEAR = { year: 2022, month: null, store: null };

describe("the scale of the timeline", () => {
  it("has 12 months, or the days of a month", () => {
    expect(unitsOf(YEAR)).toBe(12);
    expect(unitsOf({ ...YEAR, month: 12 })).toBe(31);
    expect(daysInMonth(2024, 2)).toBe(29);
  });

  it("places a purchase by its day and its time", () => {
    expect(placeOf({ ...EDEKA, time: "12:00" }, { ...YEAR, month: 12 })).toBe(8.5);
    expect(placeOf(EDEKA_OCTOBER, { ...YEAR, month: 10 })).toBe(20.5);
    expect(placeOf(EDEKA_OCTOBER, YEAR)).toBeCloseTo(9 + 20.5 / 31);
  });

  it("ends at a round amount", () => {
    expect(scaleTop([])).toBe(1000);
    expect(scaleTop([EDEKA])).toBe(1000);
    const item = { ...EDEKA.items[0]!, amountCents: 700_000 };
    expect(scaleTop([{ ...EDEKA, items: [item] }])).toBe(700_000);
  });
});
