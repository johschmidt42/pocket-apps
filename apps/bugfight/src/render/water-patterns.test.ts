import { describe, expect, it } from "vitest";
import { cosmeticRandom } from "./cosmetic-random.ts";
import {
  cloudPattern,
  netPattern,
  noiseOf,
  patternOf,
  starPattern,
  streakPattern,
  wavePattern,
  type Pattern,
} from "./water-patterns.ts";

const valueAt = ({ pixels, wide }: Pattern, column: number, row: number) =>
  pixels[row * wide + column] ?? 0;

/** The mean step between two neighbors: inside the picture, and over its edges. */
function steps(pattern: Pattern): { inside: number; over: number } {
  const { wide, high } = pattern;
  const across = (column: number) =>
    Array.from({ length: high }, (_, row) =>
      Math.abs(valueAt(pattern, column, row) - valueAt(pattern, (column + 1) % wide, row)),
    ).reduce((sum, step) => sum + step, 0) / high;
  const down = (row: number) =>
    Array.from({ length: wide }, (_, column) =>
      Math.abs(valueAt(pattern, column, row) - valueAt(pattern, column, (row + 1) % high)),
    ).reduce((sum, step) => sum + step, 0) / wide;
  const places = Array.from({ length: 20 }, (_, index) => index * 8 + 3);
  return {
    inside: Math.max(...places.map(across), ...places.map(down)),
    over: Math.max(across(wide - 1), down(high - 1)),
  };
}

describe("the patterns of the water", () => {
  it.each([
    ["clouds", cloudPattern],
    ["net", netPattern],
    ["streaks", streakPattern],
    ["waves", wavePattern],
    ["stars", starPattern],
  ] as const)("repeat with no seam, and are the same each time: %s", (_, pattern) => {
    const one = pattern(cosmeticRandom(4));
    expect(one.pixels).toHaveLength(one.wide * one.high);
    const values = [...new Set(one.pixels)];
    expect(Math.max(...values)).toBeGreaterThan(120);
    expect(Math.min(...values)).toBeLessThan(20);
    const { inside, over } = steps(one);
    expect(over).toBeLessThan(inside * 1.6 + 2);
    expect(pattern(cosmeticRandom(4)).pixels).toEqual(one.pixels);
  });

  it("keep their values in a byte", () => {
    const { pixels } = patternOf(4, 2, (u) => 3 * u - 1);
    expect([...pixels.slice(0, 4)]).toEqual([0, 0, 128, 255]);
  });

  it("have smooth noise from 0 to 1 that repeats", () => {
    const noise = noiseOf(cosmeticRandom(2), 4, 3);
    for (let step = 0; step < 40; step++) {
      const [u, v] = [step / 40, (step * 7) / 40];
      expect(noise(u, v)).toBeGreaterThanOrEqual(0);
      expect(noise(u, v)).toBeLessThanOrEqual(1);
      expect(noise(u + 1, v)).toBeCloseTo(noise(u, v), 6);
      expect(noise(u, v - 1)).toBeCloseTo(noise(u, v), 6);
    }
  });

  it("have streaks along the stream: the light changes much more across it than along it", () => {
    const pattern = streakPattern(cosmeticRandom(4));
    let across = 0;
    let along = 0;
    for (let row = 0; row < pattern.high - 4; row += 4) {
      for (let column = 0; column < pattern.wide - 4; column += 4) {
        const here = valueAt(pattern, column, row);
        across += Math.abs(valueAt(pattern, column + 4, row) - here);
        along += Math.abs(valueAt(pattern, column, row + 4) - here);
      }
    }
    expect(across).toBeGreaterThan(along * 3);
  });
});
