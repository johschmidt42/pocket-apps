import { describe, expect, it } from "vitest";
import { FIELD } from "../sim/field.ts";
import { cosmeticRandom } from "./cosmetic-random.ts";
import {
  causticCells,
  depthAt,
  drift,
  lilyPad,
  litRim,
  padVeins,
  ripple,
  sideX,
  thread,
} from "./pond-shapes.ts";

const TILE = 1600;

describe("the water of the pond", () => {
  it("gives the depth the same value at the top and at the bottom of the tile", () => {
    for (const x of [0, 430, 1600]) {
      expect(depthAt(x, 0, TILE)).toBeCloseTo(depthAt(x, TILE, TILE), 6);
    }
  });

  it("gives each place a depth from 0 to 1, deeper in the middle than at the edges", () => {
    const column = (x: number) => {
      const values: number[] = [];
      for (let y = 0; y < TILE; y += 50) values.push(depthAt(x, y, TILE));
      return values;
    };
    const all = [0, 200, 400, 800, 1200, 1600].flatMap(column);
    expect(Math.min(...all)).toBeGreaterThanOrEqual(0);
    expect(Math.max(...all)).toBeLessThanOrEqual(1);
    const mean = (values: number[]) => values.reduce((sum, one) => sum + one, 0) / values.length;
    expect(mean(column(FIELD.width / 2))).toBeGreaterThan(mean(column(0)) + 0.2);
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

  it("makes a net of light that fills the tile and fits at the seam", () => {
    const cells = causticCells(cosmeticRandom(2), 4, 5, TILE, 0);
    expect(cells).toHaveLength(20);
    // With no jitter, the cells are a regular grid: the last row is half a row over the bottom edge.
    expect(cells[0]).toEqual({ x: FIELD.width / 8, y: TILE / 10 });
    expect(cells.at(-1)).toEqual({ x: (FIELD.width * 7) / 8, y: TILE - TILE / 10 });
    for (const cell of causticCells(cosmeticRandom(2), 4, 5, TILE, 0.3)) {
      expect(cell.y).toBeGreaterThan(0);
      expect(cell.y).toBeLessThan(TILE);
    }
  });

  it("makes ripples with fainter rings farther out", () => {
    expect(ripple(10, 5, 4)).toEqual([
      { radius: 10, alpha: 1 },
      { radius: 15, alpha: 0.75 },
      { radius: 20, alpha: 0.5 },
      { radius: 25, alpha: 0.25 },
    ]);
  });
});

describe("the plants of the pond", () => {
  it("makes a round lily pad with a cut from its edge to its middle", () => {
    const center = { x: 100, y: 200 };
    // No wobble and a cut to the right (angle 0).
    const outline = lilyPad(() => 0.5, center, 50, 0, 20, 0);
    expect(outline).toHaveLength(22);
    // The first point is the inner end of the cut, near the middle.
    expect(outline[0]!.x).toBeCloseTo(103, 6);
    expect(outline[0]!.y).toBeCloseTo(200, 6);
    for (const point of outline.slice(1)) {
      expect(Math.hypot(point.x - 100, point.y - 200)).toBeCloseTo(50, 6);
    }
    // The edge starts and ends at the two sides of the cut, close to each other.
    const first = outline[1]!;
    const last = outline.at(-1)!;
    expect(first.y).toBeGreaterThan(200);
    expect(last.y).toBeLessThan(200);
    expect(Math.hypot(first.x - last.x, first.y - last.y)).toBeLessThan(20);
  });

  it("makes the edge of a pad wave a little", () => {
    const outline = lilyPad(cosmeticRandom(9), { x: 0, y: 0 }, 50, 1, 30);
    for (const point of outline.slice(1)) {
      const far = Math.hypot(point.x, point.y);
      expect(far).toBeGreaterThanOrEqual(50 * 0.97 - 1e-9);
      expect(far).toBeLessThanOrEqual(50 * 1.03 + 1e-9);
    }
  });

  it("finds the part of the edge that faces the sky, also when the cut splits it", () => {
    const center = { x: 0, y: 0 };
    // The cut points to the bottom right: the lit half at the top left is one line.
    const whole = litRim(
      lilyPad(() => 0.5, center, 50, Math.PI / 4, 40, 0),
      center,
      0.9,
    );
    expect(whole).toHaveLength(1);
    for (const point of whole[0]!) {
      expect(point.x + point.y).toBeLessThan(0);
      expect(Math.hypot(point.x, point.y)).toBeCloseTo(45, 6);
    }
    // The cut points to the top left: it splits the lit half into two lines.
    const split = litRim(
      lilyPad(() => 0.5, center, 50, (-3 * Math.PI) / 4, 40, 0),
      center,
      0.9,
    );
    expect(split).toHaveLength(2);
  });

  it("spreads the veins of a pad around it and keeps them out of the cut", () => {
    const veins = padVeins({ x: 0, y: 0 }, 100, 0, 4);
    expect(veins).toHaveLength(4);
    const [inner, outer] = veins[0]!;
    expect(Math.hypot(inner!.x, inner!.y)).toBeCloseTo(12, 6);
    expect(Math.hypot(outer!.x, outer!.y)).toBeCloseTo(86, 6);
    // The first vein is an eighth of a turn away from the cut.
    expect(Math.atan2(outer!.y, outer!.x)).toBeCloseTo(Math.PI / 4, 6);
  });

  it("makes a drift of duckweed that is dense at its center and stays in the tile", () => {
    const fronds = drift(cosmeticRandom(6), { x: 500, y: 20 }, 100, 300, TILE);
    expect(fronds).toHaveLength(300);
    let close = 0;
    for (const frond of fronds) {
      expect(frond.center.y).toBeGreaterThanOrEqual(0);
      expect(frond.center.y).toBeLessThan(TILE);
      expect(frond.radius).toBeGreaterThanOrEqual(3.2);
      expect(frond.radius).toBeLessThanOrEqual(6.4);
      const dy = Math.min(Math.abs(frond.center.y - 20), TILE - Math.abs(frond.center.y - 20));
      const far = Math.hypot(frond.center.x - 500, dy);
      expect(far).toBeLessThanOrEqual(100 + 1e-9);
      if (far < 50) close += 1;
    }
    // Half of the distance holds much more than a quarter of the area would.
    expect(close).toBeGreaterThan(150);
  });

  it("makes a thread of algae that waves around a straight line", () => {
    const points = thread(cosmeticRandom(8), { x: 0, y: 0 }, 0, 100, 10, 6);
    expect(points).toHaveLength(11);
    points.forEach((point, index) => {
      expect(point.x).toBeCloseTo(index * 10, 6);
      expect(Math.abs(point.y)).toBeLessThanOrEqual(6 + 1e-9);
    });
  });
});
