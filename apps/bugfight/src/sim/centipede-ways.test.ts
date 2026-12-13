import { describe, expect, test } from "vitest";
import { CENTIPEDE } from "../content/centipede.ts";
import { bodyLength } from "./centipede.ts";
import {
  curledUp,
  curveThrough,
  endOf,
  placeOn,
  ringAround,
  ringRadius,
  setWay,
  spiral,
  trackOf,
  trimTrack,
  wayAroundRing,
  wayDown,
  wayOfBow,
  wayOfRun,
  wayOutToPlace,
  wayToPlace,
} from "./centipede-ways.ts";
import type { Point } from "./enemy-helpers.ts";
import { FIELD } from "./field.ts";
import { PLAYER_HIT_RADIUS, type WayPoint } from "./state.ts";

const DOWN = { aimX: 0, aimY: -1 };
const floor = (x: number, y: number): WayPoint => ({ x, y, up: 1 });
const farFrom = (points: readonly Point[], { x, y }: Point) =>
  Math.min(...points.map((point) => Math.hypot(point.x - x, point.y - y)));
/** The sharpest turn between three points of a way, in radians. */
function sharpest(points: readonly Point[]): number {
  let most = 0;
  for (let index = 2; index < points.length; index++) {
    const [a, b, c] = points.slice(index - 2, index + 1) as [Point, Point, Point];
    const turn = Math.atan2(c.y - b.y, c.x - b.x) - Math.atan2(b.y - a.y, b.x - a.x);
    most = Math.max(most, Math.abs(Math.atan2(Math.sin(turn), Math.cos(turn))));
  }
  return most;
}

describe("the track of the giant centipede", () => {
  test("gives each place on it: the point, the direction and the height", () => {
    const track = trackOf([floor(0, 0), floor(100, 0), { x: 100, y: 50, up: 0 }]);
    expect(endOf(track)).toBe(150);
    expect(placeOn(track, 40)).toEqual({ x: 40, y: 0, aimX: 1, aimY: 0, up: 1 });
    expect(placeOn(track, 125)).toEqual({ x: 100, y: 25, aimX: 0, aimY: 1, up: 0.5 });
    // Before its start and behind its end, its ends.
    expect(placeOn(track, -10).x).toBe(0);
    expect(placeOn(track, 900).y).toBe(50);
  });

  test("an empty track has no place: it does not break", () => {
    expect(endOf([])).toBe(0);
    expect(placeOn([], 5)).toEqual({ x: 0, y: 0, aimX: 0, aimY: -1, up: 1 });
    expect(placeOn(trackOf([floor(3, 4)]), 5)).toMatchObject({ x: 3, y: 4 });
  });

  test("a new way starts at the head: what was in front of it is gone, its body stays", () => {
    const track = trackOf([floor(0, 0), floor(100, 0), floor(200, 0)]);
    setWay(track, 120, [floor(120, -30), floor(120, -60)]);
    expect(endOf(track)).toBe(180);
    expect(placeOn(track, 50)).toMatchObject({ x: 50, y: 0 });
    expect(placeOn(track, 150)).toMatchObject({ x: 120, y: -30 });
  });

  test("forgets only old points", () => {
    const track = trackOf(Array.from({ length: 200 }, (_, index) => floor(index * 10, 0)));
    trimTrack(track, 300);
    expect(track).toHaveLength(200);
    trimTrack(track, 1000);
    expect(track.length).toBeLessThan(105);
    expect(placeOn(track, 1000).x).toBe(1000);
  });
});

describe("the ways of the giant centipede", () => {
  test("a curve goes through all its points, with no sharp turn", () => {
    const points = [
      { x: 0, y: 0 },
      { x: 200, y: 100 },
      { x: 400, y: 0 },
    ];
    const curve = curveThrough(points, { x: 1, y: 0 });
    for (const point of points.slice(1)) expect(farFrom(curve, point)).toBeLessThan(0.01);
    expect(sharpest(curve)).toBeLessThan(0.3);
  });

  test("curled up in its heap, its windings do not lie on each other, and its head is at the end", () => {
    const points = curledUp(bodyLength(CENTIPEDE.body.most));
    const head = points.at(-1)!;
    expect(head.x).toBeLessThan(-80);
    expect(farFrom([head], { x: 0, y: CENTIPEDE.entrance.heapY })).toBeGreaterThan(80);
    expect(points.every(({ up }) => up === 1)).toBe(true);
  });

  test("the way to its place ends over Seven with its head down, and keeps away from him", () => {
    const seven = { x: 0, y: -300 };
    for (const x of [-500, 40, 600]) {
      const way = wayToPlace({ x, y: -280, aimX: 1, aimY: 0 }, seven, 60, 165);
      expect(way.at(-1)).toMatchObject({ x: 60, y: 165 });
      const before = way.at(-3)!;
      expect(before.y).toBeGreaterThan(165);
      // The start of its way can be near him: there its body is already.
      expect(farFrom(way.slice(Math.ceil(way.length / 3)), seven)).toBeGreaterThan(150);
    }
    // At an edge, there is only room at the other side.
    const way = wayToPlace({ x: 700, y: -280, ...DOWN }, { x: 650, y: -300 }, 300, 165);
    expect(Math.max(...way.map(({ x }) => x))).toBeLessThan(FIELD.width / 2 + 20);
    // From a high place, it goes straight there.
    const near = wayToPlace({ x: 200, y: 200, ...DOWN }, seven, 0, 165);
    expect(near.length).toBeLessThan(way.length);
  });

  test("the run crosses the whole field in waves. Two sweeps leave free places between them", () => {
    const one = wayOfRun({ x: 100, y: 165, ...DOWN }, -200, 1);
    const xs = one.map(({ x }) => x);
    expect(Math.min(...xs)).toBeLessThan(-FIELD.width / 2);
    expect(Math.max(...xs)).toBeGreaterThan(FIELD.width / 2);
    const two = wayOfRun({ x: 100, y: 165, ...DOWN }, -200, 2);
    expect(two.length).toBeGreaterThan(one.length * 1.5);
    // Seven has a free place near the height of the run, with room for the body and for him.
    const places = Array.from({ length: 60 }, (_, index) => ({ x: index * 25 - 740, y: -200 }));
    const inField = two.filter(({ x }) => Math.abs(x) < FIELD.width / 2);
    expect(Math.max(...places.map((place) => farFrom(inField, place)))).toBeGreaterThan(75);
  });

  test("the ring has its gap at a side with room in the field, also for Seven in a corner", () => {
    const length = bodyLength(CENTIPEDE.body.most);
    for (const seven of [
      { x: 0, y: -250 },
      { x: 740, y: -400 },
      { x: -740, y: -400 },
      { x: 700, y: 0 },
    ]) {
      const ring = ringAround({ x: 100, y: 165 }, seven, length);
      const out = {
        x: seven.x + Math.cos(ring.gap) * (ring.radius + 100),
        y: seven.y + Math.sin(ring.gap) * (ring.radius + 100),
      };
      expect(Math.abs(out.x)).toBeLessThan(FIELD.width / 2);
      expect(Math.abs(out.y)).toBeLessThan(FIELD.height / 2);
      // Not at the top, where Seven could not shoot at its head.
      expect(Math.sin(ring.gap)).toBeLessThan(0.4);
      const way = wayAroundRing({ x: 100, y: 165, ...DOWN }, ring, length);
      const head = way.at(-1)!;
      expect(head.x).toBeCloseTo(seven.x + Math.cos(ring.angle) * ring.radius, 3);
      // It runs around Seven, not over him.
      expect(farFrom(way, seven)).toBeGreaterThan(ring.radius - 8);
    }
    // A short body makes a small ring.
    expect(ringRadius(200)).toBe(CENTIPEDE.coil.least);
    expect(ringRadius(2000)).toBe(CENTIPEDE.coil.most);
  });

  test("a tight ring winds as a spiral: its head is inside, its tail outside", () => {
    const middle = { x: 0, y: 0 };
    const points = spiral(middle, { radius: 50, angle: 0, turn: 1, wind: 1 }, 700);
    expect(points.at(-1)).toMatchObject({ x: 50, y: 0 });
    expect(Math.hypot(points[0]!.x, points[0]!.y)).toBeGreaterThan(90);
  });

  test("it digs in, and comes up again: at a burst on the side away from Seven", () => {
    const down = wayDown({ x: 0, y: 165, ...DOWN });
    expect([down[0]!.up, down.at(-1)!.up]).toEqual([1, 0]);
    const mark = { x: 0, y: -250 };
    const out = wayOutToPlace(mark, { x: 60, y: -250 }, 0, 165);
    expect(out[0]!.up).toBeLessThan(0.5);
    expect(out.at(-1)).toMatchObject({ x: 0, y: 165, up: 1 });
    expect(Math.min(...out.map(({ x }) => x))).toBeLessThan(-150);
    const other = wayOutToPlace(mark, { x: -60, y: -250 }, 0, 165);
    expect(Math.max(...other.map(({ x }) => x))).toBeGreaterThan(150);
    // The bow of a sea snake: it ends under the leaves again.
    const bow = wayOfBow(mark, { x: 60, y: -250 });
    expect(Math.max(...bow.map(({ up }) => up))).toBe(1);
    expect(bow.at(-1)!.up).toBe(0);
    expect(bow.at(-1)!.x).toBeLessThan(-300);
  });

  test("a burst near an edge of the field does not run over Seven, who fled to the middle", () => {
    const fled = 110;
    for (const x of [-700, -600, -500, 500, 600, 700]) {
      const mark = { x, y: -200 };
      const seven = { x: x - Math.sign(x) * fled, y: -110 };
      for (const points of [wayOutToPlace(mark, seven, 0, 165), wayOfBow(mark, seven)]) {
        const start = points.slice(0, Math.ceil(points.length / 3));
        const near = Math.min(...start.map((at) => Math.hypot(at.x - seven.x, at.y - seven.y)));
        expect(near).toBeGreaterThan(CENTIPEDE.radius + PLAYER_HIT_RADIUS + 20);
      }
      const bow = wayOfBow(mark, seven);
      expect(Math.max(...bow.map((at) => Math.abs(at.x)))).toBeLessThan(FIELD.width / 2 + 120);
    }
  });
});
