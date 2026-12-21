import { describe, expect, it } from "vitest";
import {
  categoryColor,
  linePhoto,
  photosGone,
  photosOf,
  receiptSum,
  removeReceipt,
  saveReceipt,
  setLinePhoto,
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

  it("gives a line a photo, finds the photos, and the photos that a change removes", () => {
    const data = testData();
    const withPhotos = setLinePhoto(
      setLinePhoto(data, BOOK.id, "i1", "foto-1.jpg"),
      BOOK.id,
      "s1",
      "foto-2.jpg",
    );
    const book = withPhotos.receipts.find((receipt) => receipt.id === BOOK.id);
    expect(book && photosOf(book)).toEqual(["foto-1.jpg", "foto-2.jpg"]);
    // The other receipts do not change.
    expect(withPhotos.receipts.filter((receipt) => receipt.id !== BOOK.id)).toEqual(
      data.receipts.filter((receipt) => receipt.id !== BOOK.id),
    );
    const without = setLinePhoto(withPhotos, BOOK.id, "i1", null);
    const changed = without.receipts.find((receipt) => receipt.id === BOOK.id);
    expect(changed && photosOf(changed)).toEqual(["foto-2.jpg"]);
    expect(book && changed && photosGone(book, changed)).toEqual(["foto-1.jpg"]);
    expect(photosOf(MONITOR)).toEqual([]);
    expect(changed && linePhoto(changed, "s1")).toBe("foto-2.jpg");
    expect(changed && linePhoto(changed, "i1")).toBeNull();
    expect(linePhoto(MONITOR, "nope")).toBeNull();
  });
});
