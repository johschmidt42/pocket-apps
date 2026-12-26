import { expect, it } from "vitest";
import { DEFAULT_DIFFICULTY, dropsOf, hasAllSpots, priceIn, startSpots } from "./difficulties.ts";

it("starts each level with all spots on easy, with at least 3 on normal, and with the ones left on hard", () => {
  expect([1, 3, 5, 7].map((spots) => startSpots("easy", spots))).toEqual([7, 7, 7, 7]);
  expect([1, 3, 5, 7].map((spots) => startSpots("normal", spots))).toEqual([3, 3, 5, 7]);
  expect([0, 1, 3, 5, 7].map((spots) => startSpots("hard", spots))).toEqual([1, 1, 3, 5, 7]);
  expect(hasAllSpots("easy")).toBe(true);
  expect(hasAllSpots("normal")).toBe(false);
  expect(hasAllSpots("hard")).toBe(false);
});

it("halves the prices on easy, in whole grains, and doubles the drops", () => {
  expect(priceIn("easy", 250)).toBe(125);
  expect(priceIn("easy", 25)).toBe(13);
  expect(priceIn("normal", 25)).toBe(25);
  expect(priceIn("hard", 25)).toBe(25);
  expect(dropsOf("easy")).toBe(2);
  expect(dropsOf("normal")).toBe(1);
  expect(dropsOf("hard")).toBe(1);
  expect(DEFAULT_DIFFICULTY).toBe("normal");
});
