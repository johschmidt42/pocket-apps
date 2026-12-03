import { expect, test } from "vitest";
import { CAPSULE, LOOT, MAX_LEVEL } from "../content/tuning.ts";
import { FIRST_ANTS } from "../content/waves.ts";
import type { SimEvent } from "./events.ts";
import { FIELD, TICKS_PER_SECOND } from "./field.ts";
import { NO_INPUT } from "./input.ts";
import { dropLoot, dropShower } from "./loot.ts";
import { createState, type GameState, type Loot } from "./state.ts";
import { step } from "./step.ts";

const FLOOR = -FIELD.height / 2;

/** A game with one ant far away that never spits, and Seven in the bottom left corner. */
function emptyField(): GameState {
  const state = createState(1, { ants: { ...FIRST_ANTS, columns: 1, rows: 1, swayDistance: 0 } });
  state.enemies[0]!.state = "formation";
  state.player.x = -700;
  state.player.y = -400;
  return state;
}

/** One grain of pollen at this place, with no speed. */
function grainAt(x: number, y: number, grains = 1): Loot {
  return {
    kind: "pollen",
    x,
    y,
    prevX: x,
    prevY: y,
    speedX: 0,
    speedY: 0,
    grains,
    radius: 9,
    bounces: 0,
    restTicks: 0,
  };
}

/** A weapon capsule at this place. It sinks. */
function capsuleAt(x: number, y: number): Loot {
  return {
    ...grainAt(x, y, 0),
    kind: "capsule",
    speedY: -CAPSULE.speed,
    radius: CAPSULE.radius,
  };
}

/** Runs the sim. A random number is never this small, so the ant does not spit. */
function run(state: GameState, seconds: number): SimEvent[] {
  const events: SimEvent[] = [];
  for (let tick = 0; tick < Math.round(seconds * TICKS_PER_SECOND); tick++) {
    state.seed = 0;
    events.push(...step(state, NO_INPUT));
  }
  return events;
}

test("about each fourth dead enemy with no capsule drops pollen, most of the time one grain", () => {
  const state = emptyField();
  const deaths = 4000;
  for (let death = 0; death < deaths; death++) dropLoot(state, 0, 0);
  const pollen = state.loot.filter((piece) => piece.kind === "pollen");
  const capsules = state.loot.length - pollen.length;
  const share = pollen.length / (deaths - capsules);
  expect(share).toBeGreaterThan(LOOT.chance - 0.03);
  expect(share).toBeLessThan(LOOT.chance + 0.03);

  const part = (grains: number) =>
    pollen.filter((clump) => clump.grains === grains).length / pollen.length;
  expect(part(1)).toBeCloseTo(0.6, 1);
  expect(part(2)).toBeCloseTo(0.25, 1);
  expect(part(3)).toBeCloseTo(0.1, 1);
  expect(part(4)).toBeCloseTo(0.05, 1);
  expect(part(1) + part(2) + part(3) + part(4)).toBeCloseTo(1);
  // A bigger clump has a bigger radius.
  const radius = (grains: number) => pollen.find((clump) => clump.grains === grains)!.radius;
  expect(radius(4)).toBeGreaterThan(radius(1));
});

test("a weapon capsule comes by chance, and for sure after some enemies with no capsule", () => {
  const state = emptyField();
  const deaths = 4000;
  let longest = 0;
  let since = 0;
  for (let death = 0; death < deaths; death++) {
    const before = state.loot.filter((piece) => piece.kind === "capsule").length;
    dropLoot(state, 0, 0);
    const dropped = state.loot.filter((piece) => piece.kind === "capsule").length > before;
    since = dropped ? 0 : since + 1;
    longest = Math.max(longest, since);
  }
  const capsules = state.loot.filter((piece) => piece.kind === "capsule").length;
  // More than the chance alone, because of the capsule that comes for sure.
  expect(capsules / deaths).toBeGreaterThan(CAPSULE.chance);
  expect(capsules / deaths).toBeLessThan(CAPSULE.chance + 0.08);
  expect(longest).toBe(CAPSULE.atLeastEvery - 1);
});

test("a capsule sinks straight down, does not hop and leaves the field at the bottom", () => {
  const state = emptyField();
  const capsule = capsuleAt(300, 0);
  state.loot.push(capsule);
  run(state, 1);
  expect(capsule.x).toBe(300);
  expect(capsule.y).toBeCloseTo(-CAPSULE.speed, 0);
  expect(capsule.bounces).toBe(0);
  run(state, 3);
  expect(state.loot).toHaveLength(0);
  expect(state.player.level).toBe(1);
});

test("a capsule makes the weapons one level stronger", () => {
  const state = emptyField();
  state.loot.push(capsuleAt(state.player.x + 10, state.player.y));
  const events = run(state, 1 / TICKS_PER_SECOND);
  expect(state.player.level).toBe(2);
  expect(state.score).toBe(0);
  expect(events).toContainEqual(expect.objectContaining({ type: "capsule-collected", level: 2 }));
});

test("the magnet pulls a capsule to Seven too", () => {
  const state = emptyField();
  state.loot.push(capsuleAt(state.player.x + LOOT.magnetDistance - 10, state.player.y + 20));
  run(state, 0.4);
  expect(state.loot).toHaveLength(0);
  expect(state.player.level).toBe(2);
});

test("at the highest level, a capsule gives points", () => {
  const state = emptyField();
  state.player.level = MAX_LEVEL;
  state.loot.push(capsuleAt(state.player.x, state.player.y));
  const events = run(state, 1 / TICKS_PER_SECOND);
  expect(state.player.level).toBe(MAX_LEVEL);
  expect(state.score).toBe(CAPSULE.scoreAtMaxLevel);
  expect(events).toContainEqual(
    expect.objectContaining({ type: "capsule-collected", level: MAX_LEVEL }),
  );
});

test("the shares of the clumps add up to all drops", () => {
  const sum = LOOT.clumps.reduce((total, [, share]) => total + share, 0);
  expect(sum).toBeCloseTo(1);
});

test("counts the grains of pollen that the enemies dropped", () => {
  const state = createState(1, { ants: FIRST_ANTS });
  for (let enemy = 0; enemy < 40; enemy++) dropLoot(state, 0, 0);
  const grains = state.loot.reduce((sum, piece) => sum + piece.grains, 0);
  expect(grains).toBeGreaterThan(0);
  expect(state.dropped).toBe(grains);
});

test("a dead boss drops a capsule and a shower of pollen, but no capsule in a game without capsules", () => {
  const state = createState(1, { ants: FIRST_ANTS });
  dropShower(state, 0, 0, 10);
  expect(state.loot.filter((piece) => piece.kind === "capsule")).toHaveLength(1);
  expect(state.dropped).toBe(state.loot.reduce((sum, piece) => sum + piece.grains, 0));
  const campaign = createState(1, { ants: FIRST_ANTS }, { upgrades: 0 });
  dropShower(campaign, 0, 0, 10);
  expect(campaign.loot.filter((piece) => piece.kind === "capsule")).toHaveLength(0);
  expect(campaign.loot).toHaveLength(10);
});

test("a dead ant can drop pollen at its place", () => {
  // With this seed, the first death drops pollen.
  const seed = Array.from({ length: 50 }, (_, index) => index + 1).find((candidate) => {
    const state = emptyField();
    state.seed = candidate;
    dropLoot(state, 5, 6);
    return state.loot.length === 1;
  });
  expect(seed).toBeDefined();
});

test("a clump falls, hops at the bottom edge each time less high, lies still and goes away", () => {
  const state = emptyField();
  const clump = grainAt(300, 0);
  state.loot.push(clump);

  /** The highest place of each flight between two contacts with the bottom edge. */
  const tops: number[] = [];
  let top = -Infinity;
  let bounces = 0;
  for (let tick = 0; tick < 8 * TICKS_PER_SECOND && clump.restTicks === 0; tick++) {
    run(state, 1 / TICKS_PER_SECOND);
    top = Math.max(top, clump.y);
    if (clump.bounces > bounces) {
      bounces = clump.bounces;
      tops.push(top);
      top = -Infinity;
    }
  }
  expect(clump.bounces).toBe(LOOT.bounces);
  // The first top is the start. Each hop after it is lower.
  expect(tops).toHaveLength(3);
  expect(tops[1]).toBeLessThan(tops[0]!);
  expect(tops[2]).toBeLessThan(tops[1]!);
  expect(tops[2]).toBeGreaterThan(FLOOR + 20);

  // It lies at the bottom edge now.
  expect(clump.y).toBeCloseTo(FLOOR + clump.radius);
  run(state, LOOT.restSeconds - 0.1);
  expect(state.loot).toContain(clump);
  run(state, 0.2);
  expect(state.loot).toHaveLength(0);
  expect(state.score).toBe(0);
});

test("the side edges of the field send a clump back", () => {
  const state = emptyField();
  const clump = { ...grainAt(FIELD.width / 2 - 20, 300), speedX: 400 };
  state.loot.push(clump);
  run(state, 0.3);
  expect(clump.speedX).toBeLessThan(0);
  expect(clump.x).toBeLessThanOrEqual(FIELD.width / 2 - clump.radius);
});

test("Seven collects a clump that he touches: each grain is one point", () => {
  const state = emptyField();
  state.loot.push(grainAt(state.player.x + 15, state.player.y, 3));
  const events = run(state, 1 / TICKS_PER_SECOND);
  expect(state.loot).toHaveLength(0);
  expect(state.score).toBe(3);
  expect(events).toContainEqual(expect.objectContaining({ type: "loot-collected", grains: 3 }));
});

test("near Seven, a clump flies to him", () => {
  const state = emptyField();
  const clump = grainAt(state.player.x + LOOT.magnetDistance - 5, state.player.y + 10);
  state.loot.push(clump);
  run(state, 2 / TICKS_PER_SECOND);
  expect(clump.x).toBeLessThan(state.player.x + LOOT.magnetDistance - 10);
  run(state, 0.3);
  expect(state.loot).toHaveLength(0);
  expect(state.score).toBe(1);
});

test("a clump that is far from Seven does not fly to him", () => {
  const state = emptyField();
  const clump = grainAt(state.player.x + LOOT.magnetDistance + 60, FLOOR + 9);
  state.loot.push(clump);
  run(state, 0.1);
  expect(clump.x).toBe(state.player.x + LOOT.magnetDistance + 60);
});

test("a dead Seven collects nothing", () => {
  const state = emptyField();
  state.over = "lost";
  state.loot.push(grainAt(state.player.x, state.player.y));
  run(state, 0.2);
  expect(state.score).toBe(0);
});
