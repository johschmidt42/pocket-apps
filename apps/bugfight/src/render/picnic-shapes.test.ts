import { describe, expect, it } from "vitest";
import { cosmeticRandom } from "./cosmetic-random.ts";
import { looksGolden, looksPink, type Point } from "./paint-shapes.ts";
import {
  BLANKET_TONES,
  blanketEdge,
  CHECK,
  CHECK_PERIOD,
  checkStripes,
  crumbsAround,
  FOOD_TONES,
  foldLight,
  grapeBunch,
  LAWN_TONES,
} from "./picnic-shapes.ts";

const far = (from: Point, to: Point) => Math.hypot(to.x - from.x, to.y - from.y);

describe("the colors of the picnic", () => {
  it("has no pink and no gold", () => {
    for (const tone of [
      ...Object.values(BLANKET_TONES),
      ...LAWN_TONES,
      ...Object.values(FOOD_TONES),
    ]) {
      expect(looksPink(tone)).toBe(false);
      expect(looksGolden(tone)).toBe(false);
    }
  });

  it("keeps the blanket dull and darker than the red figures, and not red", () => {
    // The flying ant is #b04a2b: about 14, 61 %, 43 %. Seven is red too.
    const ant = { hue: 14, saturation: 61, lightness: 43 };
    const { cream, blue, hem } = BLANKET_TONES;
    expect(cream.lightness).toBeLessThanOrEqual(ant.lightness);
    expect(cream.saturation).toBeLessThan(20);
    for (const tone of [blue, hem]) {
      expect(tone.hue).toBeGreaterThan(200);
      expect(tone.lightness).toBeLessThan(cream.lightness - 10);
    }
  });
});

describe("the blanket", () => {
  const tile = 1600;

  it("has wavy edges that fit at the seam, and a wide calm middle", () => {
    for (const right of [false, true]) {
      expect(blanketEdge(0, right, tile, 1)).toBeCloseTo(blanketEdge(tile, right, tile, 1), 6);
      for (let y = 0; y < tile; y += 50) {
        const x = blanketEdge(y, right, tile, 1);
        // The left edge is at the left, the right edge at the right, and the cloth is more than 1000 units wide.
        expect(right ? x : 1600 - x).toBeGreaterThan(1350);
        expect(right ? x : 1600 - x).toBeLessThan(1430);
      }
    }
    // Each edge waves on its own.
    expect(blanketEdge(300, false, tile, 0.4)).not.toBeCloseTo(
      blanketEdge(300, false, tile, 2.2),
      2,
    );
  });

  it("has stripes across it that fill the tile without a seam", () => {
    const stripes = checkStripes(tile);
    expect(stripes).toHaveLength(tile / CHECK_PERIOD);
    expect(stripes[0]).toBe(0);
    expect(stripes.at(-1)! + CHECK_PERIOD).toBeCloseTo(tile, 6);
    expect(CHECK * 2).toBe(CHECK_PERIOD);
  });

  it("has soft folds from shade to light that fit at the seam", () => {
    let darkest = 0;
    let lightest = 0;
    for (let y = 0; y < tile; y += 10) {
      const light = foldLight(y, tile, 1.3);
      expect(Math.abs(light)).toBeLessThanOrEqual(1);
      darkest = Math.min(darkest, light);
      lightest = Math.max(lightest, light);
    }
    expect(darkest).toBeLessThan(-0.5);
    expect(lightest).toBeGreaterThan(0.5);
    expect(foldLight(0, tile, 1.3)).toBeCloseTo(foldLight(tile, tile, 1.3), 6);
  });
});

describe("the food", () => {
  it("makes a bunch of grapes that overlap only a little, wide at the stem", () => {
    const center = { x: 0, y: 0 };
    const grapes = grapeBunch(cosmeticRandom(3), center, 0, 14);
    expect(grapes).toHaveLength(14);
    for (const [index, grape] of grapes.entries()) {
      expect(far(center, grape.center)).toBeLessThan(50);
      for (const other of grapes.slice(index + 1)) {
        expect(far(grape.center, other.center)).toBeGreaterThan(grape.radius + other.radius - 4.01);
      }
    }
    // The stem end (angle 0 points to +x: the stem is at -x) is wider than the far end.
    const spread = (near: boolean) => {
      const half = grapes.filter((grape) => grape.center.x < 0 === near);
      return Math.max(...half.map((grape) => Math.abs(grape.center.y)));
    };
    expect(spread(true)).toBeGreaterThan(spread(false));
  });

  it("stops after many tries if the bunch is full", () => {
    expect(grapeBunch(cosmeticRandom(5), { x: 0, y: 0 }, 0, 400).length).toBeLessThan(400);
  });

  it("puts crumbs in a ring around a piece of food", () => {
    const center = { x: 100, y: 100 };
    const crumbs = crumbsAround(cosmeticRandom(7), center, 60, 110, 30);
    expect(crumbs).toHaveLength(30);
    for (const crumb of crumbs) {
      expect(far(center, crumb.center)).toBeGreaterThanOrEqual(60);
      expect(far(center, crumb.center)).toBeLessThanOrEqual(110);
      expect(crumb.radius).toBeLessThanOrEqual(4);
    }
  });
});
