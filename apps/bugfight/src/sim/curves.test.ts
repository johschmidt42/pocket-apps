import { expect, test } from "vitest";
import { clamp, smooth, smoother } from "./curves.ts";

test("clamp keeps a value between its limits", () => {
  expect(clamp(-3, 0, 1)).toBe(0);
  expect(clamp(0.4, 0, 1)).toBe(0.4);
  expect(clamp(7, -1, 1)).toBe(1);
});

test("the soft steps go from 0 to 1 and stay there outside", () => {
  for (const step of [smooth, smoother]) {
    expect(step(-1)).toBe(0);
    expect(step(0)).toBe(0);
    expect(step(0.5)).toBeCloseTo(0.5);
    expect(step(1)).toBe(1);
    expect(step(2)).toBe(1);
  }
});

test("the softer step is slower near its ends", () => {
  expect(smoother(0.1)).toBeLessThan(smooth(0.1));
  expect(smoother(0.9)).toBeGreaterThan(smooth(0.9));
});
