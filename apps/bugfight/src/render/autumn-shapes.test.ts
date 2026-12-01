import { describe, expect, it } from "vitest";
import {
  huskSpines,
  LEAF_TONES,
  looksGolden,
  looksPink,
  mapleLeaf,
  oakLeaf,
  twig,
} from "./autumn-shapes.ts";
import { cosmeticRandom } from "./cosmetic-random.ts";
import type { Point } from "./paint-shapes.ts";

const far = (from: Point, to: Point) => Math.hypot(to.x - from.x, to.y - from.y);

describe("the colors of the fallen leaves", () => {
  it("knows the pink of an enemy shot and the gold of the pollen", () => {
    // The enemy shot is #ff2e88, the pollen is a light gold, the flying ant is a red brown.
    expect(looksPink({ hue: 334, saturation: 100, lightness: 59 })).toBe(true);
    expect(looksPink({ hue: 2, saturation: 70, lightness: 75 })).toBe(true);
    expect(looksGolden({ hue: 50, saturation: 99, lightness: 70 })).toBe(true);
    const ant = { hue: 14, saturation: 61, lightness: 43 };
    expect(looksPink(ant)).toBe(false);
    expect(looksGolden(ant)).toBe(false);
  });

  it("has no pink and no gold, and each leaf is darker and duller than the flying ant", () => {
    expect(LEAF_TONES.length).toBeGreaterThanOrEqual(5);
    for (const tone of LEAF_TONES) {
      expect(looksPink(tone)).toBe(false);
      expect(looksGolden(tone)).toBe(false);
      // The painter makes a leaf in the sun up to 5 % lighter, and its tips 3 % more. It stays darker than the ant (43 %).
      expect(tone.lightness + 5 + 3).toBeLessThan(43);
      expect(tone.saturation).toBeLessThan(61);
    }
  });
});

describe("the maple leaf", () => {
  it("has five lobes, the stalk between the two low lobes, and the tip of the main lobe in the direction of the leaf", () => {
    const middle = { x: 100, y: 200 };
    const shape = mapleLeaf(cosmeticRandom(3), middle, Math.PI / 2, 50, 0);
    // 18 points on each side of the leaf, minus the shared tip, and the stalk.
    expect(shape.outline).toHaveLength(36);
    expect(shape.outline[0]!.x).toBeCloseTo(100, 6);
    expect(shape.outline[0]!.y).toBeCloseTo(250, 6);
    expect(shape.middle).toBe(middle);
    // Five veins to the tips of the lobes, and the stalk.
    expect(shape.veins).toHaveLength(6);
    for (const vein of shape.veins) expect(vein[0]).toBe(middle);
    const stalk = shape.veins.at(-1)!.at(-1)!;
    expect(stalk.y).toBeLessThan(middle.y);
    // No point is farther from the middle than the tip of the main lobe.
    for (const point of shape.outline) expect(far(middle, point)).toBeLessThanOrEqual(50 + 1e-9);
  });

  it("is the same on its two sides without wobble", () => {
    const shape = mapleLeaf(cosmeticRandom(1), { x: 0, y: 0 }, -Math.PI / 2, 40, 0);
    const { outline } = shape;
    // The main lobe points up. A point on the right side has its mirror point on the left side.
    for (let index = 1; index < 18; index++) {
      const right = outline[index]!;
      const left = outline[outline.length - index]!;
      expect(left.x).toBeCloseTo(-right.x, 6);
      expect(left.y).toBeCloseTo(right.y, 6);
    }
  });

  it("moves each point but the tip a little at random", () => {
    const still = mapleLeaf(cosmeticRandom(1), { x: 0, y: 0 }, 0, 40, 0);
    const moved = mapleLeaf(cosmeticRandom(1), { x: 0, y: 0 }, 0, 40, 0.03);
    expect(moved.outline[0]).toEqual(still.outline[0]);
    moved.outline.forEach((point, index) => {
      // The wobble moves a point by at most 3 % of the length in each direction.
      expect(far(point, still.outline[index]!)).toBeLessThanOrEqual(40 * 0.03 * Math.SQRT2 + 1e-9);
    });
    expect(moved.outline.some((point, index) => far(point, still.outline[index]!) > 0.1)).toBe(
      true,
    );
  });
});

describe("the oak leaf", () => {
  it("starts and ends at the stalk, reaches its tip, and is not wider than its width", () => {
    const base = { x: 10, y: 20 };
    const shape = oakLeaf(base, 0, 100, 40, 4, 30);
    expect(shape.outline).toHaveLength(60);
    expect(shape.outline[0]!.x).toBeCloseTo(10, 6);
    expect(shape.outline.at(-1)!.x).toBeCloseTo(10, 6);
    expect(Math.max(...shape.outline.map((point) => point.x))).toBeCloseTo(110, 6);
    for (const point of shape.outline) expect(Math.abs(point.y - 20)).toBeLessThanOrEqual(20);
    // The left side and the right side are mirror pictures.
    for (let index = 0; index < 30; index++) {
      const left = shape.outline[index]!;
      const right = shape.outline[59 - index]!;
      expect(left.x).toBeCloseTo(right.x, 6);
      expect(left.y - 20).toBeCloseTo(20 - right.y, 6);
    }
    expect(shape.middle).toEqual({ x: 60, y: 20 });
  });

  it("has round lobes: the edge goes out and in more than one time", () => {
    const shape = oakLeaf({ x: 0, y: 0 }, 0, 100, 40, 4, 80);
    const half = shape.outline.slice(0, 80).map((point) => point.y);
    let turns = 0;
    for (let index = 1; index < half.length - 1; index++) {
      const before = half[index]! - half[index - 1]!;
      const after = half[index + 1]! - half[index]!;
      if (before > 0 && after <= 0) turns++;
    }
    expect(turns).toBeGreaterThanOrEqual(3);
    // The vein in the middle, and two side veins for each lobe.
    expect(shape.veins).toHaveLength(9);
  });
});

describe("the small things on the ground", () => {
  it("makes a twig of parts with the same length", () => {
    const points = twig(cosmeticRandom(5), { x: 3, y: 4 }, 0, 100, 5);
    expect(points).toHaveLength(6);
    expect(points[0]).toEqual({ x: 3, y: 4 });
    points.slice(1).forEach((point, index) => {
      expect(far(points[index]!, point)).toBeCloseTo(20, 6);
    });
    // The bends are gentle: the twig goes forward.
    expect(points.at(-1)!.x).toBeGreaterThan(60);
  });

  it("puts the spines of a husk around its edge, pointing out", () => {
    const center = { x: 50, y: 50 };
    const spines = huskSpines(cosmeticRandom(9), center, 30, 10, 24);
    expect(spines).toHaveLength(24);
    for (const [start, end] of spines) {
      expect(far(center, start!)).toBeGreaterThanOrEqual(30 * 0.75 - 1e-9);
      expect(far(center, start!)).toBeLessThanOrEqual(30 + 1e-9);
      expect(far(start!, end!)).toBeLessThanOrEqual(10 + 1e-9);
      expect(far(center, end!)).toBeGreaterThan(far(center, start!));
    }
  });
});
