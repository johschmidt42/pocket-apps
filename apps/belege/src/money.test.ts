import { describe, expect, it } from "vitest";
import { centsToInput, formatEuro, parseEuro } from "./money.ts";

describe("money", () => {
  it("formats cents as euros", () => {
    expect(formatEuro(123_456)).toBe("1.234,56\u00a0€");
    expect(formatEuro(-250)).toBe("-2,50\u00a0€");
  });

  it("reads German amounts, also negative ones", () => {
    expect(parseEuro("1.234,56")).toBe(123_456);
    expect(parseEuro("12,99 €")).toBe(1299);
    expect(parseEuro("-5")).toBe(-500);
    expect(parseEuro("abc")).toBeNull();
    expect(parseEuro("")).toBeNull();
    expect(parseEuro("20000000")).toBeNull();
  });

  it("formats cents for an input", () => {
    expect(centsToInput(5000)).toBe("50");
    expect(centsToInput(123_456)).toBe("1234,56");
    expect(centsToInput(-250)).toBe("-2,50");
  });
});
