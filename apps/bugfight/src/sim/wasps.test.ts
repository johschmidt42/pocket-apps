import { describe, expect, test } from "vitest";
import { NEST, WASP } from "../content/enemies.ts";
import { WAVES } from "../content/waves.ts";
import type { SimEvent } from "./events.ts";
import { FIELD, TICK_SECONDS, TICKS_PER_SECOND } from "./field.ts";
import { NO_INPUT } from "./input.ts";
import { createState, type GameState, type Nest, type Wasp } from "./state.ts";
import { step } from "./step.ts";
import { isHunting, nestPlaceOf, startWaspAttacks, swarmPlaceOf } from "./wasps.ts";

const waspsOf = (state: GameState): Wasp[] =>
  state.enemies.filter((enemy): enemy is Wasp => enemy.kind === "wasp");
const nestOf = (state: GameState): Nest | undefined =>
  state.enemies.find((enemy): enemy is Nest => enemy.kind === "nest");

function run(state: GameState, seconds: number): SimEvent[] {
  const events: SimEvent[] = [];
  for (let tick = 0; tick < Math.round(seconds * TICKS_PER_SECOND); tick++) {
    events.push(...step(state, NO_INPUT));
  }
  return events;
}

/** Runs until `done` is true. Fails after `mostSeconds`. Returns the events. */
function runUntil(state: GameState, done: () => boolean, mostSeconds = 30): SimEvent[] {
  const events: SimEvent[] = [];
  for (let tick = 0; tick < mostSeconds * TICKS_PER_SECOND; tick++) {
    if (done()) return events;
    events.push(...step(state, NO_INPUT));
  }
  throw new Error(`Not done after ${String(mostSeconds)} seconds.`);
}

/** A game with the wave of wasps. Nothing can hurt Seven. */
function waspGame(): GameState {
  const state = createState(1, WAVES.wasps);
  state.player.immortal = true;
  return state;
}

/** The angle of the flight of a wasp, in radians. */
const headingOf = (wasp: Wasp) => Math.atan2(wasp.aimY, wasp.aimX);

/** The smallest angle between two directions, from 0 to PI. */
const angleBetween = (a: number, b: number) =>
  Math.abs(Math.atan2(Math.sin(a - b), Math.cos(a - b)));

describe("the wasp nest", () => {
  test("comes down on its twig from the top edge and hangs at its place", () => {
    const state = waspGame();
    const nest = nestOf(state)!;
    expect(nest.y).toBeGreaterThan(450);
    run(state, NEST.entrySeconds + 0.05);
    expect(nest.state).toBe("hanging");
    expect({ x: nest.x, y: nest.y }).toEqual(nestPlaceOf(state.wave.wasps!, 0));
  });

  test("swells with eyes in its hole, then lets a wasp out of the hole, about each 3 seconds", () => {
    const state = waspGame();
    const nest = nestOf(state)!;
    runUntil(state, () => nest.state === "hatching");
    const before = waspsOf(state).length;
    const events = runUntil(state, () => nest.state === "hanging", 1);
    const firstTick = state.tick;
    expect(nest.stateTicks).toBe(0);
    const hatched = waspsOf(state).at(-1)!;
    expect(waspsOf(state)).toHaveLength(before + 1);
    expect(hatched.state).toBe("emerging");
    // It starts at the hole, under the nest, and has a new id.
    expect(hatched.x).toBeCloseTo(nest.x, 5);
    expect(hatched.y).toBeLessThan(nest.y - NEST.holeDepth + 1);
    expect(new Set(state.enemies.map((enemy) => enemy.id)).size).toBe(state.enemies.length);
    expect(events).toContainEqual({
      type: "wasp-hatched",
      x: nest.x,
      y: nest.y - NEST.holeDepth,
    });
    // It crawls down out of the hole, then flies to the swarm.
    run(state, WASP.emergeSeconds / 2);
    expect(hatched.y).toBeLessThan(nest.y - NEST.holeDepth);
    runUntil(state, () => hatched.state !== "emerging", 1);
    expect(hatched.state).toBe("hovering");

    // The next wasp comes after the time of a hatch.
    runUntil(state, () => nest.hatched === 2);
    expect(state.tick - firstTick).toBe(Math.round(NEST.hatchEverySeconds * TICKS_PER_SECOND));
  });

  test("waits while many of its wasps live", () => {
    const state = waspGame();
    const nest = nestOf(state)!;
    run(state, NEST.entrySeconds + 0.1);
    // The wasps of the start belong to the nest too. Two more make the most.
    const extra = NEST.mostWasps - waspsOf(state).length;
    for (let index = 0; index < extra; index++) {
      state.enemies.push({ ...waspsOf(state)[0]!, id: 1000 + index });
    }
    run(state, NEST.hatchEverySeconds + 1);
    expect(nest.state).toBe("hanging");
    expect(nest.hatched).toBe(0);
  });

  test("lets no wasp out after the end of the game", () => {
    const state = waspGame();
    state.over = "lost";
    run(state, NEST.entrySeconds + NEST.hatchEverySeconds + 1);
    expect(nestOf(state)!.state).toBe("hanging");
  });
});

describe("the wasps", () => {
  test("fly in from the top edge and swarm around the place of their nest", () => {
    const state = waspGame();
    run(state, 2.4);
    const nest = nestOf(state)!;
    for (const wasp of waspsOf(state)) {
      expect(wasp.state).toBe("hovering");
      expect(wasp.nestId).toBe(nest.id);
      const place = swarmPlaceOf(wasp, state.tick);
      expect(Math.hypot(place.x - wasp.x, place.y - wasp.y)).toBeLessThan(20);
      // The swarm is a ring around the nest, a little under it.
      expect(Math.abs(wasp.x - nest.x)).toBeLessThan(WASP.swarmRadius + 2 * WASP.jitter);
      expect(Math.abs(wasp.y - (nest.y - WASP.swarmDrop))).toBeLessThan(
        WASP.swarmRadius * WASP.swarmFlat + 2 * WASP.jitter,
      );
      // Its angry eyes are on Seven.
      const toSeven = Math.atan2(state.player.y - wasp.y, state.player.x - wasp.x);
      expect(angleBetween(headingOf(wasp), toSeven)).toBeLessThan(0.01);
    }
  });

  test("buzz in one place first, then hunt Seven on a curve: they turn only slowly", () => {
    const state = waspGame();
    runUntil(state, () => waspsOf(state).some((wasp) => wasp.state === "buzzing"));
    const hunter = waspsOf(state).find((wasp) => wasp.state === "buzzing")!;
    expect(isHunting(hunter)).toBe(true);
    const place = { x: hunter.x, y: hunter.y };
    runUntil(state, () => hunter.state === "hunting", 1);
    expect(hunter.stateTicks).toBe(0);
    expect({ x: hunter.x, y: hunter.y }).toEqual(place);
    // The flight points at Seven at the start of the hunt.
    const toSeven = () => Math.atan2(state.player.y - hunter.y, state.player.x - hunter.x);
    expect(angleBetween(headingOf(hunter), toSeven())).toBeLessThan(0.01);

    // Seven jumps to the side: the wasp turns to him, but only a little in each tick.
    state.player.x += 400;
    const before = headingOf(hunter);
    const x = hunter.x;
    step(state, NO_INPUT);
    expect(angleBetween(headingOf(hunter), before)).toBeCloseTo(WASP.turnSpeed * TICK_SECONDS, 5);
    expect(Math.hypot(hunter.x - x, hunter.y - place.y)).toBeGreaterThan(0);
  });

  test("fly past Seven after a hook, make a loop away from him, and come back to the swarm", () => {
    const state = waspGame();
    runUntil(state, () => waspsOf(state).some((wasp) => wasp.state === "hunting"));
    const hunter = waspsOf(state).find((wasp) => wasp.state === "hunting")!;
    // Seven waits until the wasp is near, then hooks to the side.
    runUntil(
      state,
      () => Math.hypot(state.player.x - hunter.x, state.player.y - hunter.y) < 120,
      2,
    );
    state.player.x += hunter.x > state.player.x ? -250 : 250;
    runUntil(state, () => hunter.state === "looping", 2);
    // In the loop, it does not come back through Seven.
    let nearest = Infinity;
    runUntil(
      state,
      () => {
        nearest = Math.min(
          nearest,
          Math.hypot(state.player.x - hunter.x, state.player.y - hunter.y),
        );
        return hunter.state === "hovering";
      },
      WASP.loopSeconds + 0.1,
    );
    expect(nearest).toBeGreaterThan(40);
  });

  test("end a hunt after its time, also when Seven is still in front of them", () => {
    const state = waspGame();
    run(state, 2.4);
    const hunter = waspsOf(state)[0]!;
    state.enemies = [hunter];
    Object.assign(hunter, { state: "hunting", stateTicks: 0, x: -700, y: 0, aimX: 1, aimY: 0 });
    // Seven flies away in front of the wasp, faster than it.
    let ticks = 0;
    runUntil(
      state,
      () => {
        state.player.x = hunter.x + 300;
        state.player.y = 0;
        ticks += 1;
        return hunter.state === "looping";
      },
      3,
    );
    expect(ticks).toBe(Math.round(WASP.huntSeconds * TICKS_PER_SECOND) + 1);
  });

  test("turn back hard at the edge of the field, and never fly far out of the picture", () => {
    const state = waspGame();
    const wasp = waspsOf(state)[0]!;
    runUntil(state, () => wasp.state === "hovering");
    // No other attack starts in this test.
    state.attacks.wasp.ticks = 100_000;
    const bottom = -FIELD.height / 2;
    // A loop that goes down over the bottom edge.
    wasp.state = "looping";
    wasp.stateTicks = 0;
    wasp.x = 0;
    wasp.y = bottom + 40;
    wasp.aimX = 0;
    wasp.aimY = -1;
    let lowest = wasp.y;
    runUntil(
      state,
      () => {
        lowest = Math.min(lowest, wasp.y);
        return wasp.aimY > 0;
      },
      1,
    );
    expect(lowest).toBeGreaterThanOrEqual(bottom - WASP.edgeOut);
    // It is back in the picture soon.
    run(state, 0.4);
    expect(wasp.y).toBeGreaterThan(bottom);

    // A hunt that goes over the edge ends: the loop brings it back.
    wasp.state = "hunting";
    wasp.stateTicks = 0;
    wasp.x = FIELD.width / 2 + 10;
    wasp.y = 0;
    wasp.aimX = 1;
    wasp.aimY = 0;
    run(state, TICK_SECONDS);
    expect(wasp.state).toBe("looping");
    expect(wasp.x).toBeLessThanOrEqual(FIELD.width / 2 + WASP.edgeOut);
  });

  test("hunt only two at the same time", () => {
    const state = waspGame();
    for (let tick = 0; tick < 20 * TICKS_PER_SECOND; tick++) {
      step(state, NO_INPUT);
      const hunters = waspsOf(state).filter(
        (wasp) => wasp.state === "buzzing" || wasp.state === "hunting",
      );
      expect(hunters.length).toBeLessThanOrEqual(WASP.mostHunters);
    }
  });

  test("get angry when their nest breaks: they fly faster, and three of them can hunt at the same time", () => {
    const state = waspGame();
    run(state, 2.5);
    const nest = nestOf(state)!;
    nest.hitPoints = 1;
    state.seeds.push({
      x: nest.x,
      y: nest.y,
      prevX: nest.x,
      prevY: nest.y,
      speedY: 0,
      radius: 7,
      damage: 8,
    });
    const events = run(state, TICK_SECONDS);
    expect(events).toContainEqual({
      type: "enemy-died",
      id: nest.id,
      kind: "nest",
      x: nest.x,
      y: nest.y,
    });
    expect(nestOf(state)).toBeUndefined();
    expect(waspsOf(state).every((wasp) => wasp.angry)).toBe(true);

    runUntil(state, () => waspsOf(state).some((wasp) => wasp.state === "hunting"));
    const hunter = waspsOf(state).find((wasp) => wasp.state === "hunting")!;
    const x = hunter.x;
    const y = hunter.y;
    step(state, NO_INPUT);
    const speed = Math.hypot(hunter.x - x, hunter.y - y) * TICKS_PER_SECOND;
    expect(speed).toBeCloseTo(WASP.huntSpeed * WASP.angrySpeedUp, 0);

    // Three angry wasps can hunt at the same time. Calm wasps only two.
    const third = (angry: boolean) => {
      const test = waspGame();
      run(test, 3);
      const wasps = waspsOf(test);
      for (const wasp of wasps) Object.assign(wasp, { state: "hovering", stateTicks: 500, angry });
      Object.assign(wasps[0]!, { state: "hunting", stateTicks: 0 });
      Object.assign(wasps[1]!, { state: "hunting", stateTicks: 0 });
      test.attacks.wasp.ticks = 1;
      startWaspAttacks(test, waspsOf(test));
      return waspsOf(test).filter((wasp) => wasp.state === "buzzing").length;
    };
    expect(third(true)).toBe(1);
    expect(third(false)).toBe(0);
  });

  test("do not attack after the end of the game, and a wasp that buzzes goes back to the swarm", () => {
    const state = waspGame();
    runUntil(state, () => waspsOf(state).some((wasp) => wasp.state === "buzzing"));
    const buzzer = waspsOf(state).find((wasp) => wasp.state === "buzzing")!;
    state.over = "lost";
    run(state, 3);
    expect(buzzer.state).toBe("hovering");
    expect(waspsOf(state).some((wasp) => wasp.state === "buzzing")).toBe(false);
  });

  test("without a nest, swarm around the middle of the top and never get angry", () => {
    const state = createState(1, { wasps: { nests: 0, top: 290, wasps: 2 } });
    state.player.immortal = true;
    expect(waspsOf(state)).toHaveLength(2);
    for (const wasp of waspsOf(state)) {
      expect(wasp.nestId).toBe(0);
      expect([wasp.homeX, wasp.homeY]).toEqual([0, state.wave.wasps!.top]);
    }
    run(state, 10);
    expect(waspsOf(state).some((wasp) => wasp.angry)).toBe(false);
  });

  test("hurt Seven with their body", () => {
    const state = createState(1, WAVES.wasps);
    run(state, 2.5);
    const wasp = waspsOf(state)[0]!;
    state.player.x = wasp.x;
    state.player.y = wasp.y;
    const events = run(state, TICK_SECONDS);
    expect(events).toContainEqual({ type: "player-hit" });
  });
});

test("a player that does nothing loses against the wasps", () => {
  const state = createState(1, WAVES.wasps);
  run(state, 60);
  expect(state.over).toBe("lost");
});
