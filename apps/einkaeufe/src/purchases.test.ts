import { describe, expect, it } from "vitest";
import {
  amountOf,
  byMonth,
  categorySums,
  changeItem,
  duplicateOf,
  noteCount,
  photosGone,
  photosOf,
  productsOf,
  purchasesIn,
  removePurchase,
  savePurchase,
  startYear,
  storesOf,
  takenNames,
  yearsToChoose,
} from "./purchases.ts";
import { EDEKA, EDEKA_OCTOBER, LIDL, testData } from "./test-data.ts";

const YEAR = { year: 2022, month: null, store: null };

describe("the purchases of a period", () => {
  it("filters by year, month and store, the newest first", () => {
    const morning = { ...EDEKA, id: "p4", time: "08:00" };
    const data = { purchases: [...testData().purchases, morning] };
    const ids = (period: Parameters<typeof purchasesIn>[1]) =>
      purchasesIn(data, period).map((purchase) => purchase.id);
    expect(ids(YEAR)).toEqual(["p1", "p4", "p2"]);
    expect(ids({ ...YEAR, month: 10 })).toEqual(["p2"]);
    expect(ids({ ...YEAR, store: "edeka" })).toEqual(["p1", "p4", "p2"]);
    expect(ids({ ...YEAR, store: "lidl" })).toEqual([]);
  });

  it("lists the stores and the years", () => {
    expect(storesOf(testData())).toEqual([
      { key: "edeka", name: "EDEKA" },
      { key: "lidl", name: "Lidl" },
    ]);
    expect(yearsToChoose(testData(), 2026)).toEqual([2026, 2022, 2021]);
    expect(startYear(testData(), 2026)).toBe(2022);
    expect(startYear({ purchases: [] }, 2026)).toBe(2026);
  });

  it("groups by month", () => {
    const second = { ...EDEKA, id: "p4" };
    expect(byMonth([EDEKA, second, EDEKA_OCTOBER])).toEqual([
      { month: 12, purchases: [EDEKA, second], cents: 1134 },
      { month: 10, purchases: [EDEKA_OCTOBER], cents: 89 },
    ]);
  });
});

describe("sums", () => {
  it("joins the same printed text to one product, with the newest name", () => {
    const [first, bananas] = productsOf([EDEKA, EDEKA_OCTOBER]).filter(
      (product) => product.category === "produce",
    );
    expect(first).toMatchObject({ name: "Kohlrabi", cents: 188 });
    expect(first?.bought.map((entry) => entry.purchase.id)).toEqual(["p1", "p2"]);
    expect(bananas).toMatchObject({ name: "Bananen", cents: 180 });
  });

  it("adds up the categories, the largest first, with the discounts", () => {
    const sums = categorySums([EDEKA, EDEKA_OCTOBER]);
    expect(sums.map((sum) => [sum.category, sum.cents])).toEqual([
      ["produce", 358],
      ["meat", 298],
    ]);
    expect(sums.reduce((all, sum) => all + sum.cents, 0)).toBe(
      amountOf(EDEKA) + amountOf(EDEKA_OCTOBER),
    );
  });
});

describe("changes of the list", () => {
  it("finds a purchase that is already there", () => {
    const again = { ...EDEKA, store: "edeka" };
    expect(duplicateOf(testData(), again, null)).toBe(EDEKA);
    expect(duplicateOf(testData(), { ...again, time: null }, null)).toBe(EDEKA);
    expect(duplicateOf(testData(), { ...again, time: "19:30" }, null)).toBeNull();
    expect(duplicateOf(testData(), { ...EDEKA_OCTOBER, time: "19:30" }, null)).toBe(EDEKA_OCTOBER);
    expect(duplicateOf(testData(), again, "p1")).toBeNull();
    expect(duplicateOf(testData(), { ...again, items: LIDL.items }, null)).toBeNull();
  });

  it("counts the notes and changes one item", () => {
    expect(noteCount(EDEKA)).toBe(1);
    const [october, edeka] = changeItem(testData(), "p1", "i3", { note: "" }).purchases;
    expect(october).toBe(EDEKA_OCTOBER);
    expect(edeka && noteCount(edeka)).toBe(0);
    expect(edeka?.items[0]).toBe(EDEKA.items[0]);
  });

  it("finds the photos, and the photos that a change removes", () => {
    const [saved] = changeItem({ purchases: [EDEKA] }, "p1", "i2", {
      photo: "foto-1.jpg",
    }).purchases;
    expect(photosOf(EDEKA)).toEqual([]);
    expect(saved && photosOf(saved)).toEqual(["foto-1.jpg"]);
    expect(saved && photosGone(saved, EDEKA)).toEqual(["foto-1.jpg"]);
    expect(saved && photosGone(saved, saved)).toEqual([]);
  });

  it("adds, replaces and removes a purchase", () => {
    const data = { purchases: [EDEKA] };
    expect(savePurchase(data, LIDL).purchases).toEqual([EDEKA, LIDL]);
    const changed = { ...EDEKA, store: "Rewe" };
    expect(savePurchase({ purchases: [LIDL, EDEKA] }, changed).purchases).toEqual([LIDL, changed]);
    expect(removePurchase(testData(), "p1").purchases).toEqual([EDEKA_OCTOBER, LIDL]);
    expect([...takenNames(testData(), "p3")]).toEqual(["2022-12-09-edeka.pdf"]);
    expect([...takenNames(testData(), "p1")]).toEqual([]);
  });
});
