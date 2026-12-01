import { describe, expect, it } from "vitest";
import {
  coalPiece,
  cornerWeb,
  crack,
  lampLight,
  sackOutline,
  slabFloor,
  slabOutline,
  STONE_TONES,
} from "./cellar-shapes.ts";
import { cosmeticRandom } from "./cosmetic-random.ts";
import { looksGolden, looksPink, type Point } from "./paint-shapes.ts";

const far = (from: Point, to: Point) => Math.hypot(to.x - from.x, to.y - from.y);

describe("the colors of the stone", () => {
  it("has no pink and no gold, and each stone is cool, dull and much darker than the spider mother", () => {
    // The spider mother is #7a6a5a: about 30, 15 %, 42 %. She is the hardest enemy to see on a gray stone.
    const mother = { hue: 30, saturation: 15, lightness: 42 };
    expect(STONE_TONES.length).toBeGreaterThanOrEqual(5);
    for (const tone of STONE_TONES) {
      expect(looksPink(tone)).toBe(false);
      expect(looksGolden(tone)).toBe(false);
      // Blue gray, not the warm gray of the spider mother.
      expect(tone.hue).toBeGreaterThanOrEqual(195);
      expect(tone.hue).toBeLessThanOrEqual(235);
      expect(tone.saturation).toBeLessThanOrEqual(14);
      // The painter makes a slab up to 1.5 + 1.5 % lighter, and its worn top left edge 2 % more.
      expect(tone.lightness + 5).toBeLessThan(mother.lightness - 10);
    }
  });
});

describe("the stone slabs of the floor", () => {
  const width = 1600;
  const tile = 1600;
  const slabs = slabFloor(cosmeticRandom(4), width, tile, 9);

  it("fills the tile with rows from 0 to the tile, without a seam", () => {
    const tops = [...new Set(slabs.map((slab) => slab.top))].sort((one, other) => one - other);
    const bottoms = [...new Set(slabs.map((slab) => slab.bottom))].sort(
      (one, other) => one - other,
    );
    expect(tops).toHaveLength(9);
    expect(tops[0]).toBe(0);
    expect(bottoms.at(-1)).toBe(tile);
    // Each row starts where the row before it ends.
    expect(tops.slice(1)).toEqual(bottoms.slice(0, -1));
    // The rows have different heights.
    const heights = bottoms.map((bottom, index) => bottom - tops[index]!);
    expect(Math.max(...heights) - Math.min(...heights)).toBeGreaterThan(20);
  });

  it("puts the slabs of a row side by side across the full width", () => {
    for (const top of new Set(slabs.map((slab) => slab.top))) {
      const row = slabs.filter((slab) => slab.top === top);
      expect(row[0]!.left).toBeLessThanOrEqual(0);
      expect(row.at(-1)!.right).toBeGreaterThanOrEqual(width);
      row.slice(1).forEach((slab, index) => {
        expect(slab.left).toBe(row[index]!.right);
      });
      for (const slab of row) {
        expect(slab.right - slab.left).toBeGreaterThanOrEqual(120);
        expect(slab.right - slab.left).toBeLessThanOrEqual(340);
      }
    }
  });

  it("gives a slab an uneven outline that stays inside its joints, so that two slabs never touch", () => {
    const slab = { left: 100, top: 200, right: 300, bottom: 380 };
    const outline = slabOutline(cosmeticRandom(2), slab, 12, 4.5, 8);
    expect(outline).toHaveLength(32);
    // Half of the joint is 6. A point moves at most 4.5: it stays 1.5 inside the box.
    for (const point of outline) {
      expect(point.x).toBeGreaterThanOrEqual(slab.left + 1.5 - 1e-9);
      expect(point.x).toBeLessThanOrEqual(slab.right - 1.5 + 1e-9);
      expect(point.y).toBeGreaterThanOrEqual(slab.top + 1.5 - 1e-9);
      expect(point.y).toBeLessThanOrEqual(slab.bottom - 1.5 + 1e-9);
    }
    // Without the wobble, the outline is the box made smaller by half of the joint.
    const straight = slabOutline(cosmeticRandom(2), slab, 12, 0, 2);
    expect(straight).toEqual([
      { x: 106, y: 206 },
      { x: 200, y: 206 },
      { x: 294, y: 206 },
      { x: 294, y: 290 },
      { x: 294, y: 374 },
      { x: 200, y: 374 },
      { x: 106, y: 374 },
      { x: 106, y: 290 },
    ]);
  });
});

describe("the small things of the cellar", () => {
  it("makes a crack of parts with the same length, in turns to the left and to the right", () => {
    const points = crack(cosmeticRandom(5), { x: 3, y: 4 }, 0, 120, 6);
    expect(points).toHaveLength(7);
    expect(points[0]).toEqual({ x: 3, y: 4 });
    points.slice(1).forEach((point, index) => {
      expect(far(points[index]!, point)).toBeCloseTo(20, 6);
    });
    // The parts go down and up in turns: the crack zigzags.
    expect(points[1]!.y).toBeGreaterThan(points[0]!.y);
    expect(points[2]!.y).toBeLessThan(points[1]!.y);
    // The turns are at most 0.7: the crack goes forward.
    expect(points.at(-1)!.x).toBeGreaterThan(3 + 120 * Math.cos(0.7));
  });

  it("makes a piece of coal with 5 to 7 sharp corners around its center", () => {
    for (const seed of [1, 2, 3, 4, 5, 6]) {
      const center = { x: 50, y: 60 };
      const corners = coalPiece(cosmeticRandom(seed), center, 10);
      expect(corners.length).toBeGreaterThanOrEqual(5);
      expect(corners.length).toBeLessThanOrEqual(7);
      for (const corner of corners) {
        expect(far(center, corner)).toBeGreaterThanOrEqual(5 - 1e-9);
        expect(far(center, corner)).toBeLessThanOrEqual(10 + 1e-9);
      }
    }
  });

  it("makes a sack that is a soft box: it reaches its two sizes and stays inside them", () => {
    const center = { x: 0, y: 0 };
    const outline = sackOutline(cosmeticRandom(1), center, 140, 90, 0, 0, 28);
    expect(outline).toHaveLength(28);
    expect(Math.max(...outline.map((point) => point.x))).toBeCloseTo(70, 6);
    expect(Math.min(...outline.map((point) => point.y))).toBeCloseTo(-45, 6);
    // Fuller than an oval: the point at 45 degrees is farther out than on an oval with the same sizes.
    const corner = outline[3]!;
    const onOval = Math.hypot(70 * Math.cos(Math.PI / 4), 45 * Math.sin(Math.PI / 4));
    expect(far(center, corner)).toBeGreaterThan(onOval);
    // The potatoes push the cloth: with bumps, no point is farther out than without them.
    const lumpy = sackOutline(cosmeticRandom(1), center, 140, 90, 0, 0.1, 28);
    lumpy.forEach((point, index) => {
      expect(far(center, point)).toBeLessThanOrEqual(far(center, outline[index]!) + 1e-9);
      expect(far(center, point)).toBeGreaterThanOrEqual(0.9 * far(center, outline[index]!) - 1e-9);
    });
    // The angle turns the sack.
    const turned = sackOutline(cosmeticRandom(1), center, 140, 90, Math.PI / 2, 0, 28);
    expect(Math.max(...turned.map((point) => point.y))).toBeCloseTo(70, 6);
  });

  it("gives the pool of the lamp its full light in the middle, no light at its edge, and fits it at the seam", () => {
    const lamp = { center: { x: 600, y: 100 }, reach: 400 };
    expect(lampLight({ x: 600, y: 100 }, lamp, 1600)).toBe(1);
    expect(lampLight({ x: 1000, y: 100 }, lamp, 1600)).toBe(0);
    expect(lampLight({ x: 600, y: 900 }, lamp, 1600)).toBe(0);
    // It falls softly and goes down from the middle to the edge.
    const steps = [0, 100, 200, 300, 399].map((off) =>
      lampLight({ x: 600 + off, y: 100 }, lamp, 1600),
    );
    steps.slice(1).forEach((step, index) => {
      expect(step).toBeLessThan(steps[index]!);
    });
    expect(steps[2]).toBeCloseTo(0.5, 6);
    // The pool reaches over the top edge of the tile: a place at the bottom of the tile gets its light too.
    expect(lampLight({ x: 600, y: 1500 }, lamp, 1600)).toBeCloseTo(
      lampLight({ x: 600, y: 300 }, lamp, 1600),
      9,
    );
  });

  it("makes the threads of an old web in a corner: spokes from the corner, and rings that sag to it", () => {
    const corner = { x: 0, y: 500 };
    const lines = cornerWeb(corner, -1, 1, 300, 6, 4);
    expect(lines).toHaveLength(10);
    const spokes = lines.slice(0, 6);
    for (const spoke of spokes) {
      expect(spoke[0]).toBe(corner);
      expect(far(corner, spoke[1]!)).toBeCloseTo(300, 6);
    }
    expect(spokes[0]![1]!.y).toBeLessThan(corner.y);
    expect(spokes.at(-1)![1]!.y).toBeGreaterThan(corner.y);
    lines.slice(6).forEach((ring, index) => {
      const distance = (300 * (index + 1)) / 5;
      // A point on each spoke and a point between each two spokes.
      expect(ring).toHaveLength(11);
      ring.forEach((point, step) => {
        expect(far(corner, point)).toBeCloseTo(step % 2 === 0 ? distance : distance * 0.86, 6);
      });
    });
  });
});
