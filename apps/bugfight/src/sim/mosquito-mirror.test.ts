import { describe, expect, test } from "vitest";
import { GIANT_MOSQUITO as BOSS } from "../content/giantmosquito.ts";
import { ticksOf } from "./enemy-helpers.ts";
import { FIELD } from "./field.ts";
import { inPhase } from "./giantmosquito-testing.ts";
import { dancerAt, firstPlaces, nextStep, rowOfMarks, slotX } from "./mosquito-mirror.ts";
import { pushMark } from "./mosquito-stabs.ts";

describe("the dance in the mist", () => {
  test("each step brings each one to its own place, and no step comes twice in a row", () => {
    const { state } = inPhase(4);
    const places = firstPlaces();
    let last = "";
    for (let step = 0; step < 20; step++) {
      nextStep(state, places);
      expect(places.map(({ slot }) => slot).sort((a, b) => a - b)).toEqual([0, 1, 2, 3]);
      const now = places
        .toSorted((a, b) => a.from - b.from)
        .map(({ slot }) => slot)
        .join("");
      expect(now).not.toBe(last);
      last = now;
    }
  });

  test("a dancer flies in an arc from place to place", () => {
    const { boss } = inPhase(4);
    Object.assign(boss, { state: "dancing", stateTicks: 0, place: { slot: 2, from: 0, bow: 1 } });
    dancerAt(boss, boss);
    expect(boss.x).toBeCloseTo(slotX(0));
    boss.stateTicks = ticksOf(BOSS.mirror.swapSeconds / 2);
    dancerAt(boss, boss);
    expect(boss.y).toBeGreaterThan(boss.homeY + 40);
    boss.stateTicks = ticksOf(BOSS.mirror.swapSeconds);
    dancerAt(boss, boss);
    expect(boss).toMatchObject({ x: slotX(2) });
    expect(boss.y).toBeCloseTo(boss.homeY);
  });

  test("the marks are a row with one on Seven, with a way out above and below", () => {
    for (const x of [-700, -200, 0, 350, 740]) {
      const row = rowOfMarks({ x, y: -250 });
      expect(row).toHaveLength(BOSS.mirror.count);
      expect(row.some((mark) => Math.abs(mark.x - x) < 1)).toBe(true);
      for (const mark of row) expect(Math.abs(mark.x)).toBeLessThan(FIELD.width / 2);
    }
  });

  test("over its mark, a dancer waits. Then its needle hits the mark", () => {
    const { boss } = inPhase(4);
    boss.place = { slot: 1, from: 1, bow: 1 };
    boss.state = "posing";
    dancerAt(boss, boss);
    expect(boss.x).toBe(0);
    pushMark(boss, { x: 40, y: -250 }, 1, "dance", 1);
    dancerAt(boss, boss);
    expect(boss.y).toBeGreaterThan(boss.homeY - 5);
    boss.marks[0]!.ticks = boss.marks[0]!.at;
    dancerAt(boss, boss);
    const tip = {
      x: boss.x + boss.aimX * BOSS.stab.reach,
      y: boss.y + boss.aimY * BOSS.stab.reach,
    };
    expect(Math.hypot(tip.x - 40, tip.y + 250)).toBeLessThan(1);
  });
});
