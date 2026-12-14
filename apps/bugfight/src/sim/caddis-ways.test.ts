import { describe, expect, test } from "vitest";
import { CADDIS as BOSS } from "../content/caddis.ts";
import {
  dartEnd,
  dartWay,
  followPath,
  logWay,
  loopAt,
  loopEnd,
  marbleWay,
  skipWay,
} from "./caddis-ways.ts";
import { FIELD } from "./field.ts";

const HALF = { x: FIELD.width / 2, y: FIELD.height / 2 };
const far = (one: { x: number; y: number }, other: { x: number; y: number }) =>
  Math.hypot(one.x - other.x, one.y - other.y);

describe("the ways in the fight with the Master Builder", () => {
  test("a stone lands on Seven, skips on past him, and never leaves the field", () => {
    const seven = { x: 60, y: -250 };
    const way = skipWay({ x: 0, y: 200 }, seven);
    expect(Math.min(...way.map((at) => far(at, seven)))).toBeLessThan(0.01);
    expect(way.length).toBeGreaterThan(3);
    for (const at of way) expect(Math.abs(at.y)).toBeLessThan(HALF.y);
    expect(way.length).toBeLessThanOrEqual(BOSS.skip.most);
  });

  test("a button flies past Seven on one side, and comes back on the other side", () => {
    const from = { x: 0, y: 200 };
    const end = loopEnd(from, { x: 0, y: -150 });
    expect(end.y).toBeCloseTo(-150 - BOSS.button.beyond);
    expect(far(loopAt(from, end, 1, 0), from)).toBeLessThan(0.01);
    expect(far(loopAt(from, end, 1, 0.5), end)).toBeLessThan(0.01);
    expect(far(loopAt(from, end, 1, 1), from)).toBeLessThan(0.01);
    const out = loopAt(from, end, 1, 0.25);
    const back = loopAt(from, end, 1, 0.75);
    expect(Math.sign(out.x)).toBe(-Math.sign(back.x));
    expect(Math.abs(out.x)).toBeGreaterThan(80);
  });

  test("the marble bounces off the edges, also when Seven is straight under it", () => {
    const way = marbleWay({ x: 0, y: 200 }, { x: 0, y: -200 });
    expect(way).toHaveLength(BOSS.marble.bounces + 1);
    for (const at of way) {
      const atEdge = Math.abs(at.x) > HALF.x - 40 || Math.abs(at.y) > HALF.y - 40;
      expect(atEdge).toBe(true);
    }
    expect(Math.abs(way[0]!.x)).toBeGreaterThan(50);
    // At its own height, and to the left and up, it finds a way too.
    expect(marbleWay({ x: 100, y: 0 }, { x: -300, y: 0 })[0]!.x).toBeLessThan(0);
    expect(marbleWay({ x: 0, y: -200 }, { x: 300, y: 0 })[0]!.y).toBeGreaterThan(-200);
  });

  test("the log rolls through the column of Seven, and not steeper than its lean", () => {
    const from = { x: 0, y: 190 };
    const way = logWay(from, { x: 100, y: -250 }, 2, 190, [0, 0]);
    const [down, up] = way;
    const part = (190 + 250) / (190 - down!.y);
    expect(from.x + (down!.x - from.x) * part).toBeCloseTo(100);
    expect(up!.y).toBe(190);
    const steep = logWay(from, { x: 780, y: -250 }, 1, 190, [])[0]!;
    expect(steep.x / (190 - steep.y)).toBeCloseTo(Math.tan(BOSS.log.lean));
  });

  test("a dart waves to both sides of its line and ends past Seven", () => {
    const from = { x: 0, y: 250 };
    const end = dartEnd(from, { x: 0, y: -100 }, false);
    expect(end.y).toBeLessThan(-100);
    const way = dartWay(from, end, 1);
    expect(Math.min(...way.map(({ x }) => x))).toBeLessThan(-40);
    expect(Math.max(...way.map(({ x }) => x))).toBeGreaterThan(40);
    expect(far(way.at(-1)!, end)).toBeLessThan(0.01);
    expect(dartEnd({ x: 0, y: -300 }, { x: 0, y: 0 }, true).y).toBeGreaterThan(150);
  });

  test("a follower goes on round a corner in one step, and stops at the end of its way", () => {
    const follower = {
      ...{ x: 0, y: 0, leg: 0 },
      path: [
        { x: 10, y: 0 },
        { x: 10, y: 10 },
      ],
    };
    expect(followPath(follower, 15)).toHaveLength(1);
    expect(follower).toMatchObject({ x: 10, y: 5, leg: 1 });
    expect(followPath(follower, 100)).toHaveLength(1);
    expect(follower).toMatchObject({ x: 10, y: 10, leg: 2 });
  });
});
