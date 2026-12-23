import { describe, expect, it } from "vitest";
import { cosmeticRandom } from "./cosmetic-random.ts";
import type { Point } from "./paint-shapes.ts";
import {
  baleSpiral,
  leanAt,
  petalRing,
  pressedAt,
  raggedEdge,
  spreadAround,
  straightRows,
  trackLines,
} from "./sunflower-form-shapes.ts";

const ORIGIN: Point = { x: 0, y: 0 };
const TILE = 3200;
const distance = (one: Point, other: Point = ORIGIN) =>
  Math.hypot(one.x - other.x, one.y - other.y);
const mean = (list: number[]) => list.reduce((sum, value) => sum + value, 0) / list.length;

describe("the shapes of the forms of the sunflower field", () => {
  it("puts the petals of a ring around the head, each from its base out to its tip", () => {
    const wind = { angle: 0, force: 0 };
    const petals = petalRing(cosmeticRandom(3), { count: 18, from: 50, to: 100, wide: 20, wind });
    expect(petals).toHaveLength(18);
    for (const { base, tip, angle, outline } of petals) {
      expect(distance(base)).toBeCloseTo(50, 6);
      // In calm air, a petal points straight out.
      expect(Math.cos(Math.atan2(base.y, base.x) - angle)).toBeCloseTo(1, 6);
      expect(distance(tip)).toBeGreaterThan(50 + 50 * 0.85);
      expect(distance(tip)).toBeLessThan(50 + 50 * 1.06);
      expect(outline).toHaveLength(15);
    }
  });

  it("bends the petals to the side that the wind blows to", () => {
    const ring = { count: 18, from: 50, to: 100, wide: 20 };
    const side = (force: number) =>
      mean(
        petalRing(cosmeticRandom(3), { ...ring, wind: { angle: Math.PI / 2, force } }).map(
          ({ tip }) => tip.y,
        ),
      );
    expect(Math.abs(side(0))).toBeLessThan(5);
    expect(side(1)).toBeGreaterThan(20);
  });

  it("puts plants in straight rows with even steps, the second row between the plants of the first", () => {
    const plants = straightRows(cosmeticRandom(5), [100, 300], 200, TILE, [40, 60]);
    expect(plants).toHaveLength(32);
    plants.forEach(({ center, radius }, index) => {
      const row = index < 16 ? 0 : 1;
      expect(Math.abs(center.x - [100, 300][row]!)).toBeLessThanOrEqual(9);
      expect(Math.abs(center.y - ((index % 16) + 0.25 + row * 0.5) * 200)).toBeLessThanOrEqual(16);
      expect(radius).toBeGreaterThanOrEqual(40);
      expect(radius).toBeLessThanOrEqual(60);
    });
  });

  it("presses the wheat in waves that fit at the seam of the tile", () => {
    const values: number[] = [];
    for (let x = 0; x <= 1600; x += 100) {
      expect(pressedAt({ x, y: TILE }, TILE)).toBeCloseTo(pressedAt({ x, y: 0 }, TILE), 6);
      expect(leanAt({ x, y: TILE }, TILE)).toBeCloseTo(leanAt({ x, y: 0 }, TILE), 6);
      for (let y = 0; y < TILE; y += 40) {
        values.push(pressedAt({ x, y }, TILE));
        // The wheat lies about down the slope, never across it.
        expect(Math.abs(leanAt({ x, y }, TILE) - Math.PI / 2)).toBeLessThan(0.37);
      }
    }
    expect(Math.min(...values)).toBeLessThan(0.05);
    expect(Math.min(...values)).toBeGreaterThanOrEqual(0);
    expect(Math.max(...values)).toBeGreaterThan(0.9);
    expect(Math.max(...values)).toBeLessThanOrEqual(1);
  });

  it("shows crests of the wind also in the middle 900 that the turned camera shows", () => {
    for (const x of [360, 800, 1240]) {
      const along = Array.from({ length: 160 }, (_, step) => pressedAt({ x, y: step * 20 }, TILE));
      expect(Math.max(...along) - Math.min(...along)).toBeGreaterThan(0.5);
    }
  });

  it("winds the straw of a bale from its middle to its edge", () => {
    const line = baleSpiral(cosmeticRandom(1), 100, 5);
    expect(line).toHaveLength(111);
    expect(distance(line[0] ?? ORIGIN)).toBeCloseTo(0, 6);
    expect(distance(line[110] ?? ORIGIN)).toBeGreaterThan(98);
    for (const point of line) expect(distance(point)).toBeLessThan(102);
  });

  it("tears the edge of old cloth into rags of different lengths on one side", () => {
    const edge = raggedEdge(cosmeticRandom(2), ORIGIN, { x: 200, y: 0 }, 5, 40);
    expect(edge).toHaveLength(17);
    expect(edge[0]).toEqual(ORIGIN);
    expect(edge[16]).toEqual({ x: 200, y: 0 });
    // The rags point to the left side of the way: up, for a way to the right. The cuts go in.
    expect(Math.min(...edge.map(({ y }) => y))).toBeLessThan(-20);
    expect(Math.max(...edge.map(({ y }) => y))).toBeLessThanOrEqual(40 * 0.22);
    edge.slice(1).forEach(({ x }, index) => {
      expect(x).toBeGreaterThan(edge[index]?.x ?? 0);
    });
  });

  it("spreads things around a middle with no rows", () => {
    const center = { x: 10, y: 20 };
    const places = spreadAround(center, 40, 50, 150);
    expect(places).toHaveLength(40);
    places.forEach((place, index) => {
      expect(distance(place, center)).toBeGreaterThan(50);
      expect(distance(place, center)).toBeLessThan(150);
      for (const other of places.slice(index + 1))
        expect(distance(place, other)).toBeGreaterThan(8);
    });
  });

  it("leaves two tracks of a machine side by side that fit at the seam", () => {
    const [left = [], right = []] = trackLines(800, 300, TILE, [
      { reach: 20, turns: 1, phase: 0.4 },
    ]);
    expect(left).toHaveLength(81);
    left.forEach((point, step) => {
      expect((right[step]?.x ?? 0) - point.x).toBeCloseTo(300, 6);
      expect(right[step]?.y).toBe(point.y);
    });
    expect(left[80]?.x).toBeCloseTo(left[0]?.x ?? 0, 6);
  });
});
