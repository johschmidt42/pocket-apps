import { describe, expect, it } from "vitest";
import { flowAt, pathCenter } from "./garden-shapes.ts";

const TILE = 1600;

describe("the places of the garden", () => {
  it("gives the path and the brush the same value at the top and at the bottom of the tile", () => {
    expect(pathCenter(0, TILE)).toBeCloseTo(pathCenter(TILE, TILE), 6);
    for (const x of [0, 430, 1600]) {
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
});
