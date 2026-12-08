import { describe, expect, test } from "vitest";
import { fallTurn } from "./clod.ts";

describe("the turn of a fall", () => {
  test("each fall has its own start, direction and speed", () => {
    const speed = (look: number) => fallTurn(look, 1) - fallTurn(look, 0);
    expect(fallTurn(0.2, 0)).not.toBe(fallTurn(0.7, 0));
    expect(speed(0.2)).toBeLessThan(0);
    expect(speed(0.7)).toBeGreaterThan(0);
    expect(Math.abs(speed(0.2))).not.toBeCloseTo(Math.abs(speed(0.3)), 1);
    for (const look of [0, 0.13, 0.49, 0.5, 0.77, 0.99]) {
      expect(Math.abs(speed(look))).toBeGreaterThanOrEqual(0.6);
      expect(Math.abs(speed(look))).toBeLessThanOrEqual(3);
    }
  });
});
