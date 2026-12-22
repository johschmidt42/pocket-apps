import { describe, expect, it } from "vitest";
import { countText, formatDay, monthName, unitPriceText } from "./format.ts";
import { EDEKA } from "./test-data.ts";

const plain = (text: string | null) => text?.replaceAll("\u00a0", " ");

describe("format", () => {
  it("writes days, months and counts", () => {
    expect(formatDay("2022-12-09")).toBe("Fr., 09.12.2022");
    expect(monthName(12)).toBe("Dezember");
    expect(monthName(13)).toBe("");
    expect(countText(1)).toBe("1 Einkauf");
    expect(countText(2)).toBe("2 Einkäufe");
  });

  it("writes the price of one piece or one kilogram", () => {
    expect(EDEKA.items.map((item) => plain(unitPriceText(item)))).toEqual([
      "2 × 1,49 €",
      undefined,
      "1,2 kg × 1,50 €",
      undefined,
    ]);
  });
});
