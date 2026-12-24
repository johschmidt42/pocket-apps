import { describe, expect, it } from "vitest";
import { FIELD } from "../sim/field.ts";
import {
  anchorsAround,
  crystalOf,
  dripstoneRings,
  facetField,
  middleOf,
  noiseField,
  rampOf,
  reliefPixels,
  rgbOf,
  sheetOutline,
  smoothBetween,
  turnedBack,
  wallDepth,
  wallInset,
  type Relief,
  type Walls,
} from "./cave-form-shapes.ts";
import { cosmeticRandom } from "./cosmetic-random.ts";
import type { Point, Tone } from "./paint-shapes.ts";

const ORIGIN: Point = { x: 0, y: 0 };
const TILE = 3200;
const BLACK: Tone = { hue: 0, saturation: 0, lightness: 0 };
const WHITE: Tone = { hue: 0, saturation: 0, lightness: 100 };
const far = (one: Point, other: Point = ORIGIN) => Math.hypot(one.x - other.x, one.y - other.y);

/** A small relief: 8 pixels wide and 8 high, from black to white, with a flat ground in the middle of the ramp. */
const small = (look: Partial<Relief>) =>
  reliefPixels({
    pixels: { wide: 8, high: 8 },
    tile: TILE,
    height: () => 0,
    ramps: [[BLACK, WHITE]],
    flat: 0.5,
    steep: 1,
    ...look,
  });
/** The red of the pixel in the column `x` and the row `y`. */
const red = (pixels: Uint8ClampedArray, x: number, y: number) => pixels[(y * 8 + x) * 4] ?? 0;

describe("the ground of the forms of the cave", () => {
  it("reads a soft noise that repeats and has no jump", () => {
    const noise = noiseField(cosmeticRandom(3), 4, 4, 3);
    const values = Array.from({ length: 400 }, (_, index) => noise(index / 400, 0.37));
    expect(Math.min(...values)).toBeGreaterThanOrEqual(0);
    expect(Math.max(...values)).toBeLessThanOrEqual(1);
    expect(Math.max(...values) - Math.min(...values)).toBeGreaterThan(0.2);
    values.forEach((value, index) => {
      expect(Math.abs(value - (values[(index + 1) % 400] ?? 0))).toBeLessThan(0.08);
    });
    expect(noise(1.25, -0.6)).toBeCloseTo(noise(0.25, 0.4), 6);
  });

  it("goes softly from 0 to 1, in both directions", () => {
    expect(smoothBetween(10, 20, 5)).toBe(0);
    expect(smoothBetween(10, 20, 15)).toBe(0.5);
    expect(smoothBetween(10, 20, 25)).toBe(1);
    expect(smoothBetween(20, 10, 12)).toBeGreaterThan(0.8);
  });

  it("turns a tone into red, green and blue, and tones into a ramp", () => {
    expect(rgbOf(WHITE).map(Math.round)).toEqual([255, 255, 255]);
    expect(rgbOf({ hue: 120, saturation: 100, lightness: 50 }).map(Math.round)).toEqual([
      0, 255, 0,
    ]);
    expect(rgbOf({ hue: -120, saturation: 100, lightness: 50 }).map(Math.round)).toEqual([
      0, 0, 255,
    ]);
    const ramp = rampOf([BLACK, WHITE]);
    expect(ramp[0]).toBe(0);
    expect(ramp.at(-1)).toBeCloseTo(255, 3);
    // One tone is a ramp too: the same color everywhere. No tone is black.
    expect(new Set(rampOf([WHITE])).size).toBe(1);
    expect(Math.max(...rampOf([]))).toBe(0);
  });

  it("lights the slopes that face the top left, and darkens the others", () => {
    const flat = red(small({}), 3, 3);
    // A ground that gets higher to the right faces the light at the left.
    expect(red(small({ height: (x) => x }), 3, 3)).toBeGreaterThan(flat);
    expect(red(small({ height: (x) => -x }), 3, 3)).toBeLessThan(flat);
    expect(red(small({ height: (_, y) => y }), 3, 3)).toBeGreaterThan(flat);
    expect(red(small({ light: () => 0.3 }), 3, 3)).toBeGreaterThan(flat);
  });

  it("mixes the materials, and leaves places open", () => {
    const ramps = [[BLACK], [WHITE]];
    const pixels = small({
      ramps,
      material: (x) => (x < FIELD.width / 2 ? 0 : x < FIELD.width * 0.7 ? 0.5 : 9),
      cover: (_, y) => (y < TILE / 2 ? 0 : 1),
    });
    expect(red(pixels, 0, 0)).toBe(0);
    expect(red(pixels, 4, 0)).toBe(128);
    expect(red(pixels, 7, 0)).toBe(255);
    expect(pixels[3]).toBe(0);
    expect(pixels.at(-1)).toBe(255);
    expect(small({})[3]).toBe(255);
  });

  it("knows how deep a place is in the rock at each side", () => {
    const walls: Walls = {
      inset: 100,
      left: [{ turns: 2, reach: 30, phase: 0 }],
      right: [{ turns: 3, reach: 20, phase: 1 }],
    };
    const depth = wallDepth(walls, TILE);
    for (const y of [0, 700, 1900]) {
      expect(depth(wallInset(walls, y, TILE, false), y)).toBeCloseTo(0, 6);
      expect(depth(FIELD.width - wallInset(walls, y, TILE, true), y)).toBeCloseTo(0, 6);
      expect(depth(0, y)).toBeGreaterThan(60);
      expect(depth(FIELD.width / 2, y)).toBeLessThan(-600);
    }
    expect(wallInset(walls, 0, TILE, false)).toBeCloseTo(wallInset(walls, TILE, TILE, false), 6);
  });

  it("breaks a ground into flat faces that fit at the seam", () => {
    const height = facetField(cosmeticRandom(5), TILE, 120, 0.3);
    for (const x of [40, 610, 1480]) {
      expect(height(x, 0)).toBeCloseTo(height(x, TILE), 6);
    }
    // Most neighbors are on the same face: the slope there stays the same.
    let same = 0;
    for (let index = 0; index < 200; index++) {
      const x = 20 + index * 7;
      const one = height(x + 1, 900) - height(x, 900);
      const two = height(x + 2, 900) - height(x + 1, 900);
      if (Math.abs(one - two) < 1e-9) same += 1;
    }
    expect(same).toBeGreaterThan(180);
  });
});

describe("the things of the forms of the cave", () => {
  it("makes a crystal with three faces and a tip at its end", () => {
    const { faces, tips, tip, outline } = crystalOf(ORIGIN, 0, 100, 30, 0.5);
    expect(tip.x).toBeCloseTo(100, 6);
    expect(tip.y).toBeCloseTo(0, 6);
    expect(faces).toHaveLength(3);
    for (const face of faces) expect(face).toHaveLength(4);
    for (const face of tips) expect(face[1]).toEqual(tip);
    for (const { x, y } of outline) {
      expect(x).toBeLessThanOrEqual(100);
      expect(Math.abs(y)).toBeLessThanOrEqual(15);
    }
  });

  it("hangs a sheet of silk between its anchors: its edge bends in to the middle", () => {
    const anchors = [
      { x: -100, y: -100 },
      { x: 100, y: -100 },
      { x: 100, y: 100 },
      { x: -100, y: 100 },
    ];
    expect(middleOf(anchors)).toEqual(ORIGIN);
    expect(middleOf([])).toEqual(ORIGIN);
    const outline = sheetOutline(anchors, 0.2, 4);
    expect(outline).toHaveLength(16);
    expect(outline[0]).toEqual(anchors[0]);
    expect(outline[4]).toEqual(anchors[1]);
    expect(outline[2]?.y).toBeCloseTo(-80, 6);
    expect(sheetOutline(anchors, 0, 4)[2]?.y).toBeCloseTo(-100, 6);
  });

  it("puts the anchors around their center, one after the other", () => {
    const center = { x: 300, y: 500 };
    const anchors = anchorsAround(cosmeticRandom(8), center, { x: 100, y: 100 }, 9);
    expect(anchors).toHaveLength(9);
    for (const anchor of anchors) {
      expect(far(anchor, center)).toBeGreaterThan(80);
      expect(far(anchor, center)).toBeLessThan(110);
    }
  });

  it("gives a dripstone smaller and smaller steps up to a broad flat top", () => {
    const rings = dripstoneRings(cosmeticRandom(9), 60, 5);
    expect(rings).toHaveLength(5);
    expect(rings[0]?.center).toEqual(ORIGIN);
    rings.slice(1).forEach(({ radius }, index) => {
      expect(radius).toBeLessThan(rings[index]?.radius ?? 0);
    });
    expect(rings.at(-1)?.radius).toBeGreaterThan(60 * 0.4);
  });

  it("turns the way to the light back for a turned thing", () => {
    const way = turnedBack({ x: 1, y: 0 }, Math.PI / 2);
    expect(way.x).toBeCloseTo(0, 6);
    expect(way.y).toBeCloseTo(-1, 6);
  });
});
