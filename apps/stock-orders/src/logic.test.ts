import { describe, expect, it } from "vitest";
import { securityColor } from "./colors.ts";
import { formatMonth, formatPrice, formatShares, kindText, ordersText } from "./format.ts";
import { editPage, NEW_PAGE, pageOf } from "./pages.ts";
import { cleanId, isIsin, isWkn } from "./security-ids.ts";

describe("the numbers of a security", () => {
  it("checks the check digit of an ISIN", () => {
    for (const isin of ["IE00B4L5Y983", "US0378331005", "DE0007164600"]) {
      expect(isIsin(isin)).toBe(true);
    }
    // A wrong digit, two digits in the wrong order, and a wrong length.
    for (const isin of ["IE00B4L5Y993", "US0378313005", "US037833100", "us0378331005", ""]) {
      expect(isIsin(isin)).toBe(false);
    }
  });

  it("cleans a number and checks a WKN", () => {
    expect(cleanId(" ie00 b4l5 y983 ")).toBe("IE00B4L5Y983");
    expect(isWkn("A0RPWH")).toBe(true);
    expect(isWkn("A0RPW")).toBe(false);
  });
});

describe("texts", () => {
  it("formats shares, prices, months and numbers of orders", () => {
    expect(formatShares(2.4691)).toBe("2,4691 Anteile");
    expect(formatShares(1)).toBe("1 Anteil");
    // The sum of 0.1 and 0.2 is not exact.
    expect(formatShares(0.1 + 0.2)).toBe("0,3 Anteile");
    expect(formatPrice(500.3)).toBe("500,30\u00a0€");
    expect(formatPrice(98.1234)).toBe("98,1234\u00a0€");
    expect(formatMonth("2025-03")).toBe("März 2025");
    expect([ordersText(1), ordersText(2)]).toEqual(["1 Order", "2 Orders"]);
    expect([kindText("buy", 1), kindText("buy", 2)]).toEqual(["1 Kauf", "2 Käufe"]);
    expect([kindText("sell", 1), kindText("sell", 2)]).toEqual(["1 Verkauf", "2 Verkäufe"]);
  });
});

describe("pages", () => {
  it("reads the page from the hash", () => {
    expect(pageOf(null)).toEqual({ kind: "main" });
    expect(pageOf(NEW_PAGE)).toEqual({ kind: "new" });
    expect(pageOf(editPage("o1"))).toEqual({ kind: "edit", orderId: "o1" });
    expect(pageOf("o1")).toEqual({ kind: "order", orderId: "o1" });
  });
});

describe("the color of a security", () => {
  it("is gray after the eighth", () => {
    expect(securityColor(0).dot).toBe("bg-chart-1");
    expect(securityColor(8).fill).toBe("fill-chart-other");
  });
});
