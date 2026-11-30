import { describe, expect, it } from "vitest";
import { FIELD } from "../sim/field.ts";
import { cosmeticRandom } from "./cosmetic-random.ts";
import {
  away,
  between,
  blade,
  blob,
  fan,
  hsl,
  leaf,
  lightAt,
  moved,
  near,
  sideX,
  tuft,
  wrapShifts,
} from "./paint-shapes.ts";

const TILE = 1600;

describe("the colors and numbers of a scene", () => {
  it("writes a color for the canvas", () => {
    expect(hsl(120.4, 35, 20.25)).toBe("hsla(120, 35%, 20.3%, 1.00)");
    expect(hsl(60, 10, 50, 0.5)).toBe("hsla(60, 10%, 50.0%, 0.50)");
  });

  it("gives a random number between two limits", () => {
    expect(between(() => 0, 10, 20)).toBe(10);
    expect(between(() => 0.5, 10, 20)).toBe(15);
  });
});

describe("the seam of a layer", () => {
  it("draws a shape in the middle of the tile one time", () => {
    expect(wrapShifts(800, 100, TILE)).toEqual([0]);
  });

  it("draws a shape at the top edge a second time below the bottom edge", () => {
    expect(wrapShifts(40, 100, TILE)).toEqual([0, TILE]);
  });

  it("draws a shape at the bottom edge a second time above the top edge", () => {
    expect(wrapShifts(1550, 100, TILE)).toEqual([0, -TILE]);
  });

  it("draws a shape that is larger than the tile at the two edges", () => {
    expect(wrapShifts(800, 900, TILE)).toEqual([0, TILE, -TILE]);
  });
});

describe("the places of a scene", () => {
  it("gives a place at a distance from a center", () => {
    const place = away({ x: 10, y: 20 }, Math.PI / 2, 5);
    expect(place.x).toBeCloseTo(10, 6);
    expect(place.y).toBeCloseTo(25, 6);
  });

  it("gives a place near a center, and keeps it in the tile", () => {
    // The lowest random number: the place is at the top left of the center, over the top edge of the tile.
    expect(near(() => 0, { x: 100, y: 10 }, 30, TILE)).toEqual({ x: 70, y: TILE - 20 });
    // The highest: at the bottom right, under the bottom edge.
    expect(near(() => 1, { x: 100, y: TILE - 10 }, 30, TILE)).toEqual({ x: 130, y: 20 });
  });
});

describe("the light and the sides of a scene", () => {
  it("gives the light the same value at the top and at the bottom of the tile", () => {
    for (const x of [0, 430, 1600]) {
      expect(lightAt(x, 0, TILE)).toBeCloseTo(lightAt(x, TILE, TILE), 6);
    }
  });

  it("gives each place light from 0 to 1, with shade and with sun", () => {
    const values: number[] = [];
    for (let x = 0; x <= 1600; x += 100) {
      for (let y = 0; y < TILE; y += 100) values.push(lightAt(x, y, TILE));
    }
    expect(Math.min(...values)).toBeGreaterThanOrEqual(0);
    expect(Math.max(...values)).toBeLessThanOrEqual(1);
    expect(Math.min(...values)).toBeLessThan(0.25);
    expect(Math.max(...values)).toBeGreaterThan(0.75);
  });

  it("puts most things at the sides of the field", () => {
    const random = cosmeticRandom(4);
    const places = Array.from({ length: 400 }, () => sideX(random, 0.8));
    const middle = places.filter((x) => x > FIELD.width / 4 && x < (FIELD.width * 3) / 4);
    for (const x of places) {
      expect(x).toBeGreaterThanOrEqual(0);
      expect(x).toBeLessThanOrEqual(FIELD.width);
    }
    // A fifth of the places is anywhere: about half of them are in the middle half.
    expect(middle.length).toBeGreaterThan(20);
    expect(middle.length).toBeLessThan(80);
    // With no chance for the sides, a place is anywhere.
    expect(sideX(() => 0.5, 0)).toBe(FIELD.width / 2);
  });
});

describe("the shapes of a scene", () => {
  it("makes a spot with corners around its center", () => {
    const random = cosmeticRandom(3);
    const corners = blob(random, { x: 100, y: 200 }, 50, 0.2, 8);
    expect(corners).toHaveLength(8);
    for (const corner of corners) {
      const far = Math.hypot(corner.x - 100, corner.y - 200);
      expect(far).toBeGreaterThanOrEqual(40 - 1e-9);
      expect(far).toBeLessThanOrEqual(60 + 1e-9);
    }
  });

  it("makes a flat spot that is turned", () => {
    // No wobble: an oval with the radius 50 along its length and 25 across. A quarter turn puts its length upright.
    const corners = blob(() => 0.5, { x: 0, y: 0 }, 50, 0, 4, 0.5, Math.PI / 2);
    expect(corners[0]!.x).toBeCloseTo(0, 6);
    expect(corners[0]!.y).toBeCloseTo(50, 6);
    expect(corners[1]!.x).toBeCloseTo(-25, 6);
    expect(corners[1]!.y).toBeCloseTo(0, 6);
  });

  it("makes a straight blade from its base to its tip", () => {
    const shape = blade({ x: 10, y: 20 }, 0, 100, 8, 6, 0);
    expect(shape.left).toEqual({ x: 10, y: 24 });
    expect(shape.right).toEqual({ x: 10, y: 16 });
    expect(shape.tip).toEqual({ x: 110, y: 20 });
    // The two control points are at the same distance from the middle line.
    expect(shape.outer.x).toBe(60);
    expect(shape.outer.y - 20).toBeCloseTo(20 - shape.inner.y, 6);
    expect(shape.outer.y).toBeGreaterThan(shape.inner.y);
  });

  it("moves the middle of a blade to the side when it bends", () => {
    const straight = blade({ x: 0, y: 0 }, 0, 100, 8, 6, 0);
    const bent = blade({ x: 0, y: 0 }, 0, 100, 8, 6, 10);
    expect(bent.outer.y - straight.outer.y).toBeCloseTo(20, 6);
    expect(bent.inner.y - straight.inner.y).toBeCloseTo(20, 6);
    expect(bent.tip).toEqual(straight.tip);
  });

  it("turns a blade with its angle", () => {
    const shape = blade({ x: 0, y: 0 }, Math.PI / 2, 100, 8, 6, 0);
    expect(shape.tip.x).toBeCloseTo(0, 6);
    expect(shape.tip.y).toBeCloseTo(100, 6);
  });

  it("makes a broad leaf with the same shape on its two sides", () => {
    const shape = leaf({ x: 0, y: 0 }, 0, 100, 40, 0);
    expect(shape.base).toEqual({ x: 0, y: 0 });
    expect(shape.tip.x).toBeCloseTo(100, 6);
    expect(shape.tip.y).toBeCloseTo(0, 6);
    expect(shape.outerNear.y).toBeCloseTo(-shape.innerNear.y, 6);
    expect(shape.outerFar.y).toBeCloseTo(-shape.innerFar.y, 6);
    expect(shape.outerFar.x).toBeGreaterThan(shape.outerNear.x);
  });

  it("makes a copy of a spot that is smaller and moved", () => {
    const corners = [
      { x: 10, y: 0 },
      { x: 0, y: 10 },
    ];
    expect(moved(corners, { x: 0, y: 0 }, 0.5, { x: 1, y: 2 })).toEqual([
      { x: 6, y: 2 },
      { x: 1, y: 7 },
    ]);
  });

  /** A random function that gives these numbers in this order. */
  const numbers = (values: number[]) => {
    let index = 0;
    return () => values[index++]!;
  };
  const QUARTER = Math.PI / 2;

  it("spreads angles around a full circle", () => {
    // The first number is the start. With no jitter, the other numbers change nothing.
    const angles = fan(numbers([0, 0.9, 0.1, 0.5, 0.3]), 4, 0);
    [0, QUARTER, 2 * QUARTER, 3 * QUARTER].forEach((angle, index) => {
      expect(angles[index]).toBeCloseTo(angle, 6);
    });
  });

  it("moves each angle of a fan by less than a half step when it has jitter", () => {
    const angles = fan(numbers([0, 0.9, 0.1, 0.5, 0.3]), 4, 1);
    [0.4 * QUARTER, 0.6 * QUARTER, 2 * QUARTER, 2.8 * QUARTER].forEach((angle, index) => {
      expect(angles[index]).toBeCloseTo(angle, 6);
    });
  });

  it("makes a tuft of grass that leans in one direction", () => {
    const random = cosmeticRandom(11);
    const stalks = tuft(random, { x: 500, y: 500 }, 1, 1.2, 200, 80, 10);
    expect(stalks).toHaveLength(200);
    const near = stalks.filter((one) => Math.abs(one.angle - 1) <= 1.2);
    // Most blades obey the direction of the tuft. Some do not.
    expect(near.length).toBeGreaterThan(150);
    expect(near.length).toBeLessThan(200);
    for (const one of stalks) {
      expect(one.length).toBeGreaterThan(80 * 0.6 * 0.65 - 1e-9);
      expect(one.length).toBeLessThanOrEqual(80);
      expect(Math.hypot(one.base.x - 500, one.base.y - 500)).toBeLessThanOrEqual(10);
      expect(one.width).toBeGreaterThanOrEqual(7.5);
      expect(one.width).toBeLessThanOrEqual(11);
    }
  });

  it("gives the same shapes for the same seed", () => {
    const first = tuft(cosmeticRandom(5), { x: 0, y: 0 }, 0, 1, 6, 50, 8);
    const second = tuft(cosmeticRandom(5), { x: 0, y: 0 }, 0, 1, 6, 50, 8);
    expect(second).toEqual(first);
  });
});
