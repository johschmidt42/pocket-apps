import { describe, expect, it } from "vitest";
import { FIELD } from "../sim/field.ts";
import { cosmeticRandom } from "./cosmetic-random.ts";
import {
  away,
  between,
  blade,
  blob,
  clearOf,
  fan,
  flowAt,
  heartLeaf,
  heartMiddle,
  hsl,
  leaf,
  leafVeins,
  lightAt,
  litRim,
  looksGolden,
  looksPink,
  moved,
  near,
  sideX,
  tuft,
  wrapShifts,
  tileDistance,
} from "./paint-shapes.ts";

const TILE = 1600;

describe("the colors and numbers of a scene", () => {
  it("knows the pink of an enemy shot and the gold of the pollen", () => {
    // The enemy shot is #ff2e88, the pollen is a light gold, the flying ant is a red brown.
    expect(looksPink({ hue: 334, saturation: 100, lightness: 59 })).toBe(true);
    expect(looksPink({ hue: 2, saturation: 70, lightness: 75 })).toBe(true);
    expect(looksGolden({ hue: 50, saturation: 99, lightness: 70 })).toBe(true);
    const ant = { hue: 14, saturation: 61, lightness: 43 };
    expect(looksPink(ant)).toBe(false);
    expect(looksGolden(ant)).toBe(false);
  });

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

describe("the direction of the brush", () => {
  it("has the same value at the top and at the bottom of the tile", () => {
    for (const x of [0, 430, 1600]) {
      expect(flowAt(x, 0, TILE)).toBeCloseTo(flowAt(x, TILE, TILE), 6);
    }
  });
});

describe("a leaf with the shape of a heart", () => {
  // A leaf that grows to the right from (100, 200), with no wave at its edge and no curve.
  const base = { x: 100, y: 200 };
  const straight = () => heartLeaf(() => 0.5, base, 0, 100, 80, 0, 40);

  it("makes a leaf that starts at its stalk and has its tip in the middle of the outline", () => {
    const outline = straight();
    expect(outline).toHaveLength(40);
    expect(outline[0]!.x).toBeCloseTo(100, 6);
    expect(outline[0]!.y).toBeCloseTo(200, 6);
    expect(outline[20]!.x).toBeCloseTo(200, 6);
    expect(outline[20]!.y).toBeCloseTo(200, 6);
    // No other point is as far to the right as the tip.
    for (const point of outline) expect(point.x).toBeLessThanOrEqual(200 + 1e-9);
  });

  it("gives the leaf the shape of a heart: two round parts go back behind the stalk", () => {
    const outline = straight();
    const back = Math.min(...outline.map((point) => point.x));
    expect(back).toBeLessThan(92);
    // The two halves are the same, one above and one below the middle.
    for (let index = 1; index < 20; index++) {
      expect(outline[40 - index]!.x).toBeCloseTo(outline[index]!.x, 6);
      expect(outline[40 - index]!.y - 200).toBeCloseTo(200 - outline[index]!.y, 6);
    }
    // The leaf is about as wide as asked.
    const ys = outline.map((point) => point.y);
    const width = Math.max(...ys) - Math.min(...ys);
    expect(width).toBeGreaterThan(76);
    expect(width).toBeLessThan(90);
  });

  it("makes the edge wave a little, but not at the stalk and not at the tip", () => {
    const smooth = straight();
    const waved = heartLeaf(cosmeticRandom(5), base, 0, 100, 80, 0, 40, 0.1);
    expect(waved[0]!.x).toBeCloseTo(smooth[0]!.x, 6);
    expect(waved[20]!.x).toBeCloseTo(smooth[20]!.x, 6);
    const moves = waved.map((point, index) =>
      Math.hypot(point.x - smooth[index]!.x, point.y - smooth[index]!.y),
    );
    expect(Math.max(...moves)).toBeGreaterThan(0.5);
    expect(Math.max(...moves)).toBeLessThan(6);
  });

  it("curves the leaf: the tip moves to the side, the stalk stays", () => {
    const bent = heartLeaf(() => 0.5, base, 0, 100, 80, 30, 40);
    expect(bent[0]!.y).toBeCloseTo(200, 6);
    expect(bent[20]!.x).toBeCloseTo(200, 6);
    expect(bent[20]!.y).toBeCloseTo(230, 6);
  });

  it("turns the leaf in the direction of its angle", () => {
    const down = heartLeaf(() => 0.5, base, Math.PI / 2, 100, 80, 0, 40);
    expect(down[20]!.x).toBeCloseTo(100, 6);
    expect(down[20]!.y).toBeCloseTo(300, 6);
  });

  it("draws the veins in the leaf: one in the middle, and pairs to the two sides", () => {
    const veins = leafVeins(base, 0, 100, 80, 0, 5);
    expect(veins.middle[0]).toEqual(base);
    expect(veins.middle.at(-1)!.x).toBeCloseTo(195, 6);
    for (const point of veins.middle) expect(point.y).toBeCloseTo(200, 6);
    expect(veins.sides).toHaveLength(10);
    veins.sides.forEach((vein, index) => {
      expect(vein).toHaveLength(3);
      const [start, middle, end] = vein;
      // A vein starts on the middle vein and goes to one side: first up, then down, pair by pair.
      expect(start!.y).toBeCloseTo(200, 6);
      const side = index % 2 === 0 ? -1 : 1;
      expect((end!.y - 200) * side).toBeGreaterThan(10);
      expect(Math.abs(end!.y - 200)).toBeLessThan(40);
      expect(Math.abs(middle!.y - 200)).toBeLessThan(Math.abs(end!.y - 200));
    });
    // The first pair goes back into the round parts. The last pair points to the tip.
    expect(veins.sides[0]![2]!.x).toBeLessThan(140);
    expect(veins.sides[9]![2]!.x).toBeGreaterThan(veins.sides[9]![0]!.x);
    expect(veins.sides[9]![0]!.x).toBeCloseTo(160, 6);
  });

  it("keeps the veins in a leaf that curves", () => {
    const veins = leafVeins(base, 0, 100, 80, 30, 2);
    // The middle vein follows the curve to the tip.
    expect(veins.middle.at(-1)!.y).toBeCloseTo(200 + 30 * 0.95 * 0.95, 6);
    expect(veins.sides).toHaveLength(4);
  });

  it("has its middle at about a third of its length, also when it curves", () => {
    const middle = heartMiddle(base, 0, 100, 30);
    expect(middle.x).toBeCloseTo(136, 6);
    expect(middle.y).toBeCloseTo(200 + 30 * 0.36 * 0.36, 6);
  });

  it("finds the part of the edge that faces the sky, also when the cut splits it", () => {
    const center = { x: 0, y: 0 };
    // A round leaf of 40 corners with a cut in the direction `notch`. The first point is the end of the cut.
    const pad = (notch: number) => [
      center,
      ...Array.from({ length: 41 }, (_, index) =>
        away(center, notch + 0.16 + ((2 * Math.PI - 0.32) * index) / 40, 50),
      ),
    ];
    // The cut points to the bottom right: the lit half at the top left is one line.
    const whole = litRim(pad(Math.PI / 4), center, 0.9);
    expect(whole).toHaveLength(1);
    for (const point of whole[0]!) {
      expect(point.x + point.y).toBeLessThan(0);
      expect(Math.hypot(point.x, point.y)).toBeCloseTo(45, 6);
    }
    // The cut points to the top left: it splits the lit half into two lines.
    const split = litRim(pad((-3 * Math.PI) / 4), center, 0.9);
    expect(split).toHaveLength(2);
  });
});

describe("the free places on a ground that repeats", () => {
  const tile = 1600;

  it("measures the short way over the seam", () => {
    expect(tileDistance({ x: 0, y: 10 }, { x: 0, y: 1590 }, tile)).toBeCloseTo(20, 6);
    expect(tileDistance({ x: 0, y: 0 }, { x: 30, y: 40 }, tile)).toBeCloseTo(50, 6);
    expect(tileDistance({ x: 0, y: -100 }, { x: 0, y: 1500 }, tile)).toBeCloseTo(0, 6);
  });

  it("keeps a spot free: a thing must not reach into it", () => {
    const stone = { center: { x: 500, y: 20 }, radius: 50 };
    expect(clearOf({ x: 500, y: 100 }, 40, [stone], tile)).toBe(true);
    expect(clearOf({ x: 500, y: 60 }, 40, [stone], tile)).toBe(false);
    // Over the seam: 1580 is 40 units from 20.
    expect(clearOf({ x: 500, y: 1580 }, 40, [stone], tile)).toBe(false);
    expect(clearOf({ x: 500, y: 60 }, 40, [], tile)).toBe(true);
  });
});
