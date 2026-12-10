import { describe, expect, it } from "vitest";
import {
  allowanceFor,
  categoryColor,
  receiptSum,
  removeReceipt,
  saveReceipt,
  yearOf,
  yearsToChoose,
  yearSummary,
} from "./receipts.ts";
import { BOOK, CAR, MONITOR, OLD_BOOK, testData, WORK } from "./test-data.ts";

describe("receipts", () => {
  it("gives each category a chart color, and gray to Sonstiges and after the eighth", () => {
    expect(categoryColor({ id: "a", name: "Arbeitsmittel" }, 0)).toBe("bg-chart-1");
    expect(categoryColor({ id: "a", name: "Bücher" }, 7)).toBe("bg-chart-8");
    expect(categoryColor({ id: "a", name: "Bücher" }, 8)).toBe("bg-chart-other");
    expect(categoryColor({ id: "a", name: " sonstiges " }, 1)).toBe("bg-chart-other");
  });

  it("knows the year and the sum of a receipt", () => {
    expect(yearOf(BOOK)).toBe(2026);
    expect(receiptSum(MONITOR)).toBe(41_980);
  });

  it("takes the lump sum of the year or of the newest year before", () => {
    const group = {
      ...WORK,
      allowances: [
        { year: 2020, amountCents: 100_000 },
        { year: 2023, amountCents: 123_000 },
      ],
    };
    expect(allowanceFor(group, 2019)).toBeNull();
    expect(allowanceFor(group, 2021)).toBe(100_000);
    expect(allowanceFor(group, 2026)).toBe(123_000);
    expect(allowanceFor(CAR, 2026)).toBeNull();
  });

  it("sums a group in a year, by category, the newest receipt first", () => {
    const summary = yearSummary(testData(), WORK, 2026);
    expect(summary.receipts.map((receipt) => receipt.id)).toEqual(["r2", "r1"]);
    expect(summary.totalCents).toBe(46_979);
    expect(summary.categories.map((item) => [item.category.name, item.cents, item.color])).toEqual([
      ["Arbeitsmittel", 41_980, "bg-chart-1"],
      ["Fachliteratur", 4999, "bg-chart-2"],
      ["Sonstiges", 0, "bg-chart-other"],
    ]);
    expect(yearSummary(testData(), CAR, 2026).totalCents).toBe(0);
  });

  it("offers the years of the receipts and this year", () => {
    expect(yearsToChoose(testData(), 2027)).toEqual([2027, 2026, 2025]);
  });

  it("adds, replaces and removes receipts", () => {
    const data = { groups: [WORK], receipts: [BOOK] };
    const added = saveReceipt(data, MONITOR);
    expect(added.receipts).toEqual([BOOK, MONITOR]);
    const changed = saveReceipt(added, { ...BOOK, title: "Neu" });
    expect(changed.receipts.map((receipt) => receipt.title)).toEqual(["Neu", MONITOR.title]);
    expect(removeReceipt(changed, BOOK.id).receipts).toEqual([MONITOR]);
    expect(removeReceipt(changed, OLD_BOOK.id).receipts).toHaveLength(2);
  });
});
