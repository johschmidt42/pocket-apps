import { describe, expect, it } from "vitest";
import { DRIFT_LEAVES } from "../content/ambush.ts";
import { LEAF_PICTURE } from "./drift-leaf-painter.ts";
import {
  DRIFT_LEAF_SHAPES,
  leafOutline,
  leafRibs,
  onLeaf,
  STALK,
  type DriftLeafName,
} from "./drift-leaf-shapes.ts";

describe.each(DRIFT_LEAVES)("the dead leaf %s", (name: DriftLeafName) => {
  const shape = DRIFT_LEAF_SHAPES[name];

  it("fits into its picture, with its stalk", () => {
    const half = LEAF_PICTURE / 2;
    for (const { x, y } of leafOutline(shape)) {
      expect(Math.abs(x)).toBeLessThan(half - 4);
      expect(Math.abs(y)).toBeLessThan(half - 4);
    }
    expect(onLeaf(shape, 0, 0).y + STALK).toBeLessThanOrEqual(half + 1);
  });

  it("is closed at its foot, and its ribs go from the middle to both sides", () => {
    expect(shape.width(0)).toBeCloseTo(0);
    const ribs = leafRibs(shape);
    expect(ribs).toHaveLength(shape.veins * 2);
    const [right, left] = ribs;
    expect(right!.to.x).toBeGreaterThan(right!.from.x);
    expect(left!.to.x).toBeLessThan(left!.from.x);
  });
});

it("only the rotten leaves have holes", () => {
  for (const name of DRIFT_LEAVES) {
    expect(DRIFT_LEAF_SHAPES[name].holes.length > 0).toBe(name.startsWith("rotten"));
  }
});
