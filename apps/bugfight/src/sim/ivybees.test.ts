import { describe, expect, test } from "vitest";
import { IVY_BEE } from "../content/ivy-guests.ts";
import { WAVES } from "../content/waves.ts";
import { hurt } from "./hits.ts";
import type { SimEvent } from "./events.ts";
import { addIvyBees, isIvyBee, ivyBallSize } from "./ivybees.ts";
import { createState, type Enemy, type GameState, type IvyBee } from "./state.ts";
import { runFor, runUntil } from "./testing.ts";

function game(count = 19): GameState {
  const state = createState(1, { ivybees: { count } });
  state.player.immortal = true;
  state.player.y = -400;
  // No bee leaves by itself, unless the test wants it.
  state.attacks.ivybee.ticks = Infinity;
  return state;
}
const bees = (state: GameState) => state.enemies.filter(isIvyBee);
const coreOf = (state: GameState) => bees(state).find((bee) => bee.core)!;
const are = (state: GameState, now: IvyBee["state"]) =>
  bees(state).filter((bee) => bee.state === now);
/** The ball is in the field. */
function rolling(count?: number): GameState {
  const state = game(count);
  runFor(state, 2);
  return state;
}

describe("the ivy bees", () => {
  test("hang in balls, each one around a female", () => {
    const enemies: Enemy[] = [];
    addIvyBees({ count: 40 }, enemies);
    const all = enemies.filter(isIvyBee);
    expect(all.filter((bee) => bee.core).map(({ coat }) => coat)).toEqual([20, 20]);
    expect(all).toHaveLength(42);
  });

  test("the ball crosses the field and bounces off its edges, with drops into the field", () => {
    const state = rolling();
    const events = runFor(state, 8);
    expect(events.filter(({ type }) => type === "ivyball-bounce").length).toBeGreaterThan(2);
    const { x, y } = coreOf(state);
    expect(Math.abs(x)).toBeLessThan(800);
    expect(Math.abs(y)).toBeLessThan(450);
    expect(state.drops.length).toBeGreaterThan(0);
    // The bees sit on the ball.
    for (const bee of are(state, "clinging"))
      expect(Math.hypot(bee.x - x, bee.y - y)).toBeLessThan(ivyBallSize(19) + 5);
  });

  test("a hit peels bees off. They turn, shoot two times and come back", () => {
    const state = rolling();
    const events: SimEvent[] = [];
    const core = coreOf(state);
    hurt(state, core, IVY_BEE.coat.peelDamage + 1, events);
    expect(events).toContainEqual(expect.objectContaining({ type: "ivyball-peel", bees: 2 }));
    expect(are(state, "thrown")).toHaveLength(2);
    // The coat took a part of the hit.
    expect(IVY_BEE.core.hitPoints - core.hitPoints).toBeLessThan(IVY_BEE.coat.peelDamage / 2);
    const later = runUntil(state, () => are(state, "clinging").length === 19, 12);
    expect(later.filter(({ type }) => type === "ivybee-shoot")).toHaveLength(4);
  });

  test("without a hit, some bees leave by themselves", () => {
    const state = rolling();
    state.attacks.ivybee.ticks = 1;
    runFor(state, 0.1);
    expect(are(state, "thrown")).toHaveLength(IVY_BEE.sortie.bees);
  });

  test("no bee leaves while no ball is there", () => {
    const state = game();
    state.attacks.ivybee.ticks = 1;
    runFor(state, 0.02);
    expect(are(state, "thrown")).toHaveLength(0);
  });

  test("a thin ball is smaller and faster", () => {
    const state = rolling();
    const core = coreOf(state);
    const before = { size: core.size, speed: Math.hypot(core.speedX, core.speedY) };
    state.enemies = state.enemies.filter((enemy) => enemy === core || enemy.id % 4 === 0);
    runFor(state, 1.5);
    expect(core.size).toBeLessThan(before.size);
    expect(Math.hypot(core.speedX, core.speedY)).toBeGreaterThan(before.speed);
  });

  test("when the female is dead, the ball bursts. Its bees hunt Seven", () => {
    const state = rolling();
    const events: SimEvent[] = [];
    state.enemies = state.enemies.filter(
      (enemy) => enemy !== coreOf(state) || !hurtIt(state, events),
    );
    expect(events).toContainEqual(expect.objectContaining({ type: "ivyball-burst" }));
    expect(are(state, "clinging")).toHaveLength(0);
    expect(state.drops.length).toBeGreaterThan(5);
    runUntil(state, () => are(state, "loose").length === 19, 10);
    expect(runFor(state, 3).some(({ type }) => type === "ivybee-shoot")).toBe(true);
  });

  test("loose bees join another ball", () => {
    const state = game(38);
    runFor(state, 4);
    const [first] = bees(state).filter((bee) => bee.core);
    state.enemies = state.enemies.filter((enemy) => enemy !== first);
    // Its female is away without a hit: the ball falls apart.
    runFor(state, 0.1);
    expect(are(state, "thrown").length).toBeGreaterThan(10);
    runUntil(state, () => are(state, "clinging").length > 30, 25);
    const loose = are(state, "clinging")[0]!;
    loose.state = "loose";
    loose.stateTicks = 0;
    runUntil(state, () => loose.state === "returning", 2);
  });

  test("the wave of the choice has two balls", () => {
    const state = createState(1, WAVES.ivybees);
    expect(bees(state).filter((bee) => bee.core)).toHaveLength(2);
  });
});

/** Kills the female of the only ball. */
function hurtIt(state: GameState, events: SimEvent[]): boolean {
  const core = coreOf(state);
  core.hitPoints = 1;
  return hurt(state, core, 5000, events);
}
