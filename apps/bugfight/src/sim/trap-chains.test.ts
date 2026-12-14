import { describe, expect, test } from "vitest";
import { floorOf, MOUSETRAPS } from "../content/mousetraps.ts";
import {
  cellPlace,
  isOpen,
  openTraps,
  predictChain,
  throwsOf,
  towardAfter,
  turned,
  wayOf,
} from "./trap-chains.ts";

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

  test("each kind throws in its own directions", () => {
    expect(throwsOf("single", 6)).toEqual([6]);
    expect(throwsOf("lid", 8)).toEqual([8]);
    expect(throwsOf("twin", 2)).toEqual([3, 1]);
    expect(throwsOf("rat", 8)).toEqual([4, 8, 6]);
    expect(throwsOf("giant", 8)).toHaveLength(8);
  });

  test("only a lid turns with the time", () => {
    const { lidSeconds } = MOUSETRAPS;
    expect(towardAfter({ kind: "lid", toward: 8 }, -1)).toBe(8);
    expect(towardAfter({ kind: "lid", toward: 8 }, lidSeconds * 1.5)).toBe(6);
    expect(towardAfter({ kind: "lid", toward: 8 }, lidSeconds * 4.5)).toBe(8);
    expect(towardAfter({ kind: "single", toward: 8 }, lidSeconds * 1.5)).toBe(8);
  });

  test("a trap with open jaws lies, rattles or hops", () => {
    const phases = ["falling", "lying", "rattling", "hopping", "snapped", "spent"] as const;
    expect(phases.filter((phase) => isOpen({ phase }))).toEqual(["lying", "rattling", "hopping"]);
  });
});

describe("the chain that a shot sets off", () => {
  test("goes from trap to trap, one after the other", () => {
    const chain = predictChain(floorOf("s6 .. s2", ".. .. s4", "s8 .. .."), 0);
    expect(chain.map(({ trap }) => trap)).toEqual([0, 1, 2]);
    const times = chain.map(({ at }) => at);
    expect(times).toEqual(times.toSorted((one, other) => one - other));
    expect(times[0]).toBe(0);
  });

  test("a jar stops it", () => {
    expect(predictChain(floorOf("s6 jj s6"), 0)).toHaveLength(1);
  });

  test("a trap that two baits reach snaps once, and the second bait flies on", () => {
    // Both nuts of the first twin come to traps that throw to the same one.
    const picture = floorOf(".. t2 .. ..", "s6 .. s4 s8", ".. .. .. ..");
    const chain = predictChain(picture, 0).map(({ trap }) => trap);
    expect(chain).toContain(1);
    expect(chain).toContain(2);
    expect(new Set(chain).size).toBe(chain.length);
  });

  test("a lid throws where it points at this time", () => {
    const picture = floorOf("s8 .. s8", "l8 .. s8");
    const lid = picture.traps.findIndex(({ kind }) => kind === "lid");
    expect(predictChain(picture, lid, 0).map(({ trap }) => trap)).toContain(0);
    expect(predictChain(picture, lid, MOUSETRAPS.lidSeconds).map(({ trap }) => trap)).toContain(3);
  });

  test("a stone from below reaches only what has nothing under it", () => {
    expect(openTraps(floorOf("s6 s6 s6", "s6 jj .."))).toEqual([2, 3]);
  });
});
