import { describe, expect, test } from "vitest";
import type { RoadForm } from "../content/blackbiker.ts";
import {
  curveAhead,
  onRoad,
  ROAD_STEP,
  roadLength,
  roadOf,
  roundRoad,
} from "./blackbiker-roads.ts";
import { FIELD } from "./field.ts";

const FORMS: readonly RoadForm[] = ["hairpin", "lap", "eight", "snake", "arrow"];

describe("the roads of the Black Biker", () => {
  test.each(FORMS)("%s: a line with no gap and no jump, in the field, up to its line", (form) => {
    for (const side of [1, -1] as const)
      for (const x of [-700, 0, 500]) {
        const road = roadOf(form, { x: 100, y: 215 }, { x, y: -300 }, side, 215);
        expect(roadLength(road)).toBeGreaterThan(800);
        road.forEach((point, index) => {
          expect(Math.abs(point.x)).toBeLessThan(FIELD.width / 2);
          expect(Math.abs(point.y)).toBeLessThan(FIELD.height / 2);
          const before = road[index - 1] ?? point;
          const gap = Math.hypot(point.x - before.x, point.y - before.y);
          expect(gap).toBeLessThan(ROAD_STEP * 2.2);
        });
        expect(road.at(-1)?.y).toBeGreaterThan(190);
        expect(road.some((point) => point.bend !== 0)).toBe(true);
      }
  });

  test("the hairpin goes around Seven: he is safe in it", () => {
    const seven = { x: 60, y: -250 };
    const road = roadOf("hairpin", { x: 0, y: 215 }, seven, 1, 215);
    const nearest = Math.min(...road.map(({ x, y }) => Math.hypot(x - seven.x, y - seven.y)));
    expect(nearest).toBeGreaterThan(115);
  });

  test("a curve that is too large for its lines gets smaller, and a corner on one line is no curve", () => {
    const small = roundRoad({ x: 0, y: 0 }, [{ x: 60, y: 0, radius: 500 }], { x: 60, y: 60 });
    expect(small.some((point) => point.bend === 1)).toBe(true);
    const straight = roundRoad({ x: 0, y: 0 }, [{ x: 100, y: 0, radius: 50 }], { x: 200, y: 0 });
    expect(straight.every((point) => point.bend === 0)).toBe(true);
  });

  test("gives the place, the direction and the next curve on a road", () => {
    const road = roundRoad({ x: 0, y: 0 }, [{ x: 600, y: 0, radius: 100 }], { x: 600, y: 600 });
    expect(onRoad(road, 120)).toMatchObject({ aimX: 1, aimY: 0, bend: 0 });
    expect(onRoad(road, 120).x).toBeCloseTo(120);
    expect(curveAhead(road, 100, 60)).toBe(false);
    expect(curveAhead(road, 440, 90)).toBe(true);
    // An empty road has no place: the direction is down.
    expect(onRoad([], 50)).toMatchObject({ x: 0, y: 0, aimX: 0, aimY: -1 });
    expect(roadLength([])).toBe(0);
  });
});
