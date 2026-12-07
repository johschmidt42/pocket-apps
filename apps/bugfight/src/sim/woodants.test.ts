import { describe, expect, test } from "vitest";
import { WOODANT } from "../content/enemies.ts";
import { WAVES } from "../content/waves.ts";
import { TICKS_PER_SECOND } from "./field.ts";
import { NO_INPUT } from "./input.ts";
import { createState, type GameState, type WoodAnt } from "./state.ts";
import { step } from "./step.ts";
import { runUntil } from "./testing.ts";
import { isSpraying, startWoodAntAttacks } from "./woodants.ts";

const antsOf = (state: GameState): WoodAnt[] =>
  state.enemies.filter((enemy): enemy is WoodAnt => enemy.kind === "woodant");

/** A game with the wave of wood ants, all at their places. Nothing can hurt Seven, and no ant aims on its own. */
function inPlace(): GameState {
  const state = createState(1, WAVES.woodants);
  state.player.immortal = true;
  state.attacks.woodant.ticks = Infinity;
  runUntil(state, () => antsOf(state).every((ant) => ant.state === "formation"), 20);
  return state;
}

/** The wood ant over Seven aims now. */
function aimNow(state: GameState): WoodAnt {
  state.attacks.woodant.ticks = 1;
  startWoodAntAttacks(state, antsOf(state));
  const ant = antsOf(state).find((one) => one.state === "aiming");
  if (ant === undefined) throw new Error("No wood ant aims.");
  state.attacks.woodant.ticks = Infinity;
  return ant;
}

describe("the wood ants", () => {
  test("fly in as a block of 24 and take their places; they do not spit on their own", () => {
    const state = inPlace();
    expect(antsOf(state)).toHaveLength(24);
    for (let tick = 0; tick < 10 * TICKS_PER_SECOND; tick++) step(state, NO_INPUT);
    expect(state.drops).toHaveLength(0);
  });

  test("the one nearest over Seven aims at him, follows him, then sprays a fan of five drops at him", () => {
    const state = inPlace();
    state.player.x = 300;
    const ant = aimNow(state);
    const nearest = Math.min(...antsOf(state).map((one) => Math.abs(one.x - 300)));
    expect(Math.abs(ant.x - 300)).toBeCloseTo(nearest, 5);
    expect(isSpraying(ant)).toBe(true);
    // Seven moves while it aims: it follows him.
    state.player.x = 100;
    runUntil(state, () => ant.state === "spraying", WOODANT.aimSeconds + 0.1);
    expect(ant.aimX).toBe(100);
    runUntil(state, () => state.drops.length > 0, WOODANT.spraySeconds);
    expect(state.drops).toHaveLength(WOODANT.fan.drops);
    // The middle drop flies at Seven, the others spread to the sides.
    const angles = state.drops.map((drop) => Math.atan2(drop.speedY, drop.speedX));
    const toward = Math.atan2(state.player.y - state.drops[0]!.y, 100 - ant.x);
    expect(angles[2]).toBeCloseTo(toward, 2);
    expect(angles[4]! - angles[0]!).toBeCloseTo(WOODANT.fan.spread, 5);
    for (const drop of state.drops) {
      expect(Math.hypot(drop.speedX, drop.speedY)).toBeCloseTo(WOODANT.fan.speed, 5);
    }
    runUntil(state, () => ant.state === "formation", WOODANT.spraySeconds);
    expect(isSpraying(ant)).toBe(false);
  });

  test("at most two aim or spray at the same time; then the next one waits", () => {
    const state = inPlace();
    aimNow(state);
    aimNow(state);
    state.attacks.woodant.ticks = 1;
    startWoodAntAttacks(state, antsOf(state));
    expect(antsOf(state).filter(isSpraying)).toHaveLength(WOODANT.mostSpraying);
    expect(state.attacks.woodant.ticks).toBeGreaterThan(0);
  });

  test("the first fan comes after a time, then one fan after the other", () => {
    const state = createState(1, WAVES.woodants);
    state.player.immortal = true;
    runUntil(state, () => antsOf(state).some(isSpraying), 20);
    const first = state.tick;
    runUntil(state, () => antsOf(state).filter(isSpraying).length === 0, 5);
    runUntil(state, () => antsOf(state).some(isSpraying), 5);
    expect(state.tick - first).toBeGreaterThan(0);
  });
});
