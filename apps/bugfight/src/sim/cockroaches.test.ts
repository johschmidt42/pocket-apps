import { describe, expect, test } from "vitest";
import { COCKROACH } from "../content/crawlers.ts";
import { CELLAR_LAMPS } from "../content/lamps.ts";
import { withCrawlers, type CrawlerMoves, type Wave } from "../content/waves.ts";
import { ignite } from "./core-effects.ts";
import { ticksOf } from "./enemy-helpers.ts";
import { FIELD } from "./field.ts";
import { botIgnores, botKeepOf, isLootless, lineOf } from "./enemy-kinds.ts";
import type { SimEvent } from "./events.ts";
import { damageOf, hurt } from "./hits.ts";
import { flare } from "./lamps.ts";
import { roundProgress } from "./round.ts";
import { createState, type Cockroach, type GameState } from "./state.ts";
import { step } from "./step.ts";
import { runUntil } from "./testing.ts";

const roachesOf = (state: GameState): Cockroach[] =>
  state.enemies.filter((enemy): enemy is Cockroach => enemy.kind === "cockroach");

const waveOf = (count: number, moves: CrawlerMoves = {}): Wave =>
  withCrawlers({ cockroaches: { count } }, moves);

/** The lamps hang over the floor from the first tick on. */
function withLampsNow(wave: Wave): GameState {
  const state = quiet(wave);
  step(state, NOTHING);
  return state;
}

const DARK = { lamps: CELLAR_LAMPS.coal };
const NOTHING = { moveX: 0, moveY: 0, fire: false, weapon: null, special: false } as const;

/** A game in which nothing can hurt Seven and no cockroach attacks. */
function quiet(wave: Wave, seed = 1): GameState {
  const state = createState(seed, wave);
  state.player.immortal = true;
  state.attacks.cockroach.ticks = Infinity;
  return state;
}

/** One cockroach alone that stands at this place, far from the next run. */
function one(x: number, y: number, wave: Wave = waveOf(1)) {
  const state = quiet(wave);
  const roach = roachesOf(state)[0]!;
  Object.assign(roach, { x, y, prevX: x, prevY: y, state: "stopping", lastTicks: ticksOf(60) });
  return { state, roach };
}

/** Kills a cockroach with one hit. Returns the events. */
function behead(state: GameState, roach: Cockroach): SimEvent[] {
  const events: SimEvent[] = [];
  hurt(state, roach, roach.hitPoints, events);
  return events;
}

describe("the cockroaches in the dark", () => {
  test("they squeeze out of the joints of the floor, over Seven and not near to him", () => {
    const state = quiet({ ...waveOf(8, { cockroaches: "joints" }), ...DARK });
    const events = runUntil(state, () => roachesOf(state).every((r) => r.state !== "waiting"), 4);
    const joints = events.filter((event) => event.type === "cockroach-squeeze");
    expect(joints).toHaveLength(8);
    expect(joints.every(({ y }) => y > 0)).toBe(true);
  });

  test("they run in from both sides", () => {
    const state = quiet(waveOf(8, { cockroaches: "sides" }));
    const first = roachesOf(state).map(({ x }) => Math.sign(x));
    expect(new Set(first).size).toBe(2);
    runUntil(state, () => roachesOf(state).every(({ x }) => Math.abs(x) < 760), 5);
    expect(roachesOf(state).every(({ state: s }) => s !== "squeezing")).toBe(true);
  });

  test("they run in short dashes and gather around Seven, but keep away from him", () => {
    const state = quiet({ ...waveOf(8), ...DARK });
    const far = (roach: Cockroach) =>
      Math.hypot(roach.x - state.player.x, roach.y - state.player.y);
    let nearest = Infinity;
    const seen = new Set<string>();
    runUntil(
      state,
      () => {
        for (const roach of roachesOf(state)) {
          seen.add(roach.state);
          nearest = Math.min(nearest, far(roach));
        }
        return state.tick > ticksOf(8);
      },
      9,
    );
    expect(seen.has("dashing") && seen.has("stopping")).toBe(true);
    expect(nearest).toBeGreaterThan(110);
    const all = roachesOf(state).map(far);
    expect(all.reduce((sum, each) => sum + each, 0) / all.length).toBeLessThan(560);
  });
});

describe("the light", () => {
  test("in the light of a lamp it panics, and runs out of it", () => {
    const state = withLampsNow({ ...waveOf(1), ...DARK });
    const roach = roachesOf(state)[0]!;
    const lamp = state.lamps.find(({ y }) => Math.abs(y) < 250)!;
    Object.assign(roach, { x: lamp.x, y: lamp.y + 10, state: "stopping", lastTicks: 9999 });
    const events = runUntil(state, () => roach.state === "panicking", 1);
    expect(events.some(({ type }) => type === "cockroach-panic")).toBe(true);
    expect(damageOf(roach, "stone", 10)).toBeCloseTo(10 * COCKROACH.light.damage);
    runUntil(state, () => roach.state === "stopping", 3);
    expect(Math.hypot(roach.x - lamp.x, roach.y - lamp.y)).toBeGreaterThan(100);
    expect(damageOf(roach, "stone", 10)).toBe(10);
  });

  test("a flare breaks off a rush", () => {
    const state = withLampsNow({ ...waveOf(1), ...DARK });
    const roach = roachesOf(state)[0]!;
    const lamp = state.lamps.find(({ y }) => Math.abs(y) < 200)!;
    // Just out of the small pool of light.
    Object.assign(roach, { x: lamp.x + 200, y: lamp.y + 60, state: "shivering", lastTicks: 60 });
    flare(lamp, []);
    runUntil(state, () => roach.state === "panicking", 1);
    // The light follows it: it runs on until it is dark.
    runUntil(state, () => roach.state === "stopping", 4);
    expect(roach.state).toBe("stopping");
  });

  test("one that got behind Seven runs out of the bottom, and comes in again over him", () => {
    const { state, roach } = one(300, -330);
    state.player.y = -140;
    roach.lastTicks = 1;
    runUntil(state, () => roach.state === "waiting", 2);
    expect(roach.y).toBeLessThan(-FIELD.height / 2);
    runUntil(state, () => roach.state === "squeezing", 2);
    expect(roach.y).toBeGreaterThan(state.player.y);
  });

  test("a place without lamps is no light for it", () => {
    const { state, roach } = one(0, 150);
    const events = runUntil(state, () => state.tick > 120, 2);
    expect(events.some(({ type }) => type === "cockroach-panic")).toBe(false);
    expect(roach.state).toBe("stopping");
  });
});

/** The place of Seven at the start. */
const SEVEN = createState(1, waveOf(1)).player;

describe("the rush", () => {
  test("up to three shiver, run over the place of Seven, and come again through the floor", () => {
    const state = quiet(waveOf(6));
    roachesOf(state).forEach((roach, index) => {
      const x = index * 90 - 220;
      Object.assign(roach, { x, y: 120, state: "stopping", lastTicks: 9999 });
    });
    state.attacks.cockroach.ticks = 1;
    runUntil(state, () => roachesOf(state).some((r) => r.state === "shivering"), 1);
    const rushing = roachesOf(state).filter((r) => r.state === "shivering");
    expect(rushing).toHaveLength(COCKROACH.attack.together);
    expect(lineOf(rushing[0]!)).not.toBeNull();
    const events = runUntil(state, () => rushing.every((r) => r.state === "waiting"), 4);
    expect(events.filter(({ type }) => type === "cockroach-rush")).toHaveLength(3);
    state.attacks.cockroach.ticks = Infinity;
    runUntil(state, () => rushing.every((r) => r.state === "stopping"), 4);
    expect(lineOf(rushing[0]!)).toBeNull();
    expect(rushing.every(({ y }) => y > 0)).toBe(true);
  });

  test("it hurts Seven", () => {
    const { state, roach } = one(SEVEN.x, SEVEN.y + 250);
    state.player.immortal = false;
    Object.assign(roach, { state: "shivering", lastTicks: ticksOf(COCKROACH.attack.warnSeconds) });
    const events = runUntil(state, () => roach.state === "waiting", 3);
    expect(events.some(({ type }) => type === "player-hit")).toBe(true);
  });

  test("one that is too far away does not rush, and none rushes after the end", () => {
    const { state, roach } = one(740, 420);
    state.attacks.cockroach.ticks = 1;
    runUntil(state, () => state.attacks.cockroach.ticks > 1, 1);
    expect(roach.state).toBe("stopping");
    state.over = "won";
    const { ticks } = state.attacks.cockroach;
    step(state, NOTHING);
    expect(state.attacks.cockroach.ticks).toBe(ticks);
  });
});

describe("the body without a head", () => {
  test("a hit that would kill it pops its head off, with its loot, and the body runs on", () => {
    const { state, roach } = one(0, 150);
    const events = behead(state, roach);
    expect(events.map(({ type }) => type)).toEqual(["cockroach-headless"]);
    expect(roach.state).toBe("headless");
    expect(isLootless(roach)).toBe(true);
    expect(botIgnores(roach)).toBe(true);
    expect(botKeepOf(roach)).toBeGreaterThan(0);
    const ended = runUntil(state, () => state.enemies.length === 0, 4);
    expect(ended.filter(({ type }) => type === "enemy-died")).toHaveLength(1);
  });

  test("the last one of a wave drops all the pollen that is left", () => {
    const { state, roach } = one(0, 150);
    Object.assign(state.round, { budget: 7 });
    behead(state, roach);
    expect(state.dropped).toBe(7);
  });

  test("a weak hit only hurts it", () => {
    const { state, roach } = one(0, 150);
    hurt(state, roach, 10, []);
    expect(roach.state).toBe("stopping");
    expect(roach.hitPoints).toBe(COCKROACH.hitPoints - 10);
  });

  test("the second stone of the same shot does nothing; a later one ends it, with more pollen", () => {
    const { state, roach } = one(0, 150, waveOf(2));
    Object.assign(state.round, { budget: 100 });
    behead(state, roach);
    expect(hurt(state, roach, 24, [])).toBe(false);
    roach.stateTicks = ticksOf(0.5);
    const { dropped } = state;
    expect(hurt(state, roach, 24, [])).toBe(true);
    expect(state.dropped).toBe(dropped + COCKROACH.headless.pollen);
  });

  test("a level without pollen gives none for it", () => {
    const { state, roach } = one(0, 150);
    Object.assign(state.round, { budget: 0 });
    behead(state, roach);
    roach.stateTicks = ticksOf(0.5);
    const { dropped } = state;
    hurt(state, roach, 24, []);
    expect(state.dropped).toBe(dropped);
  });

  test("the fire that killed the head goes out", () => {
    const state = quiet(waveOf(2));
    const [roach, other] = roachesOf(state);
    for (const each of [roach!, other!]) Object.assign(each, { x: 0, y: 100, state: "stopping" });
    ignite(state, roach!, 20);
    ignite(state, other!, 20);
    behead(state, roach!);
    expect(state.burns.map(({ ticks }) => ticks > 0)).toEqual([false, true]);
  });

  test("it does not hold up the end of the wave, and the progress is full", () => {
    const state = createState(1, waveOf(1), { next: [waveOf(1)] });
    const roach = roachesOf(state)[0]!;
    Object.assign(roach, { x: 0, y: 150, state: "stopping", lastTicks: 9999 });
    behead(state, roach);
    expect(roundProgress(state)).toBe(0.5);
    const events = step(state, NOTHING);
    expect(events).toContainEqual({ type: "wave-done", number: 1 });
    expect(state.enemies).toHaveLength(1);
  });

  test("it bumps off the edges and off the others, and leaves the bottom of the field", () => {
    const state = quiet(waveOf(3));
    const [roach, other, waiting] = roachesOf(state);
    Object.assign(other!, { x: 100, y: 100, state: "stopping", lastTicks: 9999 });
    waiting!.delayTicks = Infinity;
    const run = (place: Partial<Cockroach>) => {
      Object.assign(roach!, { state: "headless", stateTicks: 0, lastTicks: 9999 }, place);
      return runUntil(state, () => roach!.stateTicks > 30, 1);
    };
    const bump = (events: SimEvent[]) => events.some(({ type }) => type === "cockroach-bump");
    expect(bump(run({ x: 70, y: 100, aimX: 1, aimY: 0 }))).toBe(true);
    expect(bump(run({ x: 740, y: 0, aimX: 1, aimY: 0 }))).toBe(true);
    expect(bump(run({ x: 0, y: 390, aimX: 0, aimY: 1 }))).toBe(true);
    run({ x: 0, y: state.player.y - 40, aimX: 0.1, aimY: -1 });
    expect(roach!.aimY).toBeGreaterThan(0);
  });
});
