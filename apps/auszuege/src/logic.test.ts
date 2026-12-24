import { describe, expect, it } from "vitest";
import { accountColor } from "./colors.ts";
import {
  countText,
  formatAxis,
  formatMonth,
  formatPeriod,
  formatPrice,
  formatShares,
  formatSigned,
} from "./format.ts";
import { itemPage, NEW_PAGE, pageOf } from "./pages.ts";

const plain = (text: string) => text.replaceAll("\u00a0", " ");

describe("texts", () => {
  it("formats days and numbers", () => {
    expect(formatMonth("2024-03-31")).toBe("März 2024");
    expect(formatPeriod({ from: "2024-02-01", to: "2024-02-29" })).toBe("Februar 2024");
    expect(formatPeriod({ from: "2024-01-04", to: "2024-02-02" })).toBe("04.01. – 02.02.2024");
    expect(formatPeriod({ from: "2023-12-30", to: "2024-01-31" })).toBe("30.12.2023 – 31.01.2024");
    expect(formatPeriod({ from: null, to: "2023-12-31" })).toBe("31.12.2023");
    expect(formatShares(33.7943)).toBe("33,7943");
    expect(plain(formatPrice(98.1234))).toBe("98,1234 €");
    expect([350_000, -100, 0].map((cents) => plain(formatSigned(cents)))).toEqual([
      "+3.500,00 €",
      "-1,00 €",
      "0,00 €",
    ]);
    expect(formatAxis(50_000)).toBe("500\u00a0€");
    expect([1, 2].map((count) => countText(count, "Lücke", "Lücken"))).toEqual([
      "1 Lücke",
      "2 Lücken",
    ]);
  });
});

describe("pages", () => {
  it("reads the page from the hash", () => {
    expect(pageOf(null)).toEqual({ kind: "main" });
    expect(pageOf("quatsch")).toEqual({ kind: "main" });
    expect(pageOf(NEW_PAGE)).toEqual({ kind: "new" });
    for (const kind of ["account", "statement", "edit"] as const) {
      expect(pageOf(itemPage(kind, "x1"))).toEqual({ kind, id: "x1" });
    }
  });
});

describe("the color of an account", () => {
  it("is gray after the eighth", () => {
    expect(accountColor(0).stroke).toBe("var(--chart-1)");
    expect(accountColor(8).stroke).toBe("var(--chart-other)");
  });
});
