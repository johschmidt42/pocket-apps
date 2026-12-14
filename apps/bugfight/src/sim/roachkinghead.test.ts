import { describe, expect, test } from "vitest";
import { ROACH_KING as BOSS, ROACH_KING_HEAD as HEAD } from "../content/roachking.ts";
import { ticksOf } from "./enemy-helpers.ts";
import { hurt } from "./hits.ts";
import { confusionPart, hopHeight, isHeadAway, roachHeadDamage } from "./roachkinghead.ts";
import { atAttack, countOf, strutting } from "./roachking-testing.ts";
import { runUntil } from "./testing.ts";

describe("the head of the Cockroach King", () => {
  test("it hops from place to place, not near Seven and not behind the lamp", () => {
    const { state, head } = strutting(2);
    const heights = new Set<boolean>();
    const places = new Set<number>();
    const events = runUntil(state, () => {
      heights.add(hopHeight(head) > 0.5);
      places.add(Math.round(head.x));
      expect(head.y).toBeLessThanOrEqual(HEAD.highest);
      expect(Math.hypot(head.x - state.player.x, head.y - state.player.y)).toBeGreaterThan(200);
      return places.size > 60;
    });
    expect(heights.size).toBe(2);
    expect(countOf(events, "roachking-stilt")).toBeGreaterThan(0);
  });

  test("a hit on it costs the king life, but nothing can hurt it on his neck or in the air", () => {
    const { state, boss, head } = strutting(2);
    const { hitPoints } = boss;
    hurt(state, head, 100, []);
    expect(boss.hitPoints).toBeCloseTo(hitPoints - 100);
    expect(roachHeadDamage(head, 10)).toBeCloseTo(10 * BOSS.damage.head);
    expect(head.hitPoints).toBe(HEAD.hitPoints);
    expect(roachHeadDamage({ ...head, state: "blinded" }, 10)).toBeCloseTo(
      10 * BOSS.damage.blinded,
    );
    for (const away of ["waiting", "popping", "returning"] as const) {
      expect(isHeadAway({ ...head, state: away })).toBe(true);
      expect(roachHeadDamage({ ...head, state: away }, 10)).toBe(0);
    }
  });

  test("much fire on it while it points: its order is wrong, and the body runs against the boiler", () => {
    const { state, boss, head } = atAttack(2, "charge");
    const events = runUntil(
      state,
      () => {
        if (head.state === "pointing") hurt(state, head, 1, []);
        return boss.state === "dizzy";
      },
      5,
    );
    expect(countOf(events, "roachking-confused")).toBe(1);
    expect(countOf(events, "roachking-boiler")).toBe(1);
    expect(confusionPart({ ...head, state: "confused" })).toBe(1);
    // The wrong order is over when the body is not dizzy any more.
    expect(boss.wrong).toBe(true);
    runUntil(state, () => boss.state !== "dizzy", 5);
    expect(boss.wrong).toBe(false);
    // After that it is wary: the same fire does not work for the next order.
    expect(boss.wary).toBe(true);
    boss.count = 0;
    boss.attackTicks = 1;
    runUntil(state, () => boss.state === "pawing", 5);
    const next = runUntil(
      state,
      () => {
        if (head.state === "pointing") hurt(state, head, 1, []);
        return boss.state === "charging";
      },
      5,
    );
    expect(countOf(next, "roachking-confused")).toBe(0);
    expect(boss.wrong).toBe(false);
  });

  test("in his cry at the start of phase 2, a hit on the head costs no life, and the head stays off", () => {
    const { state, boss, head } = strutting(2);
    boss.state = "raging";
    const { hitPoints } = boss;
    hurt(state, head, 100, []);
    expect(boss.hitPoints).toBe(hitPoints);
    expect(isHeadAway(head)).toBe(false);
  });

  test("the mark of its order follows Seven, then it is fixed", () => {
    const { state, boss, head } = atAttack(2, "charge");
    const { seconds, lockSeconds } = BOSS.order;
    state.player.x = 120;
    runUntil(state, () => head.stateTicks === ticksOf(seconds - lockSeconds) - 1, 2);
    expect(head.markX).toBeCloseTo(120);
    runUntil(state, () => head.stateTicks > ticksOf(seconds - lockSeconds) + 1, 2);
    state.player.x = -300;
    runUntil(state, () => boss.state === "charging", 2);
    expect(head.markX).toBeCloseTo(120);
  });

  test("the last hit points of the king are in his body", () => {
    const { state, boss, head } = strutting(2);
    hurt(state, head, 1e5, []);
    expect(boss.hitPoints).toBeGreaterThan(0);
    expect(boss.state).toBe("raging");
    expect(head.state).toBe("returning");
    runUntil(state, () => head.state === "waiting", 3);
  });
});
