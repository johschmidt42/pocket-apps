import { describe, expect, it } from "vitest";
import { periodText, purchaseContext } from "./purchase-chat.ts";
import { testData } from "./test-data.ts";

describe("the context of the chat", () => {
  it("has the sums of all months, and the products only of the shown period", () => {
    const text = purchaseContext(testData(), { year: 2022, month: 12, store: null });
    expect(text).toContain("Shown period: Dezember 2022, alle Läden");
    expect(text).toContain("Purchases: 1, total 5.67");
    expect(text).toContain("- 2022-10 | purchases: 1 | total 0.89 | Obst & Gemüse 0.89");
    expect(text).toContain("- 2021-05 | purchases: 1 | total 4.99 | Getränke 4.99");
    expect(text).toContain(
      "- Thunfisch | THUNFISCH | Fleisch & Fisch | total 2.98 | 2022-12-09, 2 pcs, 2.98",
    );
    expect(text).toContain("2022-12-09, 1.2 kg, 1.80");
    expect(text).toContain("- 2022-12-09 19:26 | Edeka | Musterstr. 3, Würzburg | 5.67");
    expect(text).not.toContain("KAFFEE");
  });

  it("names the store and a purchase without a time", () => {
    const period = { year: 2022, month: null, store: "edeka" };
    expect(periodText(testData(), period)).toBe("2022, EDEKA");
    const text = purchaseContext(testData(), period);
    expect(text).toContain("- 2022-10-21  | EDEKA");
    expect(text).not.toContain("2021-05");
  });
});
