import { describe, expect, test } from "vitest";
import { BOSS_DEATH } from "../content/boss-death.ts";
import { BIG_SEED, SEED_CRACKER as BOSS } from "../content/enemies.ts";
import { BOSS_WAVES } from "../content/waves.ts";
import { bigSeedDied, newBigSeed, tossAngles } from "./bigseeds.ts";
import { entryStart } from "./boss.ts";
import { cryLengthOf } from "./boss-bar.ts";
import { simOf } from "./enemy-kinds.ts";
import type { SimEvent } from "./events.ts";
import { FIELD, TICKS_PER_SECOND } from "./field.ts";
import { hurt } from "./hits.ts";
import { NO_INPUT } from "./input.ts";
import { isSeedCrackerHarmless, leapLine, leapMark, seedCrackerDamage } from "./seedcracker.ts";
import { createState, type BigSeed, type GameState, type SeedCracker } from "./state.ts";
import { step } from "./step.ts";
import { runUntil } from "./testing.ts";

const TOP = BOSS_WAVES.seedcracker.seedCracker!.top;

const bossOf = (state: GameState): SeedCracker =>
  state.enemies.find((enemy): enemy is SeedCracker => enemy.kind === "seedcracker")!;

const seedsOf = (state: GameState): BigSeed[] =>
  state.enemies.filter((enemy): enemy is BigSeed => enemy.kind === "bigseed");

/** A boss fight. Nothing can hurt Seven. */
function fight(): { state: GameState; boss: SeedCracker } {
  const state = createState(1, BOSS_WAVES.seedcracker);
  state.player.immortal = true;
  return { state, boss: bossOf(state) };
}

/** A boss fight after the entrance and the roar: the boss hovers on its line. */
function afterEntrance(): { state: GameState; boss: SeedCracker } {
  const { state, boss } = fight();
  runUntil(state, () => boss.state === "hovering");
  return { state, boss };
}

/** Takes hit points from the boss until its hit points are at this part of the full hit points. */
function hurtTo(state: GameState, boss: SeedCracker, part: number): SimEvent[] {
  const events: SimEvent[] = [];
  hurt(state, boss, boss.hitPoints - BOSS.hitPoints * part, events);
  return events;
}

/** The types of the events of the attacks of the boss, in their order. */
const ATTACK_EVENTS = new Set(["seed-crack", "seed-toss", "seed-slam", "boss-leap", "leap-land"]);

describe("the seed cracker", () => {
  test("sits on its pile, which comes with the ground; it sees Seven, lifts off, cries out, and hovers: nothing hurts it before", () => {
    const { state, boss } = fight();
    expect(boss.y).toBe(entryStart(BOSS));
    step(state, NO_INPUT);
    // The pile comes with the ground from over the field: the boss sits on it, it cracks grains.
    expect(boss.state).toBe("entering");
    runUntil(state, () => state.tick >= TICKS_PER_SECOND);
    expect(boss.y).toBeGreaterThan(BOSS.entrance.pileY);
    expect(boss.up).toBe(0);
    expect(seedCrackerDamage(boss, 10)).toBe(0);
    expect(isSeedCrackerHarmless(boss)).toBe(true);
    runUntil(state, () => boss.state === "noticing");
    // The arrival is over: the pile lies at its place.
    expect(boss.y).toBe(BOSS.entrance.pileY);
    expect(state.tick / TICKS_PER_SECOND).toBeCloseTo(
      BOSS.entrySeconds + BOSS.entrance.unawareSeconds,
      1,
    );
    runUntil(state, () => boss.state === "rising");
    expect(seedCrackerDamage(boss, 10)).toBe(0);
    const events = runUntil(state, () => boss.state === "roaring");
    expect(boss.up).toBe(1);
    expect(boss.y).toBeCloseTo(TOP, 0);
    expect(events.filter((event) => event.type === "boss-roar")).toHaveLength(1);
    expect(cryLengthOf(boss)).toBe(BOSS.roarSeconds);
    runUntil(state, () => boss.state === "hovering");
    expect(cryLengthOf(boss)).toBeNull();
    expect(isSeedCrackerHarmless(boss)).toBe(false);
  });

  test("in a new try after a death, its pile is there at once, and its entrance is short", () => {
    const state = createState(1, BOSS_WAVES.seedcracker);
    state.round.again = true;
    const boss = bossOf(state);
    step(state, NO_INPUT);
    step(state, NO_INPUT);
    expect(boss.y).toBe(BOSS.entrance.pileY);
    runUntil(state, () => boss.state === "roaring");
    const { again } = BOSS.entrance;
    expect(state.tick / TICKS_PER_SECOND).toBeLessThan(
      again.unawareSeconds + again.noticeSeconds + again.riseSeconds + 0.2,
    );
  });

  test("follows Seven to the side on its line, slowly, and not too near the edges", () => {
    const { state, boss } = afterEntrance();
    state.player.x = 700;
    runUntil(state, () => boss.state !== "hovering");
    expect(boss.x).toBeGreaterThan(0);
    expect(boss.x).toBeLessThanOrEqual(FIELD.width / 2 - BOSS.edge);
  });

  test("attacks in the order of its phase: crack, toss, crack, rain", () => {
    const { state } = afterEntrance();
    const seen: string[] = [];
    for (let tick = 0; tick < 30 * TICKS_PER_SECOND && seen.length < 4; tick++) {
      for (const event of step(state, NO_INPUT)) {
        if (ATTACK_EVENTS.has(event.type)) seen.push(event.type);
      }
    }
    expect(seen).toEqual(["seed-crack", "seed-toss", "seed-crack", "seed-slam"]);
  });

  test("its head is its weak spot while it squeezes a grain: then a hit does much more", () => {
    const { state, boss } = afterEntrance();
    expect(seedCrackerDamage(boss, 10)).toBe(10 * BOSS.closedDamage);
    runUntil(state, () => boss.state === "squeezing");
    expect(seedCrackerDamage(boss, 10)).toBe(10 * BOSS.openDamage);
    const before = state.drops.length;
    runUntil(state, () => boss.state === "cracked");
    // The grain cracks into a fan of shards at Seven.
    expect(state.drops.length - before).toBe(BOSS.phases[1].shards);
    const shards = state.drops.slice(before);
    for (const shard of shards) expect(shard.speedY).toBeLessThan(0);
  });

  test("tosses a big seed at Seven: it bounces off a side, spins, and leaves the field at the bottom", () => {
    const { state, boss } = afterEntrance();
    runUntil(state, () => boss.state === "tossed");
    const [seed] = seedsOf(state);
    expect(seed).toBeDefined();
    if (seed === undefined) return;
    expect(seed.speedY).toBeLessThan(0);
    // Sent at a side, it bounces back.
    seed.x = FIELD.width / 2 - BIG_SEED.radius - 0.1;
    seed.speedX = Math.abs(seed.speedX) + 200;
    const events = step(state, NO_INPUT);
    expect(events.some((event) => event.type === "seed-bounce")).toBe(true);
    expect(seed.speedX).toBeLessThan(0);
    expect(seed.spin).not.toBe(0);
    runUntil(state, () => seedsOf(state).length === 0, 10);
    expect(seed.y).toBeLessThan(-FIELD.height / 2);
  });

  test("big seeds always fly down on their own paths, also when Seven is over the jaws, and drop pollen when they crack", () => {
    const [up] = tossAngles(Math.PI / 2 + 0.2, 1, 0.45);
    const left = newBigSeed(1, { x: 0, y: 0 }, up ?? 0);
    expect(left.speedY).toBeLessThan(0);
    expect(left.speedX).toBeLessThan(0);
    // Two seeds level with the jaws: both fly down, and not on one path.
    const pair = tossAngles(0, 2, 0.45);
    expect(pair).toHaveLength(2);
    for (const angle of pair) expect(angle).toBeLessThanOrEqual(-BIG_SEED.down + 1e-9);
    expect(Math.abs((pair[1] ?? 0) - (pair[0] ?? 0))).toBeCloseTo(0.45);
    const right = newBigSeed(2, { x: 0, y: 0 }, pair[1] ?? 0);
    expect(right.speedY).toBeLessThan(0);
    expect(right.speedX).toBeGreaterThan(0);
    const { state } = fight();
    bigSeedDied(state, right);
    expect(state.dropped).toBe(BIG_SEED.pollen);
    expect(simOf("bigseed").lootless).toBe(true);
  });

  test("slams the roof: a row of grains falls from the top edge, with one gap near Seven", () => {
    const { state, boss } = afterEntrance();
    state.player.x = -200;
    runUntil(state, () => boss.state === "shaking", 30);
    const grains = state.drops.filter((drop) => drop.look === "grain");
    expect(grains.length).toBeGreaterThan(10);
    for (const grain of grains) {
      expect(grain.y).toBeGreaterThan(FIELD.height / 2);
      expect(grain.speedX).toBe(0);
      expect(grain.speedY).toBe(-BOSS.phases[1].rainSpeed);
    }
    // The gap: the widest space between two grains next to each other is the gap, near Seven.
    const xs = grains.map((grain) => grain.x).sort((a, b) => a - b);
    let widest = { from: 0, to: 0 };
    for (let index = 1; index < xs.length; index++) {
      const from = xs[index - 1] ?? 0;
      const to = xs[index] ?? 0;
      if (to - from > widest.to - widest.from) widest = { from, to };
    }
    expect(widest.to - widest.from).toBeGreaterThanOrEqual(BOSS.rain.gap);
    const middle = (widest.from + widest.to) / 2;
    expect(Math.abs(middle - state.player.x)).toBeLessThan(BOSS.rain.gapReach + BOSS.rain.spacing);
  });

  test("at 2/3 of its life it rages, and then leaps at Seven: a mark, no harm in the air, a ring, a daze", () => {
    const { state, boss } = afterEntrance();
    const events = hurtTo(state, boss, 0.6);
    expect(events.some((event) => event.type === "boss-rage")).toBe(true);
    expect(boss.state).toBe("raging");
    expect(boss.phase).toBe(2);
    expect(cryLengthOf(boss)).toBe(BOSS.rageSeconds);
    state.player.x = 300;
    state.player.y = -200;
    runUntil(state, () => boss.state === "crouching");
    expect(leapMark(boss)).toMatchObject({ x: 300, y: -200 });
    expect(leapLine(boss)?.aimY).toBeLessThan(0);
    runUntil(state, () => boss.state === "leaping");
    expect(isSeedCrackerHarmless(boss)).toBe(true);
    runUntil(state, () => boss.lift > 0.9);
    const before = state.drops.length;
    runUntil(state, () => boss.state === "dazed");
    expect(boss.x).toBeCloseTo(300);
    expect(boss.y).toBeCloseTo(-200);
    expect(boss.lift).toBe(0);
    expect(state.drops.length - before).toBe(BOSS.leap.ringShards);
    expect(leapMark(boss)).toBeNull();
    expect(leapLine(boss)).toBeNull();
    // Dazed: its weak spot, and its body hurts Seven again.
    expect(seedCrackerDamage(boss, 10)).toBe(10 * BOSS.openDamage);
    expect(isSeedCrackerHarmless(boss)).toBe(false);
    runUntil(state, () => boss.state === "hovering");
    expect(boss.y).toBeCloseTo(TOP);
  });

  test("never lands too low, and goes back up to its line after a cry in its leap", () => {
    const { state, boss } = afterEntrance();
    hurtTo(state, boss, 0.6);
    state.player.y = -420;
    runUntil(state, () => boss.state === "crouching");
    expect(leapMark(boss)?.y).toBe(BOSS.leap.lowest);
    runUntil(state, () => boss.state === "leaping");
    runUntil(state, () => boss.lift > 0.5);
    // A new phase in the air: it rages there, then flies up to its line.
    hurtTo(state, boss, 0.3);
    expect(boss.state).toBe("raging");
    // It does not jump to its size: it sinks back.
    expect(boss.lift).toBeGreaterThan(0.4);
    runUntil(state, () => boss.lift === 0, 1);
    // It climbs back to its line before its next attack: no attack comes from low in the field.
    runUntil(state, () => boss.state !== "raging");
    runUntil(state, () => boss.state !== "hovering", 5);
    expect(Math.abs(boss.y - TOP)).toBeLessThanOrEqual(BOSS.hover.near + BOSS.hover.bob);
  });

  test("in phase 3, its crack is two fans and its rain two rows", () => {
    const { state, boss } = afterEntrance();
    hurtTo(state, boss, 0.6);
    hurtTo(state, boss, 0.3);
    expect(boss.phase).toBe(3);
    const cracks: SimEvent[] = [];
    let rows = 0;
    for (let tick = 0; tick < 40 * TICKS_PER_SECOND && (cracks.length < 2 || rows < 2); tick++) {
      const before = state.drops.filter((drop) => drop.look === "grain").length;
      const events = step(state, NO_INPUT);
      cracks.push(...events.filter((event) => event.type === "seed-crack"));
      const after = state.drops.filter((drop) => drop.look === "grain").length;
      if (after > before) rows += 1;
    }
    expect(cracks.length).toBeGreaterThanOrEqual(2);
    expect(rows).toBeGreaterThanOrEqual(2);
  });

  test("dies, and its shower of pollen falls only when it bursts", () => {
    const { state, boss } = afterEntrance();
    const events: SimEvent[] = [];
    hurt(state, boss, boss.hitPoints, events);
    expect(
      events.some((event) => event.type === "enemy-died" && event.kind === "seedcracker"),
    ).toBe(true);
    expect(state.dropped).toBe(0);
    state.over = "won";
    runUntil(state, () => state.dropped > 0, BOSS_DEATH.blastSeconds + 0.1);
  });
});
