import { describe, expect, test } from "vitest";
import { easeOut, jolt, onBow, phase, placed, pop, scattered } from "./cleared-motion.ts";

describe("the motions of the screen after a won level", () => {
  test("a phase goes from 0 to 1 in its time and stays there", () => {
    expect([0, 1, 1.5, 2, 9].map((time) => phase(time, 1, 1))).toEqual([0, 0, 0.5, 1, 1]);
  });

  test("the curves start at 0 and end at 1, and a pop goes over its size", () => {
    for (const curve of [easeOut, pop]) {
      expect(curve(0)).toBeCloseTo(0);
      expect(curve(1)).toBe(1);
    }
    expect(pop(0.6)).toBeGreaterThan(1);
  });

  test("a jolt starts at its hit and fades", () => {
    expect(jolt(0.9, 1)).toBe(0);
    expect(jolt(1, 1)).toBe(1);
    expect(Math.abs(jolt(2, 1))).toBeLessThan(0.01);
  });

  test("a bow goes over the straight line", () => {
    const from = { x: 0, y: 0 };
    const to = { x: 10, y: 4 };
    expect(onBow(from, to, 5, 0)).toEqual(from);
    expect(onBow(from, to, 5, 1)).toEqual(to);
    expect(onBow(from, to, 5, 0.5)).toEqual({ x: 5, y: -3 });
  });

  test("a thing without a motion stays at its place", () => {
    expect(placed({})).toBe("translate(0.00 0.00) rotate(0.0) scale(1.000 1.000)");
  });

  test("the scattered numbers are always the same, and between 0 and 1", () => {
    const numbers = Array.from({ length: 50 }, (_, index) => scattered(index, 3));
    expect(numbers).toEqual(Array.from({ length: 50 }, (_, index) => scattered(index, 3)));
    expect(new Set(numbers).size).toBe(50);
    expect(Math.min(...numbers)).toBeGreaterThanOrEqual(0);
    expect(Math.max(...numbers)).toBeLessThan(1);
  });
});
