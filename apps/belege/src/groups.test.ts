import { describe, expect, it } from "vitest";
import {
  addCategory,
  addGroup,
  FIRST_CATEGORY,
  linesInCategory,
  receiptsInGroup,
  removeCategory,
  removeGroup,
  renameCategory,
  renameGroup,
  setAllowance,
  whyKeepCategory,
  whyKeepGroup,
} from "./groups.ts";
import { BOOK, CAR, MONITOR, testData, WORK } from "./test-data.ts";

describe("groups", () => {
  it("adds a group with one category, and renames it", () => {
    const data = addGroup(testData(), { groupId: "g3", categoryId: "k1" }, " Haus ");
    expect(data.groups[2]).toEqual({
      id: "g3",
      name: "Haus",
      categories: [{ id: "k1", name: FIRST_CATEGORY }],
      allowances: [],
    });
    expect(renameGroup(data, "g3", " Wohnung ").groups[2]?.name).toBe("Wohnung");
    expect(renameGroup(data, "g3", "Wohnung").groups[0]).toBe(data.groups[0]);
  });

  it("keeps the last group and a group with receipts", () => {
    const data = testData();
    expect(receiptsInGroup(data, "g1")).toBe(3);
    expect(whyKeepGroup(data, "g1")).toBe("Die Gruppe hat 3 Belege.");
    expect(whyKeepGroup({ ...data, receipts: [BOOK] }, "g1")).toBe("Die Gruppe hat einen Beleg.");
    expect(whyKeepGroup(data, "g2")).toBeNull();
    expect(whyKeepGroup({ groups: [CAR], receipts: [] }, "g2")).toBe("Die letzte Gruppe bleibt.");
    expect(removeGroup(data, "g2").groups).toEqual([WORK]);
  });

  it("adds, renames and removes categories", () => {
    let data = addCategory(testData(), "g2", { id: "a2", name: " Werkstatt " });
    expect(data.groups[1]?.categories).toEqual([
      { id: "a1", name: "Tanken" },
      { id: "a2", name: "Werkstatt" },
    ]);
    data = renameCategory(data, "g2", "a2", " Reparatur ");
    expect(data.groups[1]?.categories[1]?.name).toBe("Reparatur");
    expect(removeCategory(data, "g2", "a2").groups[1]?.categories).toEqual([
      { id: "a1", name: "Tanken" },
    ]);
  });

  it("keeps the last category and a category with lines", () => {
    const data = testData();
    expect(linesInCategory(data, "c2")).toBe(2);
    expect(whyKeepCategory(data, WORK, "c2")).toBe("Die Kategorie hat 2 Positionen.");
    expect(whyKeepCategory({ ...data, receipts: [BOOK] }, WORK, "c2")).toBe(
      "Die Kategorie hat eine Position.",
    );
    expect(whyKeepCategory(data, WORK, "c3")).toBeNull();
    expect(whyKeepCategory(data, CAR, "a1")).toBe("Die letzte Kategorie einer Gruppe bleibt.");
    expect(linesInCategory({ ...data, receipts: [MONITOR] }, "c2")).toBe(0);
  });

  it("sets, replaces and removes a lump sum, sorted by year", () => {
    let data = setAllowance(testData(), "g1", 2020, 100_000);
    expect(data.groups[0]?.allowances).toEqual([
      { year: 2020, amountCents: 100_000 },
      { year: 2023, amountCents: 123_000 },
    ]);
    data = setAllowance(data, "g1", 2023, 130_000);
    expect(data.groups[0]?.allowances[1]).toEqual({ year: 2023, amountCents: 130_000 });
    data = setAllowance(data, "g1", 2020, null);
    expect(data.groups[0]?.allowances).toEqual([{ year: 2023, amountCents: 130_000 }]);
  });
});
