import { turned } from "./curves.ts";
import { describe, expect, test } from "vitest";
import { PEARL } from "../content/pearl.ts";
import {
  bounced,
  EDGE,
  landingAt,
  offBack,
  steepened,
  touchOf,
  touchOnWay,
  type RoundBox,
} from "./pearl-physics.ts";

const BOX: RoundBox = { x: 0, y: 0, halfX: 30, halfY: 10, round: 20 };
const R = PEARL.ball.radius;

describe("a touch of the pearl", () => {
  test("has the direction out of a flat side, and a slant at a round corner", () => {
    expect(touchOf({ x: 10, y: 30 + R + 1 }, R, BOX)).toBeNull();
    expect(touchOf({ x: 10, y: 30 + R - 2 }, R, BOX)).toEqual({ depth: 2, out: { x: 0, y: 1 } });
    const corner = touchOf({ x: 30 + 25, y: 10 + 25 }, R, BOX);
    expect(corner?.out.x).toBeCloseTo(Math.SQRT1_2);
    expect(corner?.out.y).toBeCloseTo(Math.SQRT1_2);
    // Right in the middle, the way is up.
    expect(touchOf(BOX, R, BOX)?.out).toEqual({ x: 0, y: 1 });
  });

  test("counts on the whole way of both: a fast mouse does not jump over the pearl", () => {
    const pearl = { x: 0, y: 40 };
    const now = { ...BOX, x: 400 };
    expect(touchOf(pearl, R, now)).toBeNull();
    expect(touchOnWay(pearl, pearl, R, now, { x: -400, y: 0 })).not.toBeNull();
    expect(touchOnWay(pearl, pearl, R, { ...now, y: -300 }, { x: -400, y: -300 })).toBeNull();
  });
});

describe("the way of the pearl", () => {
  test("is a mirror of the old one, and a pearl that flies away keeps it", () => {
    expect(bounced({ x: 100, y: -200 }, { x: 0, y: 1 })).toEqual({ x: 100, y: 200 });
    const away = { x: 100, y: 200 };
    expect(bounced(away, { x: 0, y: 1 })).toBe(away);
  });

  test("is never flat for long", () => {
    const steep = { x: 200, y: -300 };
    expect(steepened(steep)).toBe(steep);
    const flat = steepened({ x: -500, y: 1 });
    expect(Math.hypot(flat.x, flat.y)).toBeCloseTo(500, 0);
    expect(flat.y).toBeCloseTo(500 * PEARL.ball.steep, 0);
    expect(flat.x).toBeLessThan(0);
    expect(steepened({ x: 500, y: -1 }).y).toBeLessThan(0);
    expect(steepened({ x: 0, y: 0 })).toEqual({ x: 0, y: 0 });
  });

  test("turns", () => {
    const up = turned({ x: 100, y: 0 }, Math.PI / 2);
    expect(up.x).toBeCloseTo(0);
    expect(up.y).toBeCloseTo(100);
  });

  test("is flatter, the farther out Seven catches it", () => {
    const down = { x: 0, y: -400 };
    const ways = [-1, -0.5, 0, 0.5, 1].map((offset) => offBack(offset, down, 400));
    for (const way of ways) expect(Math.hypot(way.x, way.y)).toBeCloseTo(400);
    expect(ways[2]?.x).toBeCloseTo(0);
    expect(ways[0]?.x).toBeCloseTo(-(ways[4]?.x ?? 0));
    const heights = ways.map(({ y }) => y);
    expect(heights[0]).toBeLessThan(heights[1] ?? 0);
    expect(heights[1]).toBeLessThan(heights[2] ?? 0);
    // Also at his edge, it flies up.
    expect(Math.min(...heights)).toBeGreaterThan(150);
    // A little of the old way stays.
    expect(offBack(0, { x: 300, y: -300 }, 400).x).toBeGreaterThan(30);
  });
});

describe("the place where the pearl lands", () => {
  test("is known early, also after a bounce off the side", () => {
    expect(landingAt({ x: 0, y: 100, speedX: 100, speedY: -200 }, -300)).toEqual({
      x: 200,
      seconds: 2,
    });
    const folded = landingAt({ x: EDGE.side - 50, y: 100, speedX: 100, speedY: -200 }, -300);
    expect(folded?.x).toBeCloseTo(EDGE.side - 150);
    const left = landingAt({ x: -EDGE.side + 50, y: 100, speedX: -100, speedY: -200 }, -300);
    expect(left?.x).toBeCloseTo(-EDGE.side + 150);
  });

  test("is nowhere for a pearl that flies up or is lower already", () => {
    expect(landingAt({ x: 0, y: 100, speedX: 0, speedY: 10 }, -300)).toBeNull();
    expect(landingAt({ x: 0, y: -310, speedX: 0, speedY: -10 }, -300)).toBeNull();
  });
});
