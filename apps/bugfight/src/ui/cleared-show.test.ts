import { describe, expect, test } from "vitest";
import type { LevelResult } from "../game/game.ts";
import { countAt, foundAt, levelAt, RIBBON_AFTER, showOf } from "./cleared-show.ts";

const RESULT: LevelResult = {
  pollen: 40,
  all: 40,
  noDamage: 8,
  allPollen: 4,
  pouch: 7,
  thistle: 0,
  gained: 52,
  part: null,
};
const NOTHING = { noDamage: 0, allPollen: 0, pouch: 0, thistle: 0 };

describe("the show after a won level", () => {
  test("plays the bonuses one after the other, and is fast", () => {
    const show = showOf(RESULT, false);
    const starts = show.bonuses.map(({ start }) => start ?? Number.NaN);
    expect(show.bonuses.map(({ kind }) => kind)).toEqual(["noDamage", "allPollen", "pouch"]);
    expect(starts).toEqual([...starts].sort((a, b) => a - b));
    // The last word is there after at most 3.5 seconds. Only the confetti still falls.
    expect(show.lid + RIBBON_AFTER).toBeLessThan(3.5);
    expect(show.cues.map(({ at }) => at)).toEqual(
      show.cues.map(({ at }) => at).sort((a, b) => a - b),
    );
  });

  test("keeps the place of a bonus that Seven did not get, but not of the pouch", () => {
    const show = showOf({ ...RESULT, ...NOTHING }, false);
    expect(show.bonuses).toEqual([
      { kind: "noDamage", amount: 0, start: null },
      { kind: "allPollen", amount: 0, start: null },
    ]);
    expect(show.lid).toBeLessThan(1.5);
  });

  test("has no place for all pollen after a boss fight", () => {
    expect(showOf({ ...RESULT, allPollen: 0 }, true).bonuses.map(({ kind }) => kind)).toEqual([
      "noDamage",
      "pouch",
    ]);
  });

  test("is perfect only with no damage and all pollen, and never for a whole part", () => {
    expect(showOf(RESULT, false).perfect).toBe(true);
    expect(showOf({ ...RESULT, allPollen: 0 }, true).perfect).toBe(true);
    expect(showOf({ ...RESULT, noDamage: 0 }, false).perfect).toBe(false);
    expect(showOf({ ...RESULT, pollen: 39, allPollen: 0 }, false).perfect).toBe(false);
    expect(showOf({ ...RESULT, part: "chapter1" }, false).perfect).toBe(false);
  });

  test("counts the found pollen first, then each bonus, up to the sum", () => {
    const show = showOf(RESULT, false);
    expect([foundAt(show, 0), countAt(show, 0), levelAt(show, 0)]).toEqual([0, 0, 0]);
    const [first, second] = show.bonuses.map(({ start }) => start ?? Number.NaN);
    expect(countAt(show, first ?? Number.NaN)).toBe(40);
    expect(countAt(show, (second ?? Number.NaN) + 0.2)).toBe(48);
    expect(countAt(show, show.lid)).toBe(59);
    expect(foundAt(show, show.end)).toBe(40);
  });

  test("fills the jar with the share of the pollen, and never over its rim", () => {
    const half = showOf({ ...RESULT, ...NOTHING, pollen: 20 }, false);
    const all = showOf({ ...RESULT, ...NOTHING }, false);
    const more = showOf(RESULT, false);
    expect(levelAt(half, half.end)).toBeCloseTo(levelAt(all, all.end) / 2);
    expect(levelAt(all, all.end)).toBeLessThan(1);
    expect(levelAt(more, more.end)).toBe(1);
    const empty = showOf({ ...RESULT, ...NOTHING, pollen: 0, all: 0 }, false);
    expect(levelAt(empty, empty.end)).toBe(0);
  });
});
