import { describe, expect, test } from "vitest";
import { GLOWWORM } from "../content/enemies.ts";
import { WAVES } from "../content/waves.ts";
import { isLootless } from "./enemy-kinds.ts";
import { FIELD, TICKS_PER_SECOND } from "./field.ts";
import { glowOf, openingOf } from "./glowworms.ts";
import { hurt } from "./hits.ts";
import { NO_INPUT } from "./input.ts";
import { createState, type Firefly, type GameState, type Glowworm } from "./state.ts";
import { step } from "./step.ts";
import { runUntil } from "./testing.ts";

const GROUP = WAVES.glowworms.glowworms!;

const femalesOf = (state: GameState): Glowworm[] =>
  state.enemies.filter((enemy): enemy is Glowworm => enemy.kind === "glowworm");
const malesOf = (state: GameState): Firefly[] =>
  state.enemies.filter((enemy): enemy is Firefly => enemy.kind === "firefly");

/** A game with the females and the swarm. Nothing can hurt Seven. */
function game(): GameState {
  const state = createState(1, WAVES.glowworms);
  state.player.immortal = true;
  return state;
}

/** Runs the game until the first call. Returns the female that called. */
function firstCall(state: GameState): Glowworm {
  runUntil(state, () => femalesOf(state).some((female) => female.state === "calling"));
  return femalesOf(state).find((female) => female.state === "calling")!;
}

describe("the females of the fireflies", () => {
  test("climb up their blades of grass from under the bottom edge, and glow at the tips", () => {
    const state = game();
    expect(femalesOf(state)).toHaveLength(GROUP.count);
    expect(femalesOf(state).every((female) => female.y < -FIELD.height / 2)).toBe(true);
    expect(femalesOf(state).every((female) => glowOf(female, 0) === 0)).toBe(true);
    runUntil(state, () => femalesOf(state).every((female) => female.state === "glowing"));
    expect(femalesOf(state).every((female) => female.y === GROUP.top)).toBe(true);
    const glow = glowOf(femalesOf(state)[0]!, 1);
    expect(glow).toBeGreaterThan(0.2);
    expect(glow).toBeLessThan(0.4);
  });

  test("flash in turn and lure the nearest males: they circle around the female, then go back to the swarm", () => {
    const state = game();
    const female = firstCall(state);
    expect(glowOf(female, 0)).toBe(1);
    const lured = malesOf(state).filter((male) => male.lure === female.id);
    expect(lured).toHaveLength(GLOWWORM.callCount);
    // They are the nearest ones.
    const distance = (male: Firefly) => Math.hypot(male.x - female.x, male.y - female.y);
    const others = malesOf(state).filter((male) => male.lure === null);
    expect(Math.max(...lured.map(distance))).toBeLessThanOrEqual(Math.min(...others.map(distance)));
    // On their circle around her.
    runUntil(state, () => lured.every((male) => male.pull === 1), 2);
    for (const male of lured) {
      expect(distance(male)).toBeLessThan(GLOWWORM.orbitRadius + 1);
      expect(distance(male)).toBeGreaterThan(GLOWWORM.orbitRadius * 0.7 - 1);
    }
    // Her flash ends. The next female calls next.
    runUntil(state, () => female.state === "glowing", GLOWWORM.flashSeconds + 0.1);
    const next = firstCall(state);
    expect(next.slot).toBe(female.slot + 1);
    // After the lure, they go back to the swarm.
    runUntil(
      state,
      () => lured.every((male) => male.lure === null && male.pull === 0),
      GLOWWORM.lureSeconds + 2,
    );
  });

  test("only a female that opens or calls can be hurt: her closed bud catches each hit", () => {
    const state = game();
    runUntil(state, () => femalesOf(state).every((female) => female.state === "glowing"));
    const bud = femalesOf(state)[1]!;
    expect(openingOf(bud)).toBe(0);
    expect(hurt(state, bud, 1000, [])).toBe(false);
    expect(bud.hitPoints).toBe(GLOWWORM.hitPoints);
    const opening = femalesOf(state)[0]!;
    runUntil(state, () => opening.state === "opening");
    runUntil(state, () => openingOf(opening) > 0.5);
    expect(hurt(state, opening, 10, [])).toBe(false);
    expect(opening.hitPoints).toBe(GLOWWORM.hitPoints - 10);
    // Her leaves close at the end of her call.
    runUntil(state, () => opening.state === "calling");
    expect(openingOf(opening)).toBe(1);
    runUntil(state, () => openingOf(opening) < 0.5, GLOWWORM.flashSeconds);
    expect(opening.state).toBe("calling");
  });

  test("the males around a female flash, then spit at Seven together", () => {
    const state = game();
    const female = firstCall(state);
    const lured = malesOf(state).filter((male) => male.lure === female.id);
    // No drop of the rest of the swarm.
    state.enemies = state.enemies.filter(
      (enemy) => enemy.kind !== "firefly" || lured.includes(enemy),
    );
    runUntil(state, () => lured.every((male) => male.flareTicks > 0 && male.pull === 1), 3);
    state.drops = [];
    runUntil(state, () => state.drops.length >= lured.length, 0.6);
    const froms = state.drops.map((drop) => Math.hypot(drop.x - female.x, drop.y - female.y));
    expect(Math.max(...froms)).toBeLessThan(GLOWWORM.orbitRadius * 1.5);
  });

  test("each call brings new males to the free places of the swarm, but not more than at the start", () => {
    const state = game();
    const size = malesOf(state).length;
    runUntil(state, () => malesOf(state).every((male) => male.state === "flying"));
    state.enemies = state.enemies.filter((enemy) => enemy.kind !== "firefly" || enemy.slot > 2);
    expect(malesOf(state)).toHaveLength(size - 3);
    firstCall(state);
    expect(malesOf(state)).toHaveLength(size - 3 + GLOWWORM.callBrings);
    expect(new Set(malesOf(state).map((male) => male.slot)).size).toBe(malesOf(state).length);
    runUntil(state, () => femalesOf(state).every((female) => female.state === "glowing"));
    firstCall(state);
    expect(malesOf(state)).toHaveLength(size);
  });

  test("a called male drops nothing: its female cannot be a source of endless pollen", () => {
    const state = game();
    const first = malesOf(state)[0]!;
    state.enemies = state.enemies.filter((enemy) => enemy.kind !== "firefly");
    firstCall(state);
    expect(malesOf(state)).toHaveLength(GLOWWORM.callBrings);
    expect(malesOf(state).every(isLootless)).toBe(true);
    expect(isLootless(first)).toBe(false);
  });

  test("without a swarm in the wave, a call brings no males", () => {
    const state = createState(1, { glowworms: GROUP });
    state.player.immortal = true;
    firstCall(state);
    expect(malesOf(state)).toHaveLength(0);
  });

  test("a dead female frees her males at once", () => {
    const state = game();
    const female = firstCall(state);
    const lured = malesOf(state).filter((male) => male.lure === female.id);
    expect(hurt(state, female, GLOWWORM.hitPoints, [])).toBe(true);
    state.enemies = state.enemies.filter((enemy) => enemy !== female);
    step(state, NO_INPUT);
    expect(lured.every((male) => male.lure === null)).toBe(true);
  });

  test("a female that is not at her tip lets the next one call, and none calls after the end of the game", () => {
    const state = game();
    runUntil(state, () => femalesOf(state).every((female) => female.state === "glowing"));
    // The first female waits under the bottom edge for good.
    femalesOf(state)[0]!.state = "waiting";
    femalesOf(state)[0]!.delayTicks = Infinity;
    const female = firstCall(state);
    expect(female.slot).toBe(1);
    state.over = "won";
    for (let tick = 0; tick < 10 * TICKS_PER_SECOND; tick++) step(state, NO_INPUT);
    expect(femalesOf(state).every((one) => one.state !== "calling")).toBe(true);
  });
});
