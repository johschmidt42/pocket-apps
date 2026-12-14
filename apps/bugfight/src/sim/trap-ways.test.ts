import { describe, expect, test } from "vitest";
import { MOUSETRAPS } from "../content/mousetraps.ts";
import { cellPlace, columnPlace, isOpen, throwsOf, turned, wayFrom, wayOf } from "./trap-ways.ts";

describe("the places of the traps", () => {
  test("the columns are the same on both sides of the middle", () => {
    expect(columnPlace(4)).toBe(0);
    expect(columnPlace(0)).toBe(-columnPlace(8));
    const { top, high } = MOUSETRAPS.grid;
    expect(cellPlace({ column: 4, row: 1 })).toEqual({ x: 0, y: top - high });
  });
});

describe("the directions of the traps", () => {
  test("a direction turns in eighths of a circle, to both sides", () => {
    expect(turned(8, 1)).toBe(9);
    expect(turned(8, -1)).toBe(7);
    expect(turned(2, 8)).toBe(2);
    expect(turned(8, -10)).toBe(4);
  });

  test("the ways follow the table: a slant goes to the next place of the next row", () => {
    expect(wayOf(6)).toEqual({ x: 1, y: 0 });
    expect(wayOf(2).y).toBe(-1);
    const slant = wayOf(3);
    const from = cellPlace({ column: 2, row: 1 });
    const to = cellPlace({ column: 3, row: 2 });
    expect(slant.x / slant.y).toBeCloseTo((to.x - from.x) / (to.y - from.y));
    expect(Math.hypot(slant.x, slant.y)).toBeCloseTo(1);
  });

  test("each kind throws in its own directions, and a lid throws only while it spins", () => {
    expect(throwsOf("single", 6)).toEqual([6]);
    expect(throwsOf("lid", 8)).toEqual([]);
    expect(throwsOf("twin", 2)).toEqual([3, 1]);
    expect(throwsOf("rat", 8)).toEqual([4, 8, 6]);
    expect(throwsOf("giant", 8)).toHaveLength(8);
  });

  test("a trap on the floor has open jaws until it snaps", () => {
    const open = ["lying", "clicking", "rattling", "hopping"] as const;
    const others = ["falling", "snapped", "spinning", "flying", "spent"] as const;
    expect([...open, ...others].filter((phase) => isOpen({ phase }))).toEqual(open);
  });

  test("the way from a place to itself is up", () => {
    expect(wayFrom({ x: 1, y: 2 }, { x: 1, y: 2 })).toEqual({ x: 0, y: 1 });
    expect(wayFrom({ x: 0, y: 0 }, { x: 30, y: -40 })).toEqual({ x: 0.6, y: -0.8 });
  });
});
