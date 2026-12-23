import { expect, test } from "vitest";
import { type BossHeart, DROPS, type DropKind } from "../content/drops.ts";
import { BOSS_DEATH } from "../content/boss-death.ts";
import { LOOT, PLAYER } from "../content/tuning.ts";
import { FIRST_ANTS } from "../content/waves.ts";
import { createBot } from "./bot.ts";
import { heartWaits } from "./drops.ts";
import { ticksOf } from "./enemy-helpers.ts";
import type { SimEvent } from "./events.ts";
import { FIELD, TICKS_PER_SECOND } from "./field.ts";
import { NO_INPUT } from "./input.ts";
import { startLesson } from "./lesson.ts";
import { dropFactorOf, dropLoot, dropShower, isAmberPulling, moveShowers } from "./loot.ts";
import { createState, type DropLoot, type GameState, type Loot, type Pollen } from "./state.ts";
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
function grainAt(x: number, y: number, grains = 1): Pollen {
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

/** A drop in its bubble at this place. It sinks. */
function dropAt(x: number, y: number, drop: DropKind = "rush"): DropLoot {
  return {
    kind: "drop",
    drop,
    homeX: x,
    age: 0,
    x,
    y,
    prevX: x,
    prevY: y,
    speedX: 0,
    speedY: -DROPS.speed,
    radius: DROPS.radius,
  };
}

/** The grains of all pollen on the field. */
function grainsIn(loot: Loot[]): number {
  return loot.reduce((sum, piece) => sum + (piece.kind === "pollen" ? piece.grains : 0), 0);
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

test("about each fourth dead enemy with no drop drops pollen, most of the time one grain", () => {
  const state = emptyField();
  const deaths = 4000;
  for (let death = 0; death < deaths; death++) dropLoot(state, 0, 0, []);
  const pollen = state.loot.filter((piece) => piece.kind === "pollen");
  const drops = state.loot.length - pollen.length;
  const share = pollen.length / (deaths - drops);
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

test("a drop comes by chance, and for sure after some enemies with no drop", () => {
  const state = emptyField();
  const deaths = 4000;
  let longest = 0;
  let since = 0;
  const drops = () => state.loot.filter((piece) => piece.kind === "drop").length;
  for (let death = 0; death < deaths; death++) {
    const before = drops();
    dropLoot(state, 0, 0, []);
    since = drops() > before ? 0 : since + 1;
    longest = Math.max(longest, since);
  }
  // More than the chance alone, because of the drop that comes for sure: about each 16th.
  expect(drops() / deaths).toBeGreaterThan(DROPS.chance);
  expect(drops() / deaths).toBeLessThan(1 / 12);
  expect(longest).toBe(DROPS.atLeastEvery - 1);
});

test("a charge has its own chance and its own count, only while Seven lacks one", () => {
  const state = emptyField();
  const charges = () =>
    state.loot.filter((piece) => piece.kind === "drop" && piece.drop === "charge").length;
  const deaths = 4000;
  // With all charges, none comes, and none of the other drops is one.
  for (let death = 0; death < deaths; death++) dropLoot(state, 0, 0, []);
  expect(charges()).toBe(0);
  expect(state.sinceCharge).toBe(0);
  const others = state.loot.filter((piece) => piece.kind === "drop").length;
  state.loot = [];
  state.player.charges = 0;
  for (let death = 0; death < deaths; death++) dropLoot(state, 0, 0, []);
  expect(deaths / charges()).toBeGreaterThan(75);
  expect(deaths / charges()).toBeLessThan(120);
  // The other drops come as often as before.
  const rest = state.loot.filter((piece) => piece.kind === "drop").length - charges();
  expect(Math.abs(rest - others)).toBeLessThan(others * 0.4);
});

test("the lucky clover lets more drops come, and says which of them came only through it", () => {
  const dropsWith = (talismans: GameState["player"]["talismans"]) => {
    const state = emptyField();
    state.player.talismans = talismans;
    const events: SimEvent[] = [];
    for (let death = 0; death < 4000; death++) dropLoot(state, 0, 0, events);
    const drops = state.loot.filter((piece) => piece.kind === "drop").length;
    const clover = events.filter(
      (event) => event.type === "talisman-worked" && event.talisman === "clover",
    ).length;
    return { drops, clover };
  };
  const plain = dropsWith([]);
  const lucky = dropsWith(["clover"]);
  expect(plain.clover).toBe(0);
  expect(lucky.drops).toBeGreaterThan(plain.drops * 1.2);
  // About the drops more than without it: the others came by the plain chance, or for sure.
  expect(lucky.clover).toBeGreaterThan(0);
  expect(lucky.clover).toBeLessThan(lucky.drops - plain.drops * 0.6);
  expect(dropFactorOf(emptyField())).toBe(1);
});

test("rubbed amber says when it pulls a piece that the plain magnet would not reach", () => {
  const state = emptyField();
  const far = grainAt(state.player.x + LOOT.magnetDistance + 60, state.player.y);
  state.loot.push(far);
  expect(isAmberPulling(state)).toBe(false);
  state.player.talismans = ["amber"];
  expect(isAmberPulling(state)).toBe(true);
  far.x = state.player.x + LOOT.magnetDistance - 10;
  expect(isAmberPulling(state)).toBe(false);
  far.x = state.player.x + LOOT.magnetDistance + 60;
  state.over = "lost";
  expect(isAmberPulling(state)).toBe(false);
});

test("no drop comes by chance while the steps of a lesson run: a lesson brings its own", () => {
  const state = emptyField();
  startLesson(state, [{ kind: "collect" }]);
  for (let death = 0; death < 200; death++) dropLoot(state, 0, 0, []);
  expect(state.loot.some((piece) => piece.kind === "drop")).toBe(false);
});

test("a game with no drops has no drops", () => {
  const state = createState(1, { ants: FIRST_ANTS }, { drops: 0 });
  for (let death = 0; death < 200; death++) dropLoot(state, 0, 0, []);
  expect(state.loot.some((piece) => piece.kind === "drop")).toBe(false);
});

test("a drop sinks in its bubble, sways to the sides, does not hop and leaves the field at the bottom", () => {
  const state = emptyField();
  const drop = dropAt(300, 0);
  state.loot.push(drop);
  let farthest = 0;
  for (let tick = 0; tick < TICKS_PER_SECOND; tick++) {
    run(state, 1 / TICKS_PER_SECOND);
    farthest = Math.max(farthest, Math.abs(drop.x - 300));
  }
  expect(farthest).toBeGreaterThan(DROPS.sway.width * 0.8);
  expect(drop.y).toBeCloseTo(-DROPS.speed, 0);
  run(state, 5);
  expect(state.loot).toHaveLength(0);
});

test("Seven catches a drop that he touches: the rush of sugar starts", () => {
  const state = emptyField();
  state.loot.push(dropAt(state.player.x + 10, state.player.y));
  const events = run(state, 1 / TICKS_PER_SECOND);
  expect(state.loot).toHaveLength(0);
  expect(state.player.rushTicks).toBeGreaterThan(0);
  expect(state.score).toBe(0);
  expect(events).toContainEqual({
    type: "drop-caught",
    kind: "rush",
    x: state.player.x + 10,
    y: state.player.y,
    gained: 1,
  });
});

test("the magnet pulls a drop to Seven too", () => {
  const state = emptyField();
  state.loot.push(dropAt(state.player.x + LOOT.magnetDistance - 10, state.player.y + 20, "shield"));
  run(state, 0.4);
  expect(state.loot).toHaveLength(0);
  expect(state.player.shieldTicks).toBeGreaterThan(0);
});

test("the shares of the clumps add up to all drops", () => {
  const sum = LOOT.clumps.reduce((total, [, share]) => total + share, 0);
  expect(sum).toBeCloseTo(1);
});

test("counts the grains of pollen that the enemies dropped", () => {
  const state = createState(1, { ants: FIRST_ANTS });
  for (let enemy = 0; enemy < 40; enemy++) dropLoot(state, 0, 0, []);
  const grains = grainsIn(state.loot);
  expect(grains).toBeGreaterThan(0);
  expect(state.dropped).toBe(grains);
});

test("a dead boss drops a shower of pollen when it bursts, and no drop: the fight is over", () => {
  const state = createState(1, { ants: FIRST_ANTS });
  dropShower(state, 0, 0, 10);
  const blast = ticksOf(BOSS_DEATH.blastSeconds);
  for (let tick = 1; tick < blast; tick++) moveShowers(state);
  expect(state.loot).toHaveLength(0);
  moveShowers(state);
  expect(state.showers).toHaveLength(0);
  expect(state.loot).toHaveLength(10);
  expect(state.loot.every((piece) => piece.kind === "pollen")).toBe(true);
  expect(state.dropped).toBe(grainsIn(state.loot));
});

test("in the campaign, drops come about two times as often while Seven has 3 spots or fewer", () => {
  /** The most dead ants until a drop comes: then it comes for sure. */
  const waitOf = (spots: number) => {
    const state = createState(1, { ants: FIRST_ANTS }, { rareSpots: true });
    state.player.spots = spots;
    // With enough seeds, one of them never gives a drop by chance before.
    let longest = 0;
    for (let seed = 1; seed < 50; seed++) {
      state.seed = seed;
      state.sinceDrop = 0;
      let deaths = 0;
      while (state.loot.every((piece) => piece.kind !== "drop")) {
        dropLoot(state, 0, 0, []);
        deaths += 1;
      }
      longest = Math.max(longest, deaths);
      state.loot = [];
    }
    return longest;
  };
  expect(waitOf(4)).toBe(DROPS.atLeastEvery);
  expect(waitOf(3)).toBe(Math.ceil(DROPS.atLeastEvery / DROPS.fewSpots.chance));
});

test("a dead ant can drop pollen at its place", () => {
  // With this seed, the first death drops pollen.
  const seed = Array.from({ length: 50 }, (_, index) => index + 1).find((candidate) => {
    const state = emptyField();
    state.seed = candidate;
    dropLoot(state, 5, 6, []);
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
  expect(tops).toHaveLength(LOOT.bounces);
  for (let index = 1; index < tops.length; index++)
    expect(tops[index]).toBeLessThan(tops[index - 1]!);
  expect(tops.at(-1)).toBeGreaterThan(FLOOR + 20);

  // It lies at the bottom edge now.
  expect(clump.y).toBeCloseTo(FLOOR + clump.radius);
  run(state, LOOT.restSeconds - 0.1);
  expect(state.loot).toContain(clump);
  run(state, 0.2);
  expect(state.loot).toHaveLength(0);
  expect(state.score).toBe(0);
});

test("the pollen of a dead boss does not go away: what Seven does not fetch flies to him", () => {
  const state = emptyField();
  Object.assign(state.player, { x: -600, y: 300 });
  dropShower(state, 500, 0, 6);
  run(state, 8);
  // It lies still for much longer than other pollen, and all of it is there.
  const all = grainsIn(state.loot);
  expect(all).toBeGreaterThan(0);
  expect(state.score).toBe(0);
  run(state, 6);
  expect(state.loot).toHaveLength(0);
  expect(state.score).toBe(all);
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

test("rubbed amber pulls the clumps from farther away", () => {
  const state = emptyField();
  state.player.talismans = ["amber"];
  state.loot.push(grainAt(state.player.x + LOOT.magnetDistance + 60, state.player.y));
  run(state, 0.5);
  expect(state.score).toBe(1);
});

test("rubbed amber does not pull the bubbles: only the plain magnet does (the user, 2026-12-21)", () => {
  const state = emptyField();
  state.player.talismans = ["amber"];
  const bubble = dropAt(state.player.x + LOOT.magnetDistance + 60, state.player.y);
  state.loot.push(bubble);
  expect(isAmberPulling(state)).toBe(false);
  run(state, 0.1);
  // It sways to the sides on its way down, but its home does not go to Seven.
  expect(bubble.homeX).toBe(state.player.x + LOOT.magnetDistance + 60);
});

test("a dead Seven collects nothing", () => {
  const state = emptyField();
  state.over = "lost";
  state.loot.push(grainAt(state.player.x, state.player.y));
  run(state, 0.2);
  expect(state.score).toBe(0);
});

test("an end boss drops a heart when it bursts: it waits in the field, and it gives Seven all his spots back", () => {
  const state = createState(1, { ants: FIRST_ANTS }, { heart: "heart" });
  state.enemies = [];
  state.over = "won";
  state.player.spots = 2;
  state.player.x = -700;
  // The boss died out of the field, at the bottom right: the heart comes to the place where Seven can take it.
  dropShower(state, 900, -500, 3);
  const heart = () => state.loot.find((piece) => piece.kind === "drop");
  expect(heartWaits(state)).toBe(false);
  for (let tick = 0; tick < 30 * TICKS_PER_SECOND; tick++) step(state, NO_INPUT);
  expect(heartWaits(state)).toBe(true);
  expect(heart()).toMatchObject({ drop: "heart", radius: DROPS.heart.radius });
  expect(heart()!.y).toBeCloseTo(DROPS.heart.y);
  expect(Math.abs(heart()!.x)).toBeLessThan(FIELD.width / 2 - 100);
  state.player.x = heart()!.x;
  state.player.y = heart()!.y;
  const events = step(state, NO_INPUT);
  expect(events).toContainEqual(expect.objectContaining({ type: "drop-caught", kind: "heart" }));
  expect(state.player.spots).toBe(PLAYER.spots);
  expect(heartWaits(state)).toBe(false);
});

test("the bot flies to the heart of an end boss, and a boss of the free play drops none", () => {
  const fight = (heart: BossHeart | null) => {
    const state = createState(1, { ants: FIRST_ANTS }, { heart });
    state.enemies = [];
    state.over = "won";
    dropShower(state, 300, 200, 3);
    return state;
  };
  const plain = fight(null);
  for (let tick = 0; tick < 5 * TICKS_PER_SECOND; tick++) step(plain, NO_INPUT);
  expect(plain.loot.every((piece) => piece.kind === "pollen")).toBe(true);
  const state = fight("heart");
  state.player.spots = 1;
  const bot = createBot();
  for (let tick = 0; tick < 15 * TICKS_PER_SECOND; tick++) step(state, bot(state));
  expect(state.player.spots).toBe(PLAYER.spots);
});
