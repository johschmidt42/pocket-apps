import { describe, expect, it } from "vitest";
import { flowAt, lightAt, pathCenter } from "./garden-shapes.ts";

const TILE = 1600;

describe("the places of the garden", () => {
  it("gives the path, the light and the brush the same value at the top and at the bottom of the tile", () => {
    expect(pathCenter(0, TILE)).toBeCloseTo(pathCenter(TILE, TILE), 6);
    for (const x of [0, 430, 1600]) {
      expect(lightAt(x, 0, TILE)).toBeCloseTo(lightAt(x, TILE, TILE), 6);
      expect(flowAt(x, 0, TILE)).toBeCloseTo(flowAt(x, TILE, TILE), 6);
    }
  });

  it("keeps the path in the field", () => {
    for (let y = 0; y < TILE; y += 50) {
      const x = pathCenter(y, TILE);
      expect(x).toBeGreaterThan(300);
      expect(x).toBeLessThan(1300);
    }
  });

  it("gives each place light from 0 to 1, with shade and with sun in the garden", () => {
    const values: number[] = [];
    for (let x = 0; x <= 1600; x += 100) {
      for (let y = 0; y < TILE; y += 100) values.push(lightAt(x, y, TILE));
    }
    expect(Math.min(...values)).toBeGreaterThanOrEqual(0);
    expect(Math.max(...values)).toBeLessThanOrEqual(1);
    expect(Math.min(...values)).toBeLessThan(0.25);
    expect(Math.max(...values)).toBeGreaterThan(0.75);
  });
});
