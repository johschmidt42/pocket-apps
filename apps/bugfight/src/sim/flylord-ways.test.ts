import { describe, expect, test } from "vitest";
import { FLYLORD as BOSS } from "../content/flylord.ts";
import { BOSS_WAVES } from "../content/waves.ts";
import { dashWay, followWay, isWayOver, rollWay, wallOf, waysLeft } from "./flylord-ways.ts";
import { flylordOf } from "./flylord.ts";
import { createState } from "./state.ts";

function fight(seed: number, x: number, y: number) {
  const state = createState(seed, BOSS_WAVES.flylord);
  Object.assign(state.player, { x, y });
  const boss = flylordOf(state)!;
  Object.assign(boss, { x: 0, y: 205 });
  return { state, boss };
}

const SEEDS = [1, 2, 3, 4, 5, 6];

describe("the ways of the Lord of the Flies", () => {
  test("he rolls to the wall far from Seven first, then past his place, and back to his line", () => {
    for (const seed of SEEDS) {
      const { state, boss } = fight(seed, 200, -200);
      const [first, second, ...rest] = rollWay(state, boss, 2, 100, 205);
      expect(first!.x).toBe(-wallOf(100));
      expect(second!.x).toBe(wallOf(100));
      const part = (200 - first!.x) / (second!.x - first!.x);
      const past = first!.y + (second!.y - first!.y) * part;
      expect(Math.abs(past + 200)).toBeLessThanOrEqual(BOSS.roll.spread + 40);
      expect(rest).toEqual([{ x: -250, y: 205 }]);
    }
    const { state, boss } = fight(1, -200, -200);
    expect(rollWay(state, boss, 1, 100, 205)[0]!.x).toBe(wallOf(100));
  });

  test("the first line of his dash goes through Seven, and the corners stay in the field", () => {
    for (const seed of SEEDS) {
      const { state, boss } = fight(seed, 120, -150);
      const way = dashWay(state, boss, 6, 205);
      expect(way).toHaveLength(7);
      const { x, y } = way[0]!;
      // The cross product of the line and the way to Seven: 0 if he is on the line.
      expect((x * (-150 - 205) - (y - 205) * 120) / Math.hypot(x, y - 205)).toBeCloseTo(0);
      way.slice(0, -1).forEach((corner) => {
        expect(Math.abs(corner.x)).toBeLessThanOrEqual(710);
        expect(corner.y).toBeGreaterThanOrEqual(BOSS.dash.lowest);
        expect(corner.y).toBeLessThanOrEqual(BOSS.dash.highest);
      });
    }
  });

  test("he follows his way from corner to corner, up to its end", () => {
    const { boss } = fight(1, 0, -200);
    boss.path = [
      { x: 30, y: 205 },
      { x: 30, y: 180 },
    ];
    expect(waysLeft(boss)).toEqual([
      { from: { x: 0, y: 205 }, to: { x: 30, y: 205 } },
      { from: { x: 30, y: 205 }, to: { x: 30, y: 180 } },
    ]);
    expect(followWay(boss, 1200)).toBe(false);
    expect(boss.x).toBeCloseTo(10);
    expect([1, 2].map(() => followWay(boss, 1200))).toEqual([false, true]);
    expect(isWayOver(boss)).toBe(false);
    expect(followWay(boss, 6000)).toBe(true);
    expect(isWayOver(boss)).toBe(true);
    expect(followWay(boss, 6000)).toBe(false);
    expect(waysLeft(boss)).toEqual([]);
  });
});
