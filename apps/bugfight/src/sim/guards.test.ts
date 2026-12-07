import { describe, expect, test } from "vitest";
import { GUARD } from "../content/enemies.ts";
import { WAVES } from "../content/waves.ts";
import { ABOVE_FIELD } from "./enemy-helpers.ts";
import { botKeepOf, simOf } from "./enemy-kinds.ts";
import { FIELD, TICKS_PER_SECOND } from "./field.ts";
import { guardPlaceOf, startGuardAttacks } from "./guards.ts";
import { damageOf } from "./hits.ts";
import { createState, type GameState, type Guard } from "./state.ts";
import { runUntil } from "./testing.ts";

const GROUP = WAVES.guards.guards!;

const guardsOf = (state: GameState): Guard[] =>
  state.enemies.filter((enemy): enemy is Guard => enemy.kind === "guard");

/** A game with the wave of guard ants, all at their places. Nothing can hurt Seven, and no guard rolls on its own. */
function inPlace(): GameState {
  const state = createState(1, WAVES.guards);
  state.player.immortal = true;
  state.attacks.guard.ticks = Infinity;
  runUntil(state, () => guardsOf(state).every((guard) => guard.state === "floating"), 10);
  return state;
}

/** The guard over Seven curls up now. */
function curlNow(state: GameState): Guard {
  state.attacks.guard.ticks = 1;
  startGuardAttacks(state, guardsOf(state));
  const guard = guardsOf(state).find((one) => one.state === "curling");
  if (guard === undefined) throw new Error("No guard curls up.");
  // No other guard curls up on its own.
  state.attacks.guard.ticks = Infinity;
  return guard;
}

describe("the guard ants", () => {
  test("fly in from the top edge, one after the other, and float in a loose row", () => {
    const state = createState(1, WAVES.guards);
    const guards = guardsOf(state);
    expect(guards).toHaveLength(GROUP.count);
    expect(guards.every((guard) => guard.y === ABOVE_FIELD)).toBe(true);
    const placed = inPlace();
    for (const guard of guardsOf(placed)) {
      const place = guardPlaceOf(GROUP, guard, placed.tick - 1);
      expect(guard.x).toBeCloseTo(place.x, 5);
      expect(guard.y).toBeCloseTo(place.y, 5);
    }
  });

  test("wear armor: it takes most of the force of a hit, with sparks", () => {
    const [guard] = guardsOf(inPlace());
    expect(damageOf(guard!, "stone", 10)).toBeCloseTo(10 * GUARD.armor);
    expect(simOf("guard").sparks?.(guard!)).toBe(true);
    expect(simOf("guard").harmless?.(guard!)).toBe(false);
  });

  test("the guard nearest over Seven curls up and glints: as a ball, nothing hurts it, and the bot keeps away", () => {
    const state = inPlace();
    state.player.x = guardsOf(state)[2]!.x;
    const guard = curlNow(state);
    expect(guard.slot).toBe(2);
    expect(damageOf(guard, "stone", 10)).toBe(0);
    expect(simOf("guard").gasProof?.(guard)).toBe(true);
    expect(simOf("guard").silkProof?.(guard)).toBe(true);
    expect(simOf("guard").botIgnores?.(guard)).toBe(true);
    expect(botKeepOf(guard)).toBeGreaterThan(GUARD.ballRadius);
  });

  test("rolls at Seven as a ball, and bounces off the edges of the field", () => {
    const state = inPlace();
    const guard = curlNow(state);
    runUntil(state, () => guard.state === "rolling");
    // At Seven: down.
    expect(guard.speedY).toBeLessThan(0);
    expect(Math.hypot(guard.speedX, guard.speedY)).toBeCloseTo(GUARD.rollSpeed);
    const signs = new Set<string>();
    runUntil(state, () => {
      signs.add(`${String(Math.sign(guard.speedX))},${String(Math.sign(guard.speedY))}`);
      expect(Math.abs(guard.x)).toBeLessThanOrEqual(FIELD.width / 2 - GUARD.ballRadius + 0.001);
      expect(Math.abs(guard.y)).toBeLessThanOrEqual(FIELD.height / 2 - GUARD.ballRadius + 0.001);
      return guard.state !== "rolling";
    });
    // It bounced: its direction changed.
    expect(signs.size).toBeGreaterThan(1);
  });

  test("after its roll it is dazed: its armor is open and its body does not hurt Seven; then it flies back, and hurts again", () => {
    const state = inPlace();
    const guard = curlNow(state);
    const start = state.tick;
    runUntil(state, () => guard.state === "dazed");
    expect((state.tick - start) / TICKS_PER_SECOND).toBeCloseTo(
      GUARD.curlSeconds + GUARD.rollSeconds,
      1,
    );
    expect(damageOf(guard, "stone", 10)).toBe(10);
    expect(simOf("guard").sparks?.(guard)).toBe(false);
    expect(simOf("guard").harmless?.(guard)).toBe(true);
    runUntil(state, () => guard.state === "returning");
    expect(simOf("guard").harmless?.(guard)).toBe(true);
    // After a short time on its way back, its body hurts Seven again. The way back takes its time.
    const back = state.tick;
    runUntil(state, () => simOf("guard").harmless?.(guard) === false);
    expect((state.tick - back) / TICKS_PER_SECOND).toBeCloseTo(GUARD.returnHarmlessSeconds, 1);
    expect(guard.state).toBe("returning");
    runUntil(state, () => guard.state === "floating");
    expect((state.tick - back) / TICKS_PER_SECOND).toBeCloseTo(GUARD.returnSeconds, 1);
    const place = guardPlaceOf(GROUP, guard, state.tick - 1);
    expect(guard.x).toBeCloseTo(place.x, 5);
  });

  test("at most two roll at the same time", () => {
    const state = inPlace();
    curlNow(state);
    curlNow(state);
    state.attacks.guard.ticks = 1;
    startGuardAttacks(state, guardsOf(state));
    expect(guardsOf(state).filter((guard) => guard.state === "curling")).toHaveLength(
      GUARD.mostRolling,
    );
  });
});
