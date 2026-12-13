import { describe, expect, test } from "vitest";
import { FIREFLY } from "../content/enemies.ts";
import { WAVES } from "../content/waves.ts";
import { wrap } from "./cocoons.ts";
import { ABOVE_FIELD } from "./enemy-helpers.ts";
import type { SimEvent } from "./events.ts";
import { lightOf, stumble } from "./fireflies.ts";
import { TICKS_PER_SECOND } from "./field.ts";
import { hurt } from "./hits.ts";
import { NO_INPUT } from "./input.ts";
import { createState, type Firefly, type GameState } from "./state.ts";
import { step } from "./step.ts";
import { runUntil } from "./testing.ts";

const GROUP = WAVES.fireflies.fireflies!;

/** The fireflies of the game. */
const firefliesOf = (state: GameState): Firefly[] =>
  state.enemies.filter((enemy): enemy is Firefly => enemy.kind === "firefly");

/** A game with the swarm, after all fireflies are at their places. Nothing can hurt Seven. */
function swarmGame(): GameState {
  const state = createState(1, WAVES.fireflies);
  state.player.immortal = true;
  runUntil(state, () => firefliesOf(state).every((firefly) => firefly.state === "flying"));
  return state;
}

/** Runs the game until the swarm spits a volley. Returns the events of the tick of the volley. Fails after the time. */
function untilVolley(state: GameState, mostSeconds: number): SimEvent[] {
  for (let tick = 0; tick < mostSeconds * TICKS_PER_SECOND; tick++) {
    const events = step(state, NO_INPUT);
    if (events.some((event) => event.type === "firefly-volley")) return events;
  }
  throw new Error(`No volley in ${String(mostSeconds)} seconds.`);
}

/** Runs the game for a time. Returns the number of new drops. */
function dropsIn(state: GameState, seconds: number): number {
  let count = 0;
  for (let tick = 0; tick < seconds * TICKS_PER_SECOND; tick++) {
    const before = state.drops.length;
    step(state, NO_INPUT);
    count += Math.max(state.drops.length - before, 0);
  }
  return count;
}

describe("the fireflies", () => {
  test("wait over the field, fly in one after the other and then fly in waves around their places", () => {
    const state = createState(1, WAVES.fireflies);
    expect(firefliesOf(state)).toHaveLength(GROUP.count);
    expect(firefliesOf(state).every((firefly) => firefly.y === ABOVE_FIELD)).toBe(true);
    expect(firefliesOf(state).every((firefly) => lightOf(firefly) === 0)).toBe(true);
    runUntil(state, () => firefliesOf(state)[0]!.state === "flying");
    // The last one is not at its place yet.
    expect(firefliesOf(state).at(-1)!.state).not.toBe("flying");
    const [first] = firefliesOf(state);
    const before = { x: first!.x, y: first!.y };
    runUntil(state, () => Math.hypot(first!.x - before.x, first!.y - before.y) > 30, 3);
    // Its head points in the direction of its flight.
    expect(Math.hypot(first!.aimX, first!.aimY)).toBeCloseTo(1, 6);
  });

  test("blink in their own rhythms at first: some are lit, some are dark", () => {
    const state = swarmGame();
    const lights = firefliesOf(state).map(lightOf);
    expect(lights.some((light) => light > 0)).toBe(true);
    expect(lights.some((light) => light === 0)).toBe(true);
  });

  test("spit slow drops at Seven at the peak of a flash, each one at each second flash", () => {
    const state = swarmGame();
    state.player.x = 300;
    runUntil(state, () => state.drops.length > 0, 4);
    const [drop] = state.drops;
    expect(Math.hypot(drop!.speedX, drop!.speedY)).toBeCloseTo(FIREFLY.dropSpeed, 6);
    // The drop flies to Seven.
    const toSeven = { x: state.player.x - drop!.x, y: state.player.y - drop!.y };
    expect(drop!.speedX * toSeven.x + drop!.speedY * toSeven.y).toBeGreaterThan(0);
    // In 10 seconds, each firefly has about 3 flashes and spits at one of them. Not more: the drops are slow, but many.
    const count = dropsIn(state, 10);
    expect(count).toBeGreaterThan(GROUP.count / 2);
    expect(count).toBeLessThan(GROUP.count * 2);
  });

  test("each single spit gives the event that the sound hears", () => {
    const state = swarmGame();
    const end = state.tick + 5 * TICKS_PER_SECOND;
    const events = runUntil(state, () => state.tick >= end, 6);
    expect(events.filter((event) => event.type === "enemy-spit").length).toBeGreaterThan(0);
  });

  test("find one rhythm and spit a volley together, then spread out again", () => {
    const state = swarmGame();
    const start = state.tick;
    const events = untilVolley(state, 30);
    // The largest difference falls to `syncedBy` in about 15 seconds.
    const seconds = (state.tick - start) / TICKS_PER_SECOND;
    expect(seconds).toBeGreaterThan(10);
    expect(seconds).toBeLessThan(25);
    expect(events.some((event) => event.type === "firefly-volley")).toBe(true);
    const fireflies = firefliesOf(state);
    // All flash in the volley, and their rhythms spread out again.
    expect(fireflies.every((firefly) => lightOf(firefly) === 1)).toBe(true);
    expect(fireflies.some((firefly) => Math.abs(firefly.offset) > FIREFLY.syncedBy)).toBe(true);
    // The drops of the volley: one from each firefly.
    expect(state.drops.length).toBeGreaterThanOrEqual(GROUP.count);
  });

  test("a hit throws a firefly out of the rhythm", () => {
    const state = swarmGame();
    const [firefly, other] = firefliesOf(state);
    firefly!.offset = 0.01;
    hurt(state, firefly!, 1, []);
    expect(firefly!.offset).toBe(FIREFLY.stumble);
    other!.offset = -0.45;
    stumble(other!);
    // It stays on its side of the rhythm, and it was already far out.
    expect(other!.offset).toBe(-0.45);
  });

  test("the volley needs two thirds of the swarm in the rhythm: hits on many fireflies stop it", () => {
    const state = swarmGame();
    const fireflies = firefliesOf(state);
    for (const firefly of fireflies) firefly.offset = 0;
    // 6 of 16 out of the rhythm: only 10 are in it, less than two thirds.
    for (const firefly of fireflies.slice(0, 6)) firefly.offset = 0.45;
    // The next flash of the swarm comes within one cycle. The 6 come back slowly: not in one cycle.
    expect(() => untilVolley(state, FIREFLY.cycleSeconds)).toThrow();
    // 5 of 16 out of the rhythm: 11 are in it. They spit the volley, the 5 do not.
    for (const firefly of fireflies) firefly.offset = 0;
    for (const firefly of fireflies.slice(0, 5)) firefly.offset = 0.45;
    untilVolley(state, FIREFLY.cycleSeconds);
    const flaring = fireflies.filter((firefly) => firefly.flareTicks > 0);
    expect(flaring).toHaveLength(11);
    expect(flaring.some((firefly) => fireflies.slice(0, 5).includes(firefly))).toBe(false);
  });

  test("a wrapped firefly does not count for the volley", () => {
    const state = swarmGame();
    const fireflies = firefliesOf(state);
    for (const firefly of fireflies) firefly.offset = 0;
    for (const firefly of fireflies.slice(0, 6)) {
      firefly.offset = 0.45;
      wrap(state, firefly);
    }
    // 10 free fireflies, all in the rhythm: they spit the volley.
    const events = untilVolley(state, FIREFLY.cycleSeconds);
    expect(events.some((event) => event.type === "firefly-volley")).toBe(true);
  });

  test("do not spit after the end of the game", () => {
    const state = swarmGame();
    state.drops = [];
    for (const firefly of firefliesOf(state)) firefly.offset = 0;
    state.over = "lost";
    expect(dropsIn(state, FIREFLY.cycleSeconds * 2)).toBe(0);
  });
});
