import { describe, expect, test } from "vitest";
import { WHIRLIGIG } from "../content/swimmers.ts";
import { WAVES } from "../content/waves.ts";
import { ticksOf } from "./enemy-helpers.ts";
import { underOf } from "./enemy-kinds.ts";
import { hurt } from "./hits.ts";
import { createState, type GameState, type Whirligig } from "./state.ts";
import { runUntil } from "./testing.ts";
import {
  depthOfWhirligig,
  frightenWhirl,
  hopOfWhirligig,
  lineOfWhirligig,
  skipMarks,
} from "./whirligigs.ts";
import { areLast, placeInWhirl, pointOfWay, slingPoint, whirlOf, whirlsOf } from "./whirls.ts";

const GROUP = WAVES.whirligigs.whirligigs!;
const beetlesOf = (state: GameState): Whirligig[] =>
  state.enemies.filter((enemy): enemy is Whirligig => enemy.kind === "whirligig");
const whirlsIn = (state: GameState) => new Set(beetlesOf(state).map(({ whirl }) => whirl)).size;

function game(seed = 1): GameState {
  const state = createState(seed, WAVES.whirligigs);
  state.player.immortal = true;
  return state;
}

/** A game in which all beetles are in their whirls, and no whirl throws. */
function inWhirls(): GameState {
  const state = game();
  state.attacks.whirligig.ticks = 100_000;
  runUntil(state, () => beetlesOf(state).every((beetle) => beetle.state === "whirling"), 5);
  return state;
}

describe("the whirligig beetles", () => {
  test("come as curling lines from both sides and wind up into whirls", () => {
    const state = game();
    expect(beetlesOf(state)).toHaveLength(GROUP.count);
    expect(whirlsOf(GROUP)).toBe(4);
    expect(new Set(beetlesOf(state).map((beetle) => Math.sign(beetle.x)))).toEqual(
      new Set([-1, 1]),
    );
    runUntil(state, () => beetlesOf(state).every((beetle) => beetle.state === "whirling"), 4);
    for (const beetle of beetlesOf(state)) {
      const whirl = whirlOf(state, beetle.whirl)!;
      expect(Math.hypot(beetle.x - whirl.x, beetle.y - whirl.y)).toBeLessThan(240);
    }
  });

  test("turn in their whirl, in an inner and an outer ring", () => {
    const state = inWhirls();
    const whirl = whirlOf(state, 0)!;
    const before = whirl.turn;
    runUntil(state, () => state.tick % 120 === 0, 1.1);
    expect(whirl.turn).toBeGreaterThan(before);
    const own = beetlesOf(state).filter((beetle) => beetle.whirl === 0);
    const far = own.map((beetle) => {
      const place = placeInWhirl(whirl, beetle, state.tick);
      return Math.hypot(place.x - whirl.x, place.y - whirl.y);
    });
    expect(Math.min(...far)).toBeLessThan(Math.max(...far) * 0.75);
  });

  test("dive around a hit beetle, out of reach, and come up with no breath for a second dive", () => {
    const state = inWhirls();
    const [hit] = beetlesOf(state);
    const events = [] as Parameters<typeof frightenWhirl>[2];
    frightenWhirl(state, hit!, events);
    const dived = beetlesOf(state).filter((beetle) => beetle.state === "diving");
    expect(dived.length).toBeGreaterThan(2);
    expect(dived).not.toContain(hit);
    expect(events).toEqual([
      expect.objectContaining({ type: "whirligig-dive", count: dived.length }),
    ]);
    expect(whirlOf(state, hit!.whirl)!.fleeTicks).toBeGreaterThan(0);
    runUntil(state, () => dived.every((beetle) => depthOfWhirligig(beetle) > 0.9), 0.5);
    expect(underOf(dived[0]!)).toBeGreaterThan(0.4);
    const before = { x: dived[0]!.x, y: dived[0]!.y };
    runUntil(state, () => dived.every((beetle) => beetle.state === "whirling"), 1.5);
    expect(Math.hypot(dived[0]!.x - before.x, dived[0]!.y - before.y)).toBeGreaterThan(20);
    expect(depthOfWhirligig(dived[0]!)).toBe(0);
    frightenWhirl(state, hit!, events);
    expect(dived.some((beetle) => beetle.state === "diving")).toBe(false);
  });

  test("do not dive from the gas, and the last ones do not dive at all", () => {
    const state = inWhirls();
    const [hit] = beetlesOf(state);
    hit!.gasTicks = 5;
    frightenWhirl(state, hit!, []);
    hit!.gasTicks = 0;
    state.enemies.splice(WHIRLIGIG.last);
    expect(areLast(state)).toBe(true);
    frightenWhirl(state, hit!, []);
    expect(beetlesOf(state).some((beetle) => beetle.state === "diving")).toBe(false);
    // They gather in one whirl.
    runUntil(state, () => whirlsIn(state) === 1, 0.2);
  });

  test("a stone frightens the neighbors", () => {
    const state = inWhirls();
    hurt(state, beetlesOf(state)[0]!, 5, []);
    expect(beetlesOf(state).some((beetle) => beetle.state === "diving")).toBe(true);
  });

  test("a whirl turns faster and faster, then it throws a beetle that skips at Seven, and then drops", () => {
    const state = game();
    const events = runUntil(
      state,
      () => beetlesOf(state).some((beetle) => beetle.state === "loosing"),
      9,
    );
    expect(events.some((event) => event.type === "whirligig-spin")).toBe(true);
    const thrown = beetlesOf(state).find((beetle) => beetle.state === "loosing")!;
    const marks = skipMarks(thrown);
    expect(marks.length).toBeGreaterThanOrEqual(WHIRLIGIG.skip.hops);
    // The line goes through the place of Seven.
    const line = lineOfWhirligig(thrown)!;
    const { player } = state;
    const aside = (player.x - line.x) * line.aimY - (player.y - line.y) * line.aimX;
    expect(Math.abs(aside)).toBeLessThan(1);
    runUntil(state, () => thrown.state === "skipping", 1);
    runUntil(state, () => hopOfWhirligig(thrown) > 0.9, 0.3);
    expect(skipMarks(thrown).length).toBeLessThanOrEqual(marks.length);
    const after = runUntil(state, () => thrown.state === "diving", 3);
    expect(after.some((event) => event.type === "water-ring")).toBe(true);
    expect(after.some((event) => event.type === "water-splash")).toBe(true);
    runUntil(state, () => thrown.state === "whirling", 3);
    expect(lineOfWhirligig(thrown)).toBeNull();
    expect(skipMarks(thrown)).toEqual([]);
    expect(hopOfWhirligig(thrown)).toBe(0);
    expect(state.drops.length + state.attacks.whirligig.throws).toBeGreaterThan(1);
  });

  test("a fright ends the throw of a whirl", () => {
    const state = game();
    runUntil(state, () => beetlesOf(state).some((beetle) => beetle.state === "loosing"), 9);
    const thrown = beetlesOf(state).find((beetle) => beetle.state === "loosing")!;
    whirlOf(state, thrown.whirl)!.phase = "roaming";
    runUntil(state, () => thrown.state === "whirling", 0.1);
    // Too few beetles are up: the whirl stops.
    const whirl = whirlOf(state, thrown.whirl)!;
    whirl.phase = "spinning";
    for (const beetle of beetlesOf(state)) {
      if (beetle.whirl !== whirl.number) continue;
      beetle.state = "diving";
      beetle.stateTicks = 0;
      beetle.diveTicks = 100;
    }
    const throws = state.attacks.whirligig.throws;
    runUntil(state, () => whirl.phase === "roaming", 0.1);
    expect(state.attacks.whirligig.throws).toBe(throws);
  });

  test("two whirls that meet exchange members, a small one joins, a large one splits", () => {
    const state = inWhirls();
    const [one, other, ...rest] = state.attacks.whirligig.whirls;
    const meet = (): void => {
      for (const whirl of rest) whirl.meetTicks = 10_000;
      Object.assign(other!, { x: one!.x, y: one!.y, meetTicks: 0 });
      one!.meetTicks = 0;
    };
    const first = beetlesOf(state).filter((beetle) => beetle.whirl === one!.number);
    meet();
    runUntil(state, () => one!.meetTicks > 0, 0.1);
    expect(first.filter((beetle) => beetle.whirl === other!.number).length).toBeGreaterThan(2);
    // Only two of the one are left: they join the other.
    const own = beetlesOf(state).filter((beetle) => beetle.whirl === one!.number);
    const gone = new Set(own.slice(2));
    state.enemies = state.enemies.filter((enemy) => !gone.has(enemy as Whirligig));
    meet();
    runUntil(state, () => whirlsIn(state) === 3, 0.1);
    // A whirl with too many beetles splits into the empty one.
    for (const beetle of beetlesOf(state)) beetle.whirl = other!.number;
    for (const whirl of state.attacks.whirligig.whirls) whirl.meetTicks = 0;
    runUntil(state, () => whirlsIn(state) === 2, 0.1);
  });

  test("the sling lets go on the tangent: the way to the goal is square to the radius", () => {
    const whirl = whirlOf(inWhirls(), 0)!;
    const goal = { x: 30, y: -300 };
    const at = slingPoint(whirl, goal);
    const square = (at.x - whirl.x) * (goal.x - at.x) + (at.y - whirl.y) * (goal.y - at.y);
    expect(Math.abs(square)).toBeLessThan(0.01);
    expect(pointOfWay(GROUP, 0)).toEqual({ x: 0, y: GROUP.top });
  });

  test("a beetle with no whirl yet waits", () => {
    const state = game();
    runUntil(state, () => state.tick > ticksOf(1), 1.1);
    const [beetle] = beetlesOf(state);
    beetle!.whirl = 99;
    const { x } = beetle!;
    runUntil(state, () => state.tick > ticksOf(1.1), 1);
    expect(beetle!.x).toBe(x);
  });
});
