import { describe, expect, test } from "vitest";
import { KAMIKAZE } from "../content/enemies.ts";
import { WAVES } from "../content/waves.ts";
import { lineOf, simOf } from "./enemy-kinds.ts";
import { TICKS_PER_SECOND } from "./field.ts";
import { hurt } from "./hits.ts";
import { NO_INPUT } from "./input.ts";
import { isAttacking, startKamikazeAttacks } from "./kamikazes.ts";
import { createState, type GameState, type Kamikaze } from "./state.ts";
import { step } from "./step.ts";
import { runUntil } from "./testing.ts";

const antsOf = (state: GameState): Kamikaze[] =>
  state.enemies.filter((enemy): enemy is Kamikaze => enemy.kind === "kamikaze");

/** A game with the wave of kamikaze ants, all at their places. Nothing can hurt Seven, and no ant dives on its own. */
function inPlace(): GameState {
  const state = createState(1, WAVES.kamikazes);
  state.player.immortal = true;
  state.attacks.kamikaze.ticks = Infinity;
  runUntil(state, () => antsOf(state).every((ant) => ant.state === "formation"), 20);
  return state;
}

/** The kamikaze ant over Seven swells now. */
function swellNow(state: GameState): Kamikaze {
  state.attacks.kamikaze.ticks = 1;
  startKamikazeAttacks(state, antsOf(state));
  const ant = antsOf(state).find((one) => one.state === "swelling");
  if (ant === undefined) throw new Error("No kamikaze ant swells.");
  state.attacks.kamikaze.ticks = Infinity;
  return ant;
}

describe("the kamikaze ants", () => {
  test("fly in as a block of 18 and take their places", () => {
    const state = inPlace();
    expect(antsOf(state)).toHaveLength(18);
    expect(state.drops).toHaveLength(0);
  });

  test("the one nearest over Seven swells, then dives at him, and its way bends after him", () => {
    const state = inPlace();
    state.player.x = 250;
    const ant = swellNow(state);
    const nearest = Math.min(...antsOf(state).map((one) => Math.abs(one.x - 250)));
    expect(Math.abs(ant.x - 250)).toBeCloseTo(nearest, 5);
    expect(isAttacking(ant)).toBe(true);
    runUntil(state, () => ant.state === "diving", KAMIKAZE.swellSeconds + 0.1);
    // Its first heading is at Seven.
    const toward = Math.atan2(state.player.y - ant.y, state.player.x - ant.x);
    expect(Math.atan2(ant.speedY, ant.speedX)).toBeCloseTo(toward, 1);
    expect(simOf("kamikaze").inLine?.(ant)).not.toBeNull();
    // Seven moves: its heading turns after him.
    state.player.x = -250;
    const before = Math.atan2(ant.speedY, ant.speedX);
    for (let tick = 0; tick < 10; tick++) step(state, NO_INPUT);
    expect(Math.atan2(ant.speedY, ant.speedX)).not.toBeCloseTo(before, 2);
  });

  test("near Seven, it bursts in a ring of drops, and drops no loot", () => {
    const state = inPlace();
    const ant = swellNow(state);
    runUntil(
      state,
      () => !state.enemies.includes(ant),
      KAMIKAZE.swellSeconds + KAMIKAZE.diveSeconds,
    );
    expect(Math.hypot(ant.x - state.player.x, ant.y - state.player.y)).toBeLessThan(
      KAMIKAZE.burstDistance + 20,
    );
    expect(state.drops).toHaveLength(KAMIKAZE.ring.drops);
    expect(state.loot).toHaveLength(0);
    for (const drop of state.drops) {
      expect(Math.hypot(drop.speedX, drop.speedY)).toBeCloseTo(KAMIKAZE.ring.speed, 5);
    }
  });

  test("a shot one bursts too, where it is", () => {
    const state = inPlace();
    const ant = antsOf(state)[0]!;
    expect(hurt(state, ant, 100, [])).toBe(true);
    expect(state.drops).toHaveLength(KAMIKAZE.ring.drops);
    expect(state.drops.every((drop) => drop.x === ant.x && drop.y === ant.y)).toBe(true);
  });

  test("in the gas it dies with no burst: the gas stifles its poison", () => {
    const state = inPlace();
    const ant = antsOf(state)[0]!;
    ant.gasTicks = 5;
    expect(hurt(state, ant, 100, [])).toBe(true);
    expect(state.drops).toHaveLength(0);
  });

  test("at most two swell or dive at the same time", () => {
    const state = inPlace();
    swellNow(state);
    swellNow(state);
    state.attacks.kamikaze.ticks = 1;
    startKamikazeAttacks(state, antsOf(state));
    expect(antsOf(state).filter(isAttacking)).toHaveLength(KAMIKAZE.mostAttacking);
  });

  test("a dive that misses Seven ends in a burst out of his way", () => {
    const state = inPlace();
    const ant = swellNow(state);
    runUntil(state, () => ant.state === "diving", KAMIKAZE.swellSeconds + 0.1);
    // Seven flies away fast: the ant cannot turn enough, and its dive ends.
    for (let tick = 0; tick < KAMIKAZE.diveSeconds * TICKS_PER_SECOND + 2; tick++) {
      state.player.x = (tick % 120 < 60 ? 1 : -1) * 700;
      step(state, NO_INPUT);
    }
    expect(state.enemies.includes(ant)).toBe(false);
  });

  test("give the bot no line to step out of in a dive: the dive bends after Seven, and the bot shoots it", () => {
    const state = inPlace();
    const ant = swellNow(state);
    runUntil(state, () => ant.state === "diving", KAMIKAZE.swellSeconds + 0.1);
    expect(lineOf(ant)).toBeNull();
  });
});
