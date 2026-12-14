import { describe, expect, test } from "vitest";
import { STRIDER } from "../content/swimmers.ts";
import { WAVES } from "../content/waves.ts";
import { dodgeWave, swimmerZones } from "./bot-swimmers.ts";
import { ticksOf } from "./enemy-helpers.ts";
import { simOf } from "./enemy-kinds.ts";
import { hurt } from "./hits.ts";
import { createState, type GameState, type Strider } from "./state.ts";
import {
  breakRings,
  crossings,
  knocksFor,
  ringSize,
  shownSpouts,
  spoutsOf,
  striderWaterHurts,
} from "./strider-rings.ts";
import { landingOf, leapOfStrider } from "./striders.ts";
import { runUntil } from "./testing.ts";

const stridersOf = (state: GameState): Strider[] =>
  state.enemies.filter((enemy): enemy is Strider => enemy.kind === "strider");
const is = (state: GameState, name: Strider["state"]) =>
  stridersOf(state).some((strider) => strider.state === name);

function game(seed = 1): GameState {
  const state = createState(seed, WAVES.striders);
  state.player.immortal = true;
  return state;
}

/** A game with the last strider alone. */
function alone(concerts: number): GameState {
  const state = game();
  state.enemies.splice(1);
  Object.assign(state.attacks.strider, { concerts, ticks: 0 });
  return state;
}

describe("the rings on the water", () => {
  const ONE = { id: 1, x: -200, y: 200 };
  const OTHER = { id: 2, x: 300, y: 250 };
  const GOAL = { x: 0, y: -140 };

  test("two circles cross at two points, or at none", () => {
    const points = crossings({ x: -3, y: 0 }, 5, { x: 3, y: 0 }, 5);
    expect(points.map(({ y }) => y).toSorted((a, b) => a - b)).toEqual([-4, 4]);
    expect(crossings({ x: 0, y: 0 }, 1, { x: 9, y: 0 }, 1)).toEqual([]);
    expect(crossings(GOAL, 5, GOAL, 5)).toEqual([]);
  });

  test("the knocks come at such times that the rings meet at the place of Seven", () => {
    const knocks = knocksFor([ONE, OTHER], GOAL, 90);
    const reach = knocks.map(
      (knock) => knock.ticks + ticksOf(Math.hypot(knock.x - GOAL.x, knock.y - GOAL.y) / 275),
    );
    expect(Math.abs(reach[0]! - reach[1]!)).toBeLessThan(3);
    expect(Math.min(...knocks.map(({ ticks }) => ticks))).toBe(90);
    const spouts = spoutsOf(knocks, GOAL);
    const large = spouts.filter(({ size }) => size > 1);
    // The one at Seven, and two later ones farther out.
    expect(large).toHaveLength(3);
    const far = large.map(({ x, y }) => Math.hypot(x - GOAL.x, y - GOAL.y));
    expect(Math.min(...far)).toBeLessThan(15);
    expect(Math.max(...far)).toBeGreaterThan(100);
    // Each spout has the full time of its warning.
    expect(spouts.every(({ ticks }) => ticks <= -ticksOf(STRIDER.spout.markSeconds))).toBe(true);
  });

  test("a new ring crosses the older ones too", () => {
    const knocks = knocksFor([ONE, OTHER], GOAL, 90);
    const older = [{ owner: 3, x: 0, y: 300, ticks: 40 }];
    const spouts = spoutsOf(knocks, GOAL, older);
    expect(spouts.length).toBeGreaterThan(spoutsOf(knocks, GOAL).length);
    expect(spouts.some(({ owners }) => owners.includes(3))).toBe(true);
  });

  test("a ring breaks when its strider dies: its spouts stay away", () => {
    const state = game();
    runUntil(state, () => state.attacks.strider.rings.some(({ ticks }) => ticks > 5), 6);
    const { rings, spouts } = state.attacks.strider;
    const { owner } = rings.find(({ ticks }) => ticks > 5)!;
    expect(spouts.some(({ owners }) => owners.includes(owner))).toBe(true);
    hurt(
      state,
      stridersOf(state).find(({ id }) => id === owner)!,
      10_000,
      [],
    );
    const now = state.attacks.strider;
    expect(now.spouts.some((one) => one.ticks < 0 && one.owners.includes(owner))).toBe(false);
    expect(now.rings.find((ring) => ring.owner === owner)!.fadeTicks).toBeGreaterThan(0);
    runUntil(state, () => state.attacks.strider.rings.every((ring) => ring.owner !== owner), 0.5);
  });

  test("a knock of a strider that is gone never comes", () => {
    const state = game();
    runUntil(state, () => is(state, "raising"), 6);
    const [ring] = state.attacks.strider.rings;
    state.enemies = state.enemies.filter(({ id }) => id !== ring!.owner);
    const events = runUntil(state, () => !state.attacks.strider.rings.includes(ring!), 3);
    expect(events.some((event) => event.type === "strider-tap" && event.x === ring!.x)).toBe(false);
    // A strider without a ring changes nothing.
    const before = state.attacks.strider.rings.length;
    breakRings(state, 99);
    expect(state.attacks.strider.rings).toHaveLength(before);
  });
});

describe("the water striders", () => {
  test("come in jerks, stand still and jerk to another place", () => {
    const state = game();
    runUntil(state, () => stridersOf(state).every(({ state: own }) => own !== "waiting"), 3);
    const events = runUntil(
      state,
      () => stridersOf(state).every((strider) => strider.state !== "entering"),
      4,
    );
    expect(events.some((event) => event.type === "water-ring")).toBe(true);
    for (const { x, y } of stridersOf(state)) {
      expect(Math.abs(x)).toBeLessThanOrEqual(STRIDER.area.x);
      expect(y).toBeGreaterThan(0);
    }
    runUntil(state, () => is(state, "jerking"), 4);
  });

  test("three knock together, and the water shoots up where their rings cross", () => {
    const state = game();
    const events = runUntil(state, () => state.attacks.strider.concerts > 0, 6);
    expect(stridersOf(state).filter((strider) => strider.state === "raising")).toHaveLength(3);
    expect(shownSpouts(state)).toEqual([]);
    expect(events.some((event) => event.type === "strider-tap")).toBe(false);
    const { drops } = STRIDER.spout;
    const after = runUntil(state, () => state.drops.length >= drops, 5);
    expect(after.filter((event) => event.type === "strider-tap").length).toBeGreaterThan(1);
    expect(after.some((event) => event.type === "spout" && event.size > 1)).toBe(true);
    // Seven stood still: the large spout is at him.
    expect(striderWaterHurts(state)).toBe(true);
    expect(swimmerZones(state).length).toBeGreaterThan(0);
  });

  test("two are enough for a concert, and each second one meets ahead of Seven", () => {
    const state = game();
    state.enemies.splice(2);
    state.attacks.strider.concerts = 1;
    state.attacks.strider.seven.paceX = 3;
    runUntil(state, () => state.attacks.strider.concerts > 1, 8);
    expect(state.attacks.strider.rings).toHaveLength(2);
    expect(state.attacks.strider.spouts.some(({ size }) => size > 1)).toBe(true);
  });

  test("jerks aside when Seven is under it for too long", () => {
    const state = game();
    state.attacks.strider.ticks = 100_000;
    runUntil(state, () => stridersOf(state).every((strider) => strider.state === "standing"), 5);
    const [strider] = stridersOf(state);
    strider!.lastTicks = 100_000;
    state.player.x = strider!.x;
    runUntil(state, () => strider!.state === "jerking", STRIDER.shy.seconds + 0.1);
    expect(strider!.goalX).not.toBeCloseTo(strider!.x, 0);
    expect(strider!.shyTicks).toBeGreaterThan(0);
  });

  test("the last one sends a wave with a gap that hurts", () => {
    const state = alone(0);
    const { player, attacks } = state;
    runUntil(state, () => attacks.strider.rings.some(({ ticks }) => ticks > 0), 8);
    const [ring] = attacks.strider.rings;
    expect(ring!.gap).not.toBeNull();
    const at = (angle: number) => {
      player.x = ring!.x + Math.cos(angle) * ringSize(ring!.ticks, true);
      player.y = ring!.y + Math.sin(angle) * ringSize(ring!.ticks, true);
    };
    runUntil(state, () => ringSize(ring!.ticks, true) > 150, 3);
    at(ring!.gap!);
    expect(striderWaterHurts(state)).toBe(false);
    expect(dodgeWave(state)).toEqual({ x: player.x, y: player.y });
    at(ring!.gap! + 1);
    expect(striderWaterHurts(state)).toBe(true);
    const way = dodgeWave(state)!;
    expect(Math.atan2(way.y - ring!.y, way.x - ring!.x)).toBeCloseTo(
      Math.atan2(Math.sin(ring!.gap!), Math.cos(ring!.gap!)),
    );
    // Behind the wave, the bot flies where it wants.
    player.x = ring!.x;
    player.y = ring!.y;
    expect(dodgeWave(state)).toBeUndefined();
    ring!.fadeTicks = 3;
    expect(dodgeWave(state)).toBeUndefined();
    expect(striderWaterHurts(state)).toBe(false);
  });

  test("the last one leaps at Seven: the mark shows the place before it lands", () => {
    const state = alone(1);
    runUntil(state, () => is(state, "crouching"), 8);
    const [strider] = stridersOf(state);
    expect(landingOf(strider!)).toEqual({ x: state.player.x, y: state.player.y });
    expect(swimmerZones(state)).toHaveLength(1);
    runUntil(state, () => leapOfStrider(strider!) > 0.9, 2);
    expect(simOf("strider").harmless?.(strider!)).toBe(true);
    const events = runUntil(state, () => strider!.state === "landed", 1);
    expect(events.some((event) => event.type === "water-splash")).toBe(true);
    expect(landingOf(strider!)).toBeNull();
    expect(leapOfStrider(strider!)).toBe(0);
    runUntil(state, () => strider!.state === "jerking", 2);
    runUntil(state, () => strider!.state === "standing", 1);
    expect(strider!.y).toBeGreaterThan(0);
  });
});
