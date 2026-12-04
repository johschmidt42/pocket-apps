import { describe, expect, test } from "vitest";
import { BIG_CATERPILLAR as BOSS, BOSS_RULES } from "../content/enemies.ts";
import { BOSS_WAVES } from "../content/waves.ts";
import { entryStart } from "./boss.ts";
import {
  bigCaterpillarStorm,
  caterpillarDamage,
  hurtBigCaterpillar,
  isCaterpillarOpen,
  isCaterpillarUntouchable,
} from "./bigcaterpillar.ts";
import type { SimEvent } from "./events.ts";
import { FIELD, TICKS_PER_SECOND } from "./field.ts";
import { damageOf, hurt } from "./hits.ts";
import { specialHits } from "./specials.ts";
import { createState, type BigCaterpillar, type GameState } from "./state.ts";
import { NO_INPUT } from "./input.ts";
import { step } from "./step.ts";
import { runUntil } from "./testing.ts";

const TOP = BOSS_WAVES.bigcaterpillar.bigCaterpillar!.top;

const bossOf = (state: GameState): BigCaterpillar =>
  state.enemies.find((enemy): enemy is BigCaterpillar => enemy.kind === "bigcaterpillar")!;

/** A boss fight. Nothing can hurt Seven. */
function fight(): { state: GameState; boss: BigCaterpillar } {
  const state = createState(1, BOSS_WAVES.bigcaterpillar);
  state.player.immortal = true;
  return { state, boss: bossOf(state) };
}

/** A boss fight after the entrance: the boss eats. */
function afterEntrance(): { state: GameState; boss: BigCaterpillar } {
  const { state, boss } = fight();
  runUntil(state, () => boss.state === "eating");
  return { state, boss };
}

/** Runs the sim with no input for this time, and returns its events. */
function runFor(state: GameState, seconds: number): SimEvent[] {
  const events: SimEvent[] = [];
  for (let tick = 0; tick < seconds * TICKS_PER_SECOND; tick++)
    events.push(...step(state, NO_INPUT));
  return events;
}

/** Takes hit points from the boss until its hit points are at this part of the full hit points. */
function hurtTo(state: GameState, boss: BigCaterpillar, part: number): SimEvent[] {
  const events: SimEvent[] = [];
  hurt(state, boss, boss.hitPoints - BOSS.hitPoints * part, events);
  return events;
}

describe("the big caterpillar", () => {
  test("slides in on its leaf from the top, cries out, and then eats: nothing hurts it before it eats", () => {
    const { state, boss } = fight();
    // First the tree comes: the caterpillar waits over the field.
    runUntil(state, () => state.tick >= (BOSS.approachSeconds - 0.1) * TICKS_PER_SECOND);
    expect(boss.state).toBe("entering");
    expect(boss.y).toBeGreaterThan(FIELD.height / 2);
    expect(state.enemies).toHaveLength(1);
    expect(boss.y).toBeGreaterThan(state.player.y);
    const events = runUntil(state, () => boss.state === "roaring");
    // The leaf hangs at its place: the wind lifts it only a little to the side, as a pendulum.
    expect(Math.abs(boss.y - TOP)).toBeLessThan(2);
    expect(events.filter((event) => event.type === "boss-roar")).toHaveLength(1);
    // The entrance takes its time.
    expect(state.tick / TICKS_PER_SECOND).toBeCloseTo(
      BOSS.approachSeconds + BOSS.entrySeconds + BOSS.unawareSeconds + BOSS.noticeSeconds,
      1,
    );
    expect(isCaterpillarUntouchable(boss)).toBe(true);
    expect(caterpillarDamage(boss, 10)).toBe(0);
    runUntil(state, () => boss.state === "eating");
    expect(isCaterpillarUntouchable(boss)).toBe(false);
  });

  test("does not hurt Seven with its body in its entrance and its cry, but it does when it eats", () => {
    const state = createState(1, BOSS_WAVES.bigcaterpillar);
    const boss = bossOf(state);
    const spots = state.player.spots;
    // Seven sits in the way of the leaf, and then on the caterpillar.
    runUntil(state, () => {
      state.player.x = boss.x;
      state.player.y = boss.y;
      // Until shortly before the end of its cry: in the next tick it eats.
      return boss.state === "roaring" && boss.stateTicks >= BOSS.roarSeconds * TICKS_PER_SECOND - 2;
    });
    expect(state.player.spots).toBe(spots);
    runUntil(
      state,
      () => {
        state.player.x = boss.x;
        state.player.y = boss.y;
        return state.player.spots < spots;
      },
      2,
    );
  });

  test("lifts its head before it spits a fan of 3 drops at Seven: its head up is its weak spot", () => {
    const { state, boss } = afterEntrance();
    expect(caterpillarDamage(boss, 10)).toBeCloseTo(10 * BOSS.closedDamage);
    runUntil(state, () => boss.state === "rearing");
    expect(isCaterpillarOpen(boss)).toBe(true);
    expect(caterpillarDamage(boss, 10)).toBeCloseTo(10 * BOSS.openDamage);
    expect(state.drops).toHaveLength(0);
    runUntil(state, () => boss.state === "spitting");
    expect(state.drops).toHaveLength(3);
    // The middle drop flies at Seven, under the boss.
    const speeds = state.drops.map((drop) => drop.speedY);
    expect(speeds.every((speed) => speed < 0)).toBe(true);
    runUntil(state, () => boss.state === "eating");
    expect(boss.spitTicks).toBe(Math.round(BOSS.phases[1].spitEverySeconds * TICKS_PER_SECOND));
  });

  test("hangs on its twig in phase 1: the wind sways it a little, on the arc of a pendulum", () => {
    const { state, boss } = afterEntrance();
    const places: { x: number; y: number; swing: number }[] = [];
    const eats = state.tick;
    runUntil(state, () => {
      places.push({ x: boss.x, y: boss.y, swing: boss.swing });
      return state.tick > eats + 6 * TICKS_PER_SECOND;
    });
    const farthest = Math.sin(BOSS.swayAngle) * BOSS.twig;
    expect(Math.max(...places.map((place) => Math.abs(place.x)))).toBeLessThanOrEqual(
      farthest + 0.01,
    );
    expect(Math.max(...places.map((place) => Math.abs(place.swing)))).toBeGreaterThan(0.05);
    // At the side, the leaf is a little higher than in the middle: the twig is a pendulum.
    for (const place of places) {
      expect(place.x).toBeCloseTo(Math.sin(place.swing) * BOSS.twig);
      expect(place.y).toBeCloseTo(TOP + BOSS.twig * (1 - Math.cos(place.swing)));
    }
    // It calls no small caterpillars in phase 1.
    expect(state.enemies).toHaveLength(1);
  });

  test("at 2/3 of its life, cries out in rage: nothing hurts it then, and it spits fans of 5 and rocks its twig", () => {
    const { state, boss } = afterEntrance();
    const events = hurtTo(state, boss, 0.6);
    expect(boss.phase).toBe(2);
    expect(boss.state).toBe("raging");
    expect(events.some((event) => event.type === "boss-rage")).toBe(true);
    expect(caterpillarDamage(boss, 10)).toBe(0);
    runUntil(state, () => boss.state === "eating");
    state.drops = [];
    runUntil(state, () => boss.state === "spitting");
    expect(state.drops).toHaveLength(5);
    // It rocks its twig far beyond the sway of the wind, and drops no frass yet.
    let farthest = 0;
    runUntil(state, () => {
      farthest = Math.max(farthest, Math.abs(boss.x));
      return state.tick > 20 * TICKS_PER_SECOND;
    });
    expect(farthest).toBeGreaterThan(Math.sin(BOSS.rockAngle) * BOSS.twig * 0.8);
    expect(state.drops.every((drop) => drop.radius === BOSS.dropRadius)).toBe(true);
  });

  test("calls small caterpillars from phase 2 on: they come down on their threads, and its head is up meanwhile", () => {
    const { state, boss } = afterEntrance();
    hurtTo(state, boss, 0.6);
    const events = runUntil(state, () => boss.state === "calling");
    expect(events.filter((event) => event.type === "boss-call")).toHaveLength(1);
    expect(isCaterpillarOpen(boss)).toBe(true);
    const small = () => state.enemies.filter((enemy) => enemy.kind === "caterpillar");
    expect(small()).toHaveLength(BOSS.phases[2].summon.count);
    // They have their own ids and places, and come one after the other.
    const ids = state.enemies.map((enemy) => enemy.id);
    expect(new Set(ids).size).toBe(ids.length);
    expect(new Set(small().map((caterpillar) => caterpillar.x)).size).toBe(2);
    runUntil(state, () => small().some((caterpillar) => caterpillar.state === "falling"));
    runUntil(state, () => boss.state === "eating");
    // In phase 3 it calls the black caterpillars of the peacock butterfly.
    hurtTo(state, boss, 0.3);
    state.enemies = state.enemies.filter((enemy) => enemy.kind === "bigcaterpillar");
    runUntil(state, () => boss.state === "calling");
    expect(small()).toHaveLength(0);
    expect(state.enemies.filter((enemy) => enemy.kind === "peacock")).toHaveLength(
      BOSS.phases[3].summon.count,
    );
  });

  test("at 1/3 of its life, cries out again and drops balls of frass that fall slowly", () => {
    const { state, boss } = afterEntrance();
    hurtTo(state, boss, 0.6);
    runUntil(state, () => boss.state === "eating");
    hurtTo(state, boss, 0.3);
    expect(boss.phase).toBe(3);
    expect(boss.state).toBe("raging");
    const events = runUntil(state, () =>
      state.drops.some((drop) => drop.radius === BOSS.frassRadius),
    );
    const frass = state.drops.find((drop) => drop.radius === BOSS.frassRadius)!;
    expect(events.filter((event) => event.type === "frass-drop")).toHaveLength(1);
    expect(frass.speedY).toBe(-BOSS.frassSpeed);
    expect(frass.speedX).toBe(0);
  });

  test("goes from one phase to the next only, also after one big hit", () => {
    const { state, boss } = afterEntrance();
    hurtTo(state, boss, 0.1);
    expect(boss.phase).toBe(2);
    // The next hit after its cry starts phase 3. A dead boss starts no phase.
    runUntil(state, () => boss.state === "eating");
    hurtTo(state, boss, 0.05);
    expect(boss.phase).toBe(3);
    const dead = afterEntrance().boss;
    dead.hitPoints = 0;
    const events: SimEvent[] = [];
    hurtBigCaterpillar(state, dead, 10, events);
    expect(dead.phase).toBe(1);
    expect(events).toHaveLength(0);
  });

  test("flinches after a hit that hurts it, more on its weak spot: a hit in its cry does not count", () => {
    const { state, boss } = fight();
    runUntil(state, () => boss.state === "roaring");
    hurtBigCaterpillar(state, boss, boss.hitPoints, []);
    expect(boss.hitTicks).toBe(0);
    // The shot bounced off: it shines for a moment.
    expect(boss.blockTicks).toBe(Math.round(BOSS_RULES.flinchSeconds * TICKS_PER_SECOND));
    runUntil(state, () => boss.state === "eating");
    hurt(state, boss, 5, []);
    expect(boss.hitTicks).toBe(Math.round(BOSS_RULES.flinchSeconds * TICKS_PER_SECOND));
    expect(boss.hitWeak).toBe(false);
    runUntil(state, () => boss.hitTicks === 0);
    runUntil(state, () => boss.state === "rearing");
    hurt(state, boss, 5, []);
    expect(boss.hitWeak).toBe(true);
  });

  test("takes no damage from a chestnut rocket in its cry, and the silk of a silk bomb does not wrap it then", () => {
    const { state, boss } = fight();
    runUntil(state, () => boss.state === "roaring");
    const full = boss.hitPoints;
    expect(damageOf(boss, "blast", 50)).toBe(0);
    const shotAt = (kind: "rocket" | "silk") => ({
      kind,
      x: boss.x,
      y: boss.y,
      prevX: boss.x,
      prevY: boss.y,
      startY: boss.y - 2000,
      speedY: 0,
      age: 100000,
    });
    state.specials.push(shotAt("rocket"));
    specialHits(state, []);
    expect(boss.hitPoints).toBe(full);
    state.specials.push(shotAt("silk"));
    specialHits(state, []);
    expect(state.cocoons).toHaveLength(0);
    // When it eats, a blast hurts its thick skin.
    runUntil(state, () => boss.state === "eating");
    expect(damageOf(boss, "blast", 50)).toBeCloseTo(50 * BOSS.closedDamage);
  });

  test("bursts into a shower of pollen and a weapon capsule when it dies", () => {
    const { state, boss } = afterEntrance();
    state.loot = [];
    const events: SimEvent[] = [];
    expect(hurt(state, boss, boss.hitPoints + 1, events)).toBe(true);
    expect(events.some((event) => event.type === "enemy-died")).toBe(true);
    expect(state.loot.filter((loot) => loot.kind === "capsule").length).toBeGreaterThanOrEqual(1);
    expect(state.loot.filter((loot) => loot.kind === "pollen").length).toBeGreaterThanOrEqual(
      BOSS.lootClumps,
    );
  });
});

describe("the storm of the fight with the big caterpillar", () => {
  const lightnings = (events: SimEvent[]) => events.filter((event) => event.type === "lightning");

  test("the clouds come in its entrance: dark at its cry, darker than the shower of rain", () => {
    const { state, boss } = fight();
    expect(bigCaterpillarStorm(state, boss)).toEqual({ clouds: 0, drizzle: 0 });
    runUntil(state, () => boss.state === "entering" && boss.stateTicks > 0);
    const early = bigCaterpillarStorm(state, boss);
    expect(early.clouds).toBeGreaterThan(0);
    expect(early.clouds).toBeLessThan(BOSS.storm.clouds[1]);
    runUntil(state, () => boss.state === "roaring");
    expect(bigCaterpillarStorm(state, boss)).toEqual({
      clouds: BOSS.storm.clouds[1],
      drizzle: BOSS.storm.drizzle[1],
    });
    expect(BOSS.storm.clouds[1]).toBeGreaterThan(1);
  });

  test("its first cry and each cry of rage come with a lightning, and each phase is darker", () => {
    const { state, boss } = fight();
    const entrance = runUntil(state, () => boss.state === "roaring");
    expect(lightnings(entrance)).toHaveLength(1);
    // The lightning comes with its cry, not before.
    expect(entrance.findIndex((event) => event.type === "lightning")).toBeGreaterThan(
      entrance.findIndex((event) => event.type === "boss-roar"),
    );
    runUntil(state, () => boss.state === "eating");
    const rage = hurtTo(state, boss, 0.6);
    expect(boss.phase).toBe(2);
    expect(lightnings(rage)).toHaveLength(1);
    expect(bigCaterpillarStorm(state, boss).clouds).toBe(BOSS.storm.clouds[2]);
    runUntil(state, () => boss.state === "eating");
    hurtTo(state, boss, 0.3);
    expect(bigCaterpillarStorm(state, boss).clouds).toBe(BOSS.storm.clouds[3]);
    expect(BOSS.storm.clouds[3]).toBeGreaterThan(BOSS.storm.clouds[2]);
    expect(BOSS.storm.clouds[2]).toBeGreaterThan(BOSS.storm.clouds[1]);
  });

  test("a lightning flashes from time to time while it fights, more often in phase 3", () => {
    const { state, boss } = afterEntrance();
    const calm = lightnings(runFor(state, 30));
    const slow = BOSS.storm.lightning[1];
    expect(calm.length).toBeGreaterThanOrEqual(Math.floor(30 / slow.max) - 1);
    expect(calm.length).toBeLessThanOrEqual(Math.ceil(30 / slow.min) + 1);
    hurtTo(state, boss, 0.6);
    runUntil(state, () => boss.state === "eating");
    hurtTo(state, boss, 0.3);
    runUntil(state, () => boss.state === "eating");
    const wild = lightnings(runFor(state, 30));
    expect(wild.length).toBeGreaterThan(calm.length);
  });
});

describe("the entrance of the big caterpillar", () => {
  const ofType = (events: SimEvent[], type: SimEvent["type"]) =>
    events.filter((event) => event.type === type);

  test("munches over the field while the tree comes, comes down with its weight, eats on, sees Seven, cries out", () => {
    const { state, boss } = fight();
    // It waits over the field and munches: bits of its leaf fall.
    const approach = runUntil(state, () => boss.y < entryStart(BOSS));
    expect(state.tick / TICKS_PER_SECOND).toBeCloseTo(BOSS.approachSeconds, 1);
    expect(ofType(approach, "boss-munch").length).toBeGreaterThanOrEqual(
      Math.floor(BOSS.approachSeconds / BOSS.munchSeconds),
    );
    // Its leaf comes down. Its weight bends the twig: the leaf goes under its place and springs back.
    const lowest = { y: Infinity };
    const entry = runUntil(state, () => {
      lowest.y = Math.min(lowest.y, boss.y);
      return boss.state === "noticing";
    });
    expect(ofType(entry, "boss-land")).toHaveLength(1);
    expect(lowest.y).toBeLessThan(TOP - BOSS.bounce.depth / 2);
    expect(ofType(entry, "boss-munch").length).toBeGreaterThan(0);
    expect(ofType(entry, "boss-roar")).toHaveLength(0);
    // It sees Seven: it stops munching. Nothing hurts it, and its bar does not show yet.
    expect(isCaterpillarUntouchable(boss)).toBe(true);
    const notice = runUntil(state, () => boss.state === "roaring");
    expect(ofType(notice, "boss-munch")).toHaveLength(0);
    expect(ofType(notice, "boss-roar")).toHaveLength(1);
    expect(ofType(notice, "lightning")).toHaveLength(1);
    expect(boss.cardTicks).toBeGreaterThan(0);
  });

  test("is short in a new try after a death: no munching, no notice", () => {
    const state = createState(1, BOSS_WAVES.bigcaterpillar, { again: true });
    state.player.immortal = true;
    const boss = bossOf(state);
    const events = runUntil(state, () => boss.state === "roaring");
    expect(state.tick / TICKS_PER_SECOND).toBeCloseTo(
      BOSS.again.approachSeconds + BOSS.again.entrySeconds,
      1,
    );
    expect(ofType(events, "boss-munch")).toHaveLength(0);
    expect(ofType(events, "boss-land")).toHaveLength(1);
    expect(ofType(events, "lightning")).toHaveLength(1);
  });
});
