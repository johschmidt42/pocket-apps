import { InstancedMesh } from "three";
import { beforeEach, describe, expect, test, vi } from "vitest";
import { BOSS_DEATH } from "../content/boss-death.ts";
import { DEATHWATCH as BOSS, type DeathwatchAttack } from "../content/deathwatch.ts";
import { BOSS_WAVES, FIRST_WAVE } from "../content/waves.ts";
import { newBarrel } from "../sim/deathwatch-barrel.ts";
import { newClock } from "../sim/deathwatch-clock.ts";
import { dropHands, hangPendulum } from "../sim/deathwatch-things.ts";
import { deathwatchOf } from "../sim/deathwatch.ts";
import type { SimEvent } from "../sim/events.ts";
import { createState, type Deathwatch, type GameState } from "../sim/state.ts";
import { runUntil } from "../sim/testing.ts";
import { knocksNow } from "./deathwatch-barrel-view.ts";
import { hotNails } from "./deathwatch-clock-view.ts";
import { cuckooAt } from "./deathwatch-end-view.ts";
import { BIG, bigFrameOf, frameOf, paintDeathwatchSheet, SMALL } from "./deathwatch-painter.ts";
import { clockTremble } from "./deathwatch-pose.ts";
import { createDeathwatchView, type DeathwatchView } from "./deathwatch-view.ts";

beforeEach(() => {
  // jsdom has no 2D canvas.
  const gradient = { addColorStop: vi.fn() };
  const context = new Proxy({}, { get: () => vi.fn(() => gradient), set: () => true });
  vi.spyOn(HTMLCanvasElement.prototype, "getContext").mockReturnValue(context as never);
});

/** The fight. Nothing can hurt Seven. */
function fight(changes: Partial<Deathwatch> = {}) {
  const state = createState(1, BOSS_WAVES.deathwatch, { again: true });
  Object.assign(state.player, { x: 0, y: -250, immortal: true });
  const boss = deathwatchOf(state)!;
  Object.assign(boss, changes);
  return { state, boss };
}

/** It sits in its barrel, and its next attack is this one. */
function inBarrel(attack: DeathwatchAttack) {
  const attacks: readonly DeathwatchAttack[] = BOSS.phases[1].attacks;
  return fight({
    ...{ barrel: newBarrel(BOSS.barrel.y), state: "inside", stateTicks: 1, attackTicks: 1 },
    attacks: attacks.indexOf(attack),
  });
}

/** It flies, and its next attack is this one. */
function inFlight(attack: DeathwatchAttack) {
  const attacks: readonly DeathwatchAttack[] = BOSS.phases[3].attacks;
  const now = fight({
    ...{ barrel: null, state: "hovering", stateTicks: 1, phase: 3, attackTicks: 1 },
    ...{ x: 0, y: 185, attacks: attacks.indexOf(attack) },
  });
  hangPendulum(now.state);
  return now;
}

const BATCHES = ["floor", "cuts", "low", "hot", "hands", "low-big", "barrel", "holes", "top"];

/** One picture: the number of the sprites in each batch (an empty batch has 1). */
function picture(view: DeathwatchView, state: GameState, events: SimEvent[] = [], seconds = 0.016) {
  view.update(state, { alpha: 0.5, seconds, events });
  const counts: Record<string, number> = {};
  for (const name of [...BATCHES, "top-big"])
    for (const group of [view.floor, view.object]) {
      const mesh = group.getObjectByName(`deathwatch-${name}`);
      if (mesh instanceof InstancedMesh) counts[name] = mesh.count;
    }
  return counts as Record<
    "low" | "low-big" | "holes" | "top" | "top-big" | "hands" | "cuts",
    number
  >;
}

/** Runs the fight until the boss is in this state for some ticks. */
function until(now: ReturnType<typeof fight>, state: Deathwatch["state"], ticks = 10) {
  return runUntil(now.state, () => now.boss.state === state && now.boss.stateTicks >= ticks);
}

describe("the pictures of the Deathwatch", () => {
  test("paints each picture one time, and only when the boss comes", () => {
    const view = createDeathwatchView();
    view.update(createState(1, FIRST_WAVE), { alpha: 0, seconds: 0.016, events: [] });
    expect(view.object.children).toHaveLength(0);
    const { state } = fight();
    picture(view, state);
    expect(view.object.children).toHaveLength(8);
    expect(view.floor.children).toHaveLength(2);
    expect(paintDeathwatchSheet(SMALL, 10).width).toBe(10 * SMALL.length);
    expect(frameOf("heart")).toBe(SMALL.indexOf("heart"));
    expect(bigFrameOf("cuckoo")).toBe(BIG.indexOf("cuckoo"));
    view.dispose();
  });

  test("shows the entrance: the eyes in the knot, and a crack that grows with each knock", () => {
    const now = fight();
    const view = createDeathwatchView();
    until(now, "entering", 1);
    expect(picture(view, now.state).top).toBe(1);
    until(now, "noticing", 60);
    expect(picture(view, now.state).top).toBe(3);
    view.dispose();
  });

  test("shows the knocks, then the broken boards around the head; a hole stays there", () => {
    const now = inBarrel("knock");
    const view = createDeathwatchView();
    until(now, "inside", 1);
    const before = picture(view, now.state);
    until(now, "knocking", 60);
    expect(knocksNow(now.boss).count).toBe(1);
    expect(picture(view, now.state).low).toBe(before.low + 1);
    until(now, "peeking", 40);
    expect(picture(view, now.state).holes).toBe(before.holes + 1);
    until(now, "knocking", 2);
    expect(picture(view, now.state).holes).toBe(before.holes + 1);
    view.reset();
    expect(picture(view, now.state).holes).toBe(before.holes);
    view.dispose();
  });

  test("shows the holes in the staves, and the cracks in a weak one", () => {
    const { state, boss } = inBarrel("knock");
    const view = createDeathwatchView();
    const before = picture(view, state);
    const { staves } = boss.barrel!;
    staves[1] = 0;
    staves[7] = 10;
    const one = picture(view, state);
    expect(one.holes).toBe(before.holes + 2);
    expect(one.top).toBe(before.top + 1);
    // Two holes side by side: no wood is left between them.
    staves[4] = 0;
    expect(picture(view, state).holes).toBe(before.holes + 5);
    view.dispose();
  });

  test("shows the feelers, the cork that pushes, the wine, and the hearts of its love", () => {
    const listens = inBarrel("listen");
    const view = createDeathwatchView();
    until(listens, "inside", 1);
    const rest = picture(view, listens.state);
    until(listens, "listening", 40);
    const feels = picture(view, listens.state);
    expect(feels.low).toBe(rest.low + 2);
    expect(feels.holes).toBeLessThanOrEqual(rest.holes);
    Object.assign(listens.boss, { state: "lovesick", stateTicks: 30, out: 1 });
    expect(picture(view, listens.state).top).toBeGreaterThanOrEqual(4);
    const corks = inBarrel("cork");
    until(corks, "corking", 100);
    const pushes = picture(view, corks.state);
    until(corks, "spouting", 60);
    const wine = picture(view, corks.state);
    expect(wine.low).toBe(pushes.low + 3);
    view.dispose();
  });

  test("shows the barrel that bursts, then the clock as it falls together", () => {
    const { state, boss } = fight({ state: "bursting", stateTicks: 20, clock: newClock() });
    const burst: SimEvent = { type: "deathwatch-burst", x: 0, y: 120, turn: 0.3 };
    boss.barrel = null;
    const view = createDeathwatchView();
    const flies = picture(view, state, [burst]);
    expect(flies.top).toBe(BOSS.barrel.rows * BOSS.barrel.columns);
    expect(flies["top-big"]).toBe(4);
    dropHands(state);
    boss.stateTicks = 290;
    const stands = picture(view, state, [], 3);
    expect(stands.hands).toBe(2);
    expect(stands.low).toBeGreaterThanOrEqual(10);
    expect(stands.top).toBe(1);
    boss.state = "tearing";
    expect(picture(view, state).hands).toBe(2);
    view.dispose();
  });

  test("the nails say where the hands go, and where a ring has no gap", () => {
    const clock = newClock();
    const { state, boss } = fight({ barrel: null, state: "ticking", stateTicks: 5, clock });
    clock.ticks = 50;
    expect(hotNails(boss, clock).flatMap((heat, hour) => (heat > 0 ? [hour] : []))).toEqual([2]);
    clock.next = [];
    clock.move = { ...clock.move, long: 2, short: -2 };
    expect(hotNails(boss, clock).flatMap((heat, hour) => (heat > 0 ? [hour] : []))).toEqual([3, 7]);
    const view = createDeathwatchView();
    const before = picture(view, state);
    Object.assign(boss, { state: "striking", stateTicks: 40, rings: [] });
    Object.assign(clock, { strikes: 2, gap: 6 });
    expect(hotNails(boss, clock).filter((heat) => heat === 0)).toHaveLength(3);
    boss.rings = [{ radius: 300, prevRadius: 297, gap: 6 }];
    expect(picture(view, state).low).toBeGreaterThan(before.low + 15);
    Object.assign(clock, { strikes: 0 });
    expect(Math.max(...hotNails(boss, clock))).toBe(0);
    view.dispose();
  });

  test("shows the pendulum, its ride, and the stars of a dizzy beetle", () => {
    const now = inFlight("ride");
    const view = createDeathwatchView();
    until(now, "riding", 100);
    const rides = picture(view, now.state);
    expect(rides["low-big"]).toBe(1);
    expect(rides.cuts).toBeGreaterThan(5);
    until(now, "dizzy", 20);
    expect(picture(view, now.state).top).toBeGreaterThanOrEqual(4);
    view.dispose();
  });

  test("at its end, the disc falls, the doors open, and a cuckoo comes out on a spring", () => {
    const { state, boss } = inFlight("chime");
    const view = createDeathwatchView();
    picture(view, state);
    state.enemies = [];
    const died: SimEvent = { type: "enemy-died", id: boss.id, kind: "deathwatch", x: 0, y: 300 };
    expect(picture(view, state, [died])["low-big"]).toBe(1);
    const opens = picture(view, state, [], BOSS_DEATH.blastSeconds + 0.3);
    expect(opens["low-big"]).toBe(4);
    expect(opens["top-big"]).toBe(1);
    expect(opens.top).toBe(5);
    view.reset();
    expect(picture(view, state)["low-big"]).toBe(1);
    view.dispose();
  });
});

test("the cuckoo calls three times, then it looks around, then it is over", () => {
  const { calls, callSeconds } = BOSS.cuckoo;
  let count = 0;
  for (let t = 0, before = false; t < calls * callSeconds + 0.5; t += 0.02) {
    const { calls: now } = cuckooAt(t);
    if (now && !before) count += 1;
    before = now;
  }
  expect(count).toBe(calls);
  expect(cuckooAt(0).out).toBe(0);
  expect(cuckooAt(calls * callSeconds + 0.1)).toEqual({ out: 1, calls: false, over: false });
  expect(cuckooAt(60).over).toBe(true);
});

test("the beetle trembles before a jump of the hands, and strikes until it is out of breath", () => {
  const clock = newClock();
  const { boss } = fight({ barrel: null, state: "ticking", clock });
  expect(clockTremble(boss)).toBe(0);
  clock.ticks = 1000;
  expect(clockTremble(boss)).toBe(1);
  Object.assign(boss, { state: "striking", stateTicks: 300, fired: 0 });
  clock.strikes = 0;
  expect(clockTremble(boss)).toBe(0);
  clock.strikes = 2;
  expect(clockTremble(boss)).toBe(1);
  boss.state = "raging";
  expect(clockTremble(boss)).toBe(0);
  boss.clock = null;
  expect(clockTremble(boss)).toBe(0);
});
