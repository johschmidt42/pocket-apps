import { describe, expect, test } from "vitest";
import {
  AIR_VORTEX,
  BARK_DOLL,
  CHAMPAGNE_CORK,
  CHESTNUT_ROCKET,
  SNOWBERRIES,
  SPECIAL,
  TOUCH_ME_NOT,
  WHIRL_SPRING,
  type SpecialWeapon,
} from "../content/weapons.ts";
import { POWER_PRICES } from "../content/upgrades.ts";
import { FIRST_ANTS } from "../content/waves.ts";
import { implosionPart, VORTEX_TICKS } from "./air-vortex.ts";
import { burnEnemies } from "./core-effects.ts";
import { moveDoll } from "./bark-doll.ts";
import { isWrapped } from "./cocoons.ts";
import { FOAM_TICKS, moveFoam } from "./cork-foam.ts";
import type { SimEvent } from "./events.ts";
import { TICKS_PER_SECOND } from "./field.ts";
import { NO_INPUT } from "./input.ts";
import { hurt } from "./hits.ts";
import { STAY_TICKS } from "./pods.ts";
import { linkedNets, shareLinkedHits } from "./silk-links.ts";
import { moveSpecials, specialHits } from "./specials.ts";
import { createState, type Drop, type GameState, type SpecialShot } from "./state.ts";
import { step } from "./step.ts";
import { blastOf, hasFeature } from "./upgrades.ts";

/** Ants that stand at these places and hold very much, and Seven with this special weapon and its last step. */
function game(
  special: SpecialWeapon,
  places: readonly (readonly [number, number])[],
  steps: number = SPECIAL.featureStep,
): GameState {
  const state = createState(1, {
    ants: { ...FIRST_ANTS, columns: Math.max(places.length, 1), rows: 1, swayDistance: 0 },
  });
  state.enemies.length = places.length;
  for (const [index, ant] of state.enemies.entries()) {
    const [x, y] = places[index]!;
    Object.assign(ant, { state: "formation", x, y, homeX: x, homeY: y, hitPoints: 10_000 });
  }
  Object.assign(state.player, {
    special,
    powers: { [special]: steps },
    x: 0,
    y: -400,
    immortal: true,
  });
  return state;
}

/** Runs the game. The ants stay at their places. */
function run(state: GameState, ticks: number, fires = false): SimEvent[] {
  const places = new Map(state.enemies.map(({ id, x, y }) => [id, { x, y }]));
  const events: SimEvent[] = [];
  for (let tick = 0; tick < ticks; tick++) {
    events.push(...step(state, { ...NO_INPUT, special: fires && tick === 0 }));
    for (const ant of state.enemies) {
      const place = places.get(ant.id)!;
      Object.assign(ant, place, { homeX: place.x, homeY: place.y });
    }
  }
  return events;
}

/** A special shot at the end of its way: it bursts at this place now, before the ants move. */
function burstAt(state: GameState, x: number, y: number, more: Partial<SpecialShot> = {}) {
  const events: SimEvent[] = [];
  const kind = state.player.special;
  const place = { x, y, prevX: x, prevY: y, startY: y - 2000 };
  state.specialBursts = [];
  state.specials.push({ kind, ...place, speedY: 0, age: 100_000, ...more });
  specialHits(state, events);
  return events;
}

const lost = (state: GameState) => state.enemies.map(({ hitPoints }) => 10_000 - hitPoints);
const typesOf = (events: SimEvent[]) => events.map(({ type }) => type);
const shot = (x: number, y: number, more: Partial<Drop> = {}): Drop => ({
  x,
  y,
  prevX: x,
  prevY: y,
  speedX: 0,
  speedY: 0,
  radius: 8,
  ...more,
});

test("the last step gives the feature, and no more strength", () => {
  expect(SPECIAL.featureStep).toBe(POWER_PRICES.length);
  const with3 = { powers: { silk: 3 } };
  expect(blastOf(with3, "silk")).toEqual(blastOf({ powers: { silk: 2 } }, "silk"));
  expect(hasFeature(with3, "silk")).toBe(true);
  expect(hasFeature(with3, "rocket")).toBe(false);
  expect(hasFeature({ powers: { silk: 2 } }, "silk")).toBe(false);
});

describe("the small chestnuts of the rocket", () => {
  test("three fly on out of the burst and burst too, each with half the damage", () => {
    // The second one is only in the reach of the small chestnut to the right.
    const state = game("rocket", [
      [0, 0],
      [300, 90],
    ]);
    const events = burstAt(state, 0, 0);
    expect(state.specials).toHaveLength(3);
    const [, right] = lost(state);
    expect(right).toBe(0);
    while (state.specials.length > 0) {
      state.specialBursts = [];
      moveSpecials(state);
      specialHits(state, events);
    }
    const bursts = events.flatMap((event) => (event.type === "rocket-burst" ? [event] : []));
    expect(bursts).toHaveLength(4);
    expect(bursts.filter(({ small }) => small === true)).toHaveLength(3);
    const { power } = blastOf(state.player, "rocket");
    expect(lost(state)[1]).toBeGreaterThan(0);
    expect(lost(state)[1]).toBeLessThanOrEqual(CHESTNUT_ROCKET.centerDamage * power * 0.5);
  });

  test("do not come with the step before", () => {
    const state = game("rocket", [[0, 0]], 2);
    burstAt(state, 0, 0);
    expect(state.specials).toEqual([]);
  });
});

describe("the linked cocoons of the silk bomb", () => {
  /** Three ants in one net, and one far away. */
  const wrapped = (steps?: number) => {
    const state = game(
      "silk",
      [
        [-60, 0],
        [0, 20],
        [60, 0],
        [600, 300],
      ],
      steps,
    );
    burstAt(state, 0, 0);
    expect(isWrapped(state, state.enemies[0]!)).toBe(true);
    return state;
  };
  /** The end of the tick: the hits go through the threads. */
  const share = (state: GameState) => {
    const events: SimEvent[] = [];
    shareLinkedHits(state, events);
    return events;
  };

  test("share half of a hit with all others of the net, and with nobody else", () => {
    const state = wrapped();
    expect([...linkedNets(state).values()].map((net) => net.length)).toEqual([3]);
    hurt(state, state.enemies[0]!, 40, []);
    const events = share(state);
    expect(lost(state)).toEqual([40, 20, 20, 0]);
    expect(events).toContainEqual(expect.objectContaining({ type: "silk-shared" }));
    // A shared hit does not go on.
    share(state);
    expect(lost(state)).toEqual([40, 20, 20, 0]);
  });

  test("share no hit that stays in armor, and hurt no enemy that no weapon reaches", () => {
    const state = wrapped();
    const [first, second] = state.enemies;
    Object.assign(first!, { kind: "beetle", armor: 500 });
    hurt(state, first!, 40, []);
    share(state);
    expect(lost(state)).toEqual([0, 0, 0, 0]);
    Object.assign(first!, { armor: 0 });
    second!.state = "waiting";
    hurt(state, first!, 40, []);
    share(state);
    expect(lost(state)).toEqual([40, 0, 20, 0]);
  });

  test("count only the strongest hit of a blast on several cocoons", () => {
    const state = wrapped();
    for (const enemy of state.enemies.slice(0, 3)) hurt(state, enemy, 40, []);
    hurt(state, state.enemies[0]!, 20, []);
    share(state);
    expect(lost(state)).toEqual([60 + 20, 40 + 30, 40 + 30, 0]);
  });

  test("a shared hit kills, and a torn cocoon is no longer linked", () => {
    const state = wrapped();
    state.enemies[1]!.hitPoints = 5;
    const { id } = state.enemies[1]!;
    hurt(state, state.enemies[0]!, 40, []);
    expect(share(state)).toContainEqual(expect.objectContaining({ type: "enemy-died", id }));
    for (const cocoon of state.cocoons) cocoon.wrapTicks = 0;
    expect(linkedNets(state).size).toBe(0);
    const [first] = lost(state);
    hurt(state, state.enemies[1]!, 40, []);
    share(state);
    expect(lost(state)[0]).toBe(first);
  });

  test("a second net takes the cocoons over", () => {
    const state = wrapped();
    const [before] = linkedNets(state).keys();
    state.tick += 50;
    burstAt(state, 0, 0);
    const [after, ...others] = linkedNets(state).keys();
    expect(others).toEqual([]);
    expect(after).not.toBe(before);
  });

  test("are not linked with the step before", () => {
    const state = wrapped(2);
    hurt(state, state.enemies[0]!, 40, []);
    share(state);
    expect(lost(state)).toEqual([40, 0, 0, 0]);
  });
});

test("an enemy that a snowberry hits burns, and its fire does not jump", () => {
  const state = game("berries", [
    [0, -100],
    [80, 300],
  ]);
  burstAt(state, 0, -100, { handful: { speedX: 0, life: 1, hurt: [] } });
  const { power } = blastOf(state.player, "berries");
  const hit = SNOWBERRIES.damage * power;
  expect(state.burns).toHaveLength(1);
  const [burning] = state.enemies;
  const events: SimEvent[] = [];
  while (state.burns.length > 0) burnEnemies(state, events);
  expect(10_000 - burning!.hitPoints).toBeCloseTo(hit * (1 + SNOWBERRIES.fire));
  // A second berry of the same handful does not light it again.
  burstAt(state, 0, -100, { handful: { speedX: 0, life: 1, hurt: [burning!.id] } });
  expect(state.burns).toEqual([]);
  // A dead enemy in this fire gives it to nobody, also with chili of the last step.
  const again = game("berries", [
    [0, -100],
    [60, 0],
  ]);
  Object.assign(again.player, { coat: "chili", coatStep: 3 });
  again.burns.push({ id: again.enemies[0]!.id, damage: 5, stone: 0, ticks: 60, pulseTicks: 9 });
  hurt(again, again.enemies[0]!, 20_000, []);
  expect(again.burns).toHaveLength(1);
});

test("a pod of the touch-me-not grows again one time", () => {
  const state = game("balsam", []);
  state.enemies = [];
  const fired = run(state, TICKS_PER_SECOND, true);
  expect(typesOf(fired)).toContain("balsam-burst");
  const pods = TOUCH_ME_NOT.places.length;
  expect(state.pods).toHaveLength(pods);
  const count = (events: SimEvent[]) => typesOf(events).filter((type) => type === "pod-burst");
  expect(count(run(state, STAY_TICKS))).toHaveLength(pods);
  expect(state.pods.filter(({ regrown }) => regrown === true)).toHaveLength(pods);
  const second = run(state, STAY_TICKS + (TOUCH_ME_NOT.regrowSeconds + 1) * TICKS_PER_SECOND);
  expect(count(second)).toHaveLength(pods);
  expect(state.pods).toEqual([]);
});

test("the champagne cork leaves foam that swallows shots and bites the enemies in it", () => {
  const state = game("cork", [
    [0, 100],
    [250, 100],
  ]);
  let most = 0;
  run(state, 1, true);
  while (state.specials.length > 0) {
    run(state, 1);
    most = Math.max(most, state.corkFoams.length);
  }
  expect(most).toBeGreaterThanOrEqual(CHAMPAGNE_CORK.bounces);
  const [foam] = state.corkFoams;
  state.drops = [shot(foam!.x, foam!.y), shot(-700, 400)];
  moveFoam(state, []);
  expect(state.drops).toHaveLength(1);
  for (let tick = 0; tick < FOAM_TICKS; tick++) moveFoam(state, []);
  expect(state.corkFoams).toEqual([]);
});

test("the foam bites one time each half second, however many clouds lie there, and kills a weak enemy", () => {
  const state = game("cork", [
    [0, 100],
    [500, 100],
    [20, 100],
  ]);
  state.enemies[2]!.hitPoints = 1;
  state.corkFoams = [0, 10].map((x) => ({ x, y: 100, size: 1, power: 1, age: 0 }));
  for (let tick = 0; tick < TICKS_PER_SECOND; tick++) {
    moveFoam(state, []);
    state.tick += 1;
  }
  expect(lost(state)).toEqual([2 * CHAMPAGNE_CORK.trail.biteDamage, 0]);
});

describe("the bark doll that throws back", () => {
  const withDoll = (places: readonly (readonly [number, number])[]) => {
    const state = game("doll", places);
    state.doll = { x: 0, y: -250, age: 0, standTicks: 600, size: 1 };
    return state;
  };

  test("sends a caught shot to the nearest enemy", () => {
    const state = withDoll([
      [-500, 300],
      [150, 50],
    ]);
    state.drops = [shot(0, -240), shot(5, -250, { look: "water" })];
    const events = run(state, 1);
    expect(state.drops).toHaveLength(1);
    expect(typesOf(events)).toContain("doll-threw");
    const [stone] = state.seeds;
    // It flies to the right, to the second ant.
    expect(stone).toMatchObject({ back: true, damage: BARK_DOLL.back.damage });
    expect(stone!.speedX).toBeGreaterThan(0);
    expect(Math.hypot(stone!.speedX, stone!.speedY)).toBeCloseTo(BARK_DOLL.back.speed);
  });

  test("does not aim at a rock", () => {
    const state = withDoll([
      [-150, 50],
      [150, 100],
    ]);
    Object.assign(state.enemies[0]!, { kind: "lump", stuff: "rock" });
    state.drops = [shot(0, -240)];
    moveDoll(state, []);
    expect(state.seeds[0]!.speedX).toBeGreaterThan(0);
  });

  test("sends it back to where it came from when no enemy is there", () => {
    const state = withDoll([[0, 300]]);
    state.enemies[0]!.state = "waiting";
    state.drops = [shot(0, -240, { speedY: -60 })];
    run(state, 1);
    expect(state.seeds[0]).toMatchObject({ back: true, speedY: BARK_DOLL.back.speed });
  });
});

test("the whirl spring sweeps the enemy shots around Seven away", () => {
  const state = game("spring", []);
  const { x, y } = state.player;
  state.drops = [shot(x + 150, y + 60), shot(x, y + 700), shot(x, y + 100, { look: "honey" })];
  const bomb = { prevX: x, prevY: y, speedX: 0, speedY: 0, targetX: x, targetY: y, ticks: 500 };
  state.stinkBombs = [
    { ...bomb, x: x - 90, y },
    { ...bomb, x: x - 600, y },
  ];
  const events = run(state, 6, true);
  expect(typesOf(events)).toContain("shot-swept");
  expect(state.stinkBombs).toHaveLength(1);
  expect(state.drops).toHaveLength(2);
  const plain = game("spring", [], 2);
  plain.drops = [shot(x + WHIRL_SPRING.sweepRadius / 2, y + 60)];
  run(plain, 6, true);
  expect(plain.drops).toHaveLength(1);
});

test("the air vortex pulls its enemies into the eye and bursts", () => {
  const state = game("vortex", [[120, 0]]);
  state.vortices = [{ x: 0, y: 0, age: 0, size: 1, power: 1 }];
  const events: SimEvent[] = [];
  while (state.vortices[0]!.age < VORTEX_TICKS - 1) events.push(...step(state, NO_INPUT));
  const [ant] = state.enemies;
  expect(Math.hypot(ant!.x, ant!.y)).toBeLessThan(AIR_VORTEX.orbit / 2);
  const before = lost(state)[0]!;
  events.push(...step(state, NO_INPUT));
  expect(typesOf(events)).toContain("vortex-imploded");
  expect(typesOf(events)).not.toContain("vortex-closed");
  expect(lost(state)[0]! - before).toBeCloseTo(AIR_VORTEX.implosion.damage);
  expect(implosionPart(state, 0)).toBe(0);
  expect(implosionPart(state, VORTEX_TICKS)).toBe(1);
  expect(implosionPart(game("vortex", [], 2), VORTEX_TICKS)).toBe(0);
});
