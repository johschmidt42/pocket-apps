import { describe, expect, test } from "vitest";
import { ROACH_COURT as COURT } from "../content/roachking.ts";
import { ticksOf } from "./enemy-helpers.ts";
import { isLootless } from "./enemy-kinds.ts";
import { isCourtHarmless, peekPart } from "./roachking-court.ts";
import { atAttack, countOf, strutting } from "./roachking-testing.ts";
import type { Cockroach, GameState } from "./state.ts";
import { runUntil } from "./testing.ts";

const courtOf = (state: GameState): Cockroach[] =>
  state.enemies.filter((enemy): enemy is Cockroach => enemy.kind === "cockroach");

describe("the court of the Cockroach King", () => {
  test("a file looks out of its pipe, marches down the field, and is gone. It drops nothing", () => {
    const { state } = atAttack(1, "parade");
    runUntil(state, () => courtOf(state).some((roach) => roach.state === "peeking"), 2);
    const first = courtOf(state)[0]!;
    expect(isCourtHarmless(first)).toBe(true);
    expect(isLootless(first)).toBe(true);
    expect(peekPart(first)).toBeLessThan(0.1);
    runUntil(state, () => first.state === "marching", 2);
    expect(peekPart(first)).toBe(1);
    expect(isCourtHarmless(first)).toBe(false);
    runUntil(state, () => courtOf(state).length === 0, 8);
  });

  test("a stampede runs from both sides", () => {
    const { state } = atAttack(3, "stampede");
    runUntil(state, () => courtOf(state).length > 0, 2);
    expect(new Set(courtOf(state).map(({ aimX }) => Math.sign(aimX))).size).toBe(2);
    expect(courtOf(state)).toHaveLength(COURT.rows.length * COURT.inRow);
  });

  test("in the light, they all run out of the field and hurt nobody", () => {
    const { state } = atAttack(1, "parade");
    runUntil(state, () => courtOf(state).filter((r) => r.state === "marching").length > 4, 4);
    state.lamps[0]!.flareTicks = ticksOf(6);
    state.lamps[0]!.shine = 1;
    const events = runUntil(
      state,
      () =>
        courtOf(state).every(
          (roach) => isCourtHarmless(roach) || roach.state === "waiting" || roach.duty !== "file",
        ),
      1,
    );
    expect(countOf(events, "cockroach-panic")).toBeGreaterThan(0);
  });

  test("the servant runs to the ball, pulls it, and runs away", () => {
    const { state } = strutting(1);
    state.lamps[0]!.flareTicks = ticksOf(20);
    const seen = new Set<string>();
    runUntil(
      state,
      () => {
        for (const roach of courtOf(state)) {
          seen.add(roach.state);
          expect(isCourtHarmless(roach)).toBe(true);
        }
        return seen.has("leaving") && courtOf(state).length === 0;
      },
      10,
    );
    expect([...seen]).toEqual(["peeking", "fetching", "pulling", "leaving"]);
  });
});
