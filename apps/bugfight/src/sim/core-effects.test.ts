import { describe, expect, it } from "vitest";
import { FIRST_ANTS, BOSS_WAVES, WAVES } from "../content/waves.ts";
import { SEED_SHOOTER, seedsOf } from "../content/weapons.ts";
import {
  burnEnemies,
  drySticky,
  ignite,
  isStiff,
  movesNow,
  setFire,
  speedShare,
  splash,
  stick,
} from "./core-effects.ts";
import { settleShare } from "./cocoons.ts";
import { moveEnemies } from "./enemies.ts";
import type { SimEvent } from "./events.ts";
import { TICKS_PER_SECOND } from "./field.ts";
import { createState, type GameState } from "./state.ts";

/** A game with one ant that has these hit points. */
function oneAnt(hitPoints: number): GameState {
  const state = createState(1, { ants: { ...FIRST_ANTS, columns: 1, rows: 1 } });
  state.enemies[0]!.hitPoints = hitPoints;
  return state;
}

/** Burns for these seconds and gives the events. */
function burn(state: GameState, seconds: number): SimEvent[] {
  const events: SimEvent[] = [];
  for (let tick = 0; tick < Math.round(seconds * TICKS_PER_SECOND); tick++) {
    burnEnemies(state, events);
  }
  return events;
}

/** A row of ants with this distance. All of them have these hit points. */
function row(count: number, distance: number, hitPoints: number): GameState {
  const state = createState(1, { ants: { ...FIRST_ANTS, columns: count, rows: 1 } });
  state.enemies.forEach((enemy, index) => {
    Object.assign(enemy, { state: "hovering", x: index * distance - 300, y: 100, hitPoints });
  });
  return state;
}

/** The damage of a plain stone at the strength of this game. */
const stoneOf = (state: GameState) => seedsOf(state.player.level).damage;
const { chili: CHILI, resin: RESIN } = SEED_SHOOTER;
const BURN_SECONDS = CHILI.pulses * CHILI.pulseSeconds;

describe("the fire of the chili stones", () => {
  it.each([1, 2, 3])("burns in six pulses in 3 seconds, stronger with the step %i", (coatStep) => {
    const state = oneAnt(1000);
    state.player.coatStep = coatStep;
    const ant = state.enemies[0]!;
    ignite(state, ant);
    const pulse = stoneOf(state) * CHILI.burn[coatStep - 1]!;
    expect(BURN_SECONDS).toBe(3);
    burn(state, CHILI.pulseSeconds);
    expect(1000 - ant.hitPoints).toBeCloseTo(pulse);
    const events = burn(state, BURN_SECONDS);
    expect(events.filter((event) => event.type === "enemy-hit")).toHaveLength(5);
    expect(1000 - ant.hitPoints).toBeCloseTo(6 * pulse);
    expect(events.some((event) => event.type === "fire-flare")).toBe(false);
    expect(state.burns).toHaveLength(0);
  });

  it("burns again for the full time after a new hit, but no stronger, and hits in a quick row do not hold it back", () => {
    const state = oneAnt(1000);
    const ant = state.enemies[0]!;
    const pulse = stoneOf(state) * CHILI.burn[0]!;
    // Six hits per second for two seconds.
    for (let hit = 0; hit < 12; hit++) {
      ignite(state, ant);
      burn(state, 1 / 6);
    }
    expect(state.burns).toHaveLength(1);
    expect(1000 - ant.hitPoints).toBeCloseTo(4 * pulse);
    burn(state, BURN_SECONDS);
    expect(state.burns).toHaveLength(0);
    expect(1000 - ant.hitPoints).toBeCloseTo((3 + 6) * pulse, 5);
  });

  it("is as strong with each barrel, and the stronger one of two fires burns on", () => {
    const state = oneAnt(1000);
    const ant = state.enemies[0]!;
    state.player.barrel = "double";
    ignite(state, ant);
    const { damage } = state.burns[0]!;
    expect(damage).toBeCloseTo(stoneOf(state) * CHILI.burn[0]!);
    setFire(state, ant, damage * 2);
    setFire(state, ant, 0.1);
    expect(state.burns).toEqual([
      expect.objectContaining({ damage: damage * 2, last: damage * 2, left: CHILI.pulses }),
    ]);
  });

  it("ends in a flare with the step 4, but only after 3 seconds with no new hit", () => {
    const state = oneAnt(1000);
    state.player.coatStep = 4;
    const ant = state.enemies[0]!;
    ignite(state, ant);
    expect(burn(state, 2.9).some((event) => event.type === "fire-flare")).toBe(false);
    ignite(state, ant);
    expect(burn(state, 2).some((event) => event.type === "fire-flare")).toBe(false);
    const before = ant.hitPoints;
    const events = burn(state, 1);
    expect(events).toContainEqual({ type: "fire-flare", x: ant.x, y: ant.y });
    expect(before - ant.hitPoints).toBeGreaterThanOrEqual(stoneOf(state) * CHILI.flare.damage);
    expect(state.burns).toHaveLength(0);
  });

  it("kills an enemy, which is then gone; the fire of a dead enemy is gone too and lights no other one", () => {
    const state = row(3, 40, 1000);
    state.player.coatStep = 4;
    state.enemies[0]!.hitPoints = 1;
    ignite(state, state.enemies[0]!);
    const events = burn(state, 1);
    expect(events.some((event) => event.type === "enemy-died")).toBe(true);
    expect(state.enemies).toHaveLength(2);
    expect(state.burns).toHaveLength(0);
    const other = oneAnt(1000);
    ignite(other, other.enemies[0]!);
    other.enemies.length = 0;
    burn(other, 0.1);
    expect(other.burns).toHaveLength(0);
  });
});

describe("the resin of the resin stones", () => {
  it("lets a sticky enemy move in a part of the ticks until the resin dries; a boss does not stick, until the resin dries", () => {
    const state = oneAnt(1000);
    const ant = state.enemies[0]!;
    expect(speedShare(state, ant)).toBe(1);
    expect(movesNow(state, ant)).toBe(true);
    stick(state, ant);
    expect(speedShare(state, ant)).toBe(RESIN.slow);
    const moves = Array.from({ length: 100 }, () => movesNow(state, ant)).filter(Boolean).length;
    expect(Math.abs(moves - 100 * RESIN.slow)).toBeLessThanOrEqual(1);
    // A new hit makes the time full again.
    for (let tick = 0; tick < TICKS_PER_SECOND; tick++) drySticky(state);
    stick(state, ant);
    for (let tick = 0; tick < (RESIN.seconds[0]! - 0.1) * TICKS_PER_SECOND; tick++) {
      drySticky(state);
    }
    expect(state.sticky).toHaveLength(1);
    for (let tick = 0; tick < 0.2 * TICKS_PER_SECOND; tick++) drySticky(state);
    expect(state.sticky).toHaveLength(0);

    const boss = createState(1, BOSS_WAVES.seedcracker);
    const cracker = boss.enemies.find((enemy) => enemy.kind === "seedcracker")!;
    expect(stick(boss, cracker)).toBe(false);
    expect(boss.sticky).toHaveLength(0);
    // A boss does not burn either.
    expect(ignite(boss, cracker)).toBe(false);
    expect(boss.burns).toHaveLength(0);
    expect(speedShare(boss, cracker)).toBe(1);
    // The resin of a dead enemy is gone.
    stick(state, ant);
    state.enemies.length = 0;
    drySticky(state);
    expect(state.sticky).toHaveLength(0);
  });
});

describe("the steps of the resin", () => {
  /** A stone with resin hits the first ant. */
  const hitFirst = (state: GameState): SimEvent[] => {
    const [hit] = state.enemies;
    const events: SimEvent[] = [];
    splash(state, { x: hit!.x, y: hit!.y } as GameState["seeds"][number], hit!, events);
    return events;
  };

  it("splash on the enemies near the hit, and stick them longer with each step", () => {
    const stuckFor = (coatStep: number) => {
      const state = row(12, 25, 1000);
      state.player.coatStep = coatStep;
      const [hit] = state.enemies;
      expect(hitFirst(state)).toEqual([
        { type: "seed-stick", x: hit!.x, y: hit!.y, radius: RESIN.splash },
      ]);
      expect(state.sticky.length).toBeGreaterThan(1);
      expect(state.sticky.length).toBeLessThan(12);
      return state.sticky.map(({ ticks }) => ticks / TICKS_PER_SECOND);
    };
    expect(new Set(stuckFor(1))).toEqual(new Set([2]));
    expect(new Set(stuckFor(2))).toEqual(new Set([3]));
    expect(new Set(stuckFor(3))).toEqual(new Set([4]));
  });

  it("make the resin hard at the fourth hit with the step 4: the enemy stands still for 1 second, only once", () => {
    const state = row(2, 40, 1000);
    state.player.coatStep = 4;
    const [hit, near] = state.enemies;
    for (let count = 0; count < 3; count++) hitFirst(state);
    expect(isStiff(state, hit!)).toBe(false);
    expect(hitFirst(state)).toContainEqual({ type: "resin-hard", x: hit!.x, y: hit!.y });
    expect(isStiff(state, hit!)).toBe(true);
    expect(isStiff(state, near!)).toBe(false);
    expect(speedShare(state, hit!)).toBe(0);
    const moves = Array.from({ length: TICKS_PER_SECOND }, () => {
      const moved = movesNow(state, hit!);
      drySticky(state);
      return moved;
    });
    expect(moves.some(Boolean)).toBe(false);
    expect(speedShare(state, hit!)).toBe(RESIN.slow);
    for (let count = 0; count < 5; count++) hitFirst(state);
    expect(isStiff(state, hit!)).toBe(false);
    // The list forgets a dead enemy.
    state.enemies.length = 0;
    drySticky(state);
    expect(state.stiff).toHaveLength(0);
  });

  it("hold a firefly out of the volley while the resin on it is hard", () => {
    const state = createState(1, WAVES.fireflies);
    const [first, second, stiff] = state.enemies.filter((enemy) => enemy.kind === "firefly");
    state.enemies = [first!, second!, stiff!];
    for (const firefly of state.enemies) {
      Object.assign(firefly, { state: "flying", x: 0, y: 200, offset: 0, stateTicks: 0 });
    }
    state.stiff.push({ id: stiff!.id, ticks: 100_000, settleTicks: 1 });
    state.sticky.push({ id: stiff!.id, ticks: 100_000, carry: 0, hits: 4 });
    const events: SimEvent[] = [];
    const flared = new Set<number>();
    for (let count = 0; count < 5 * TICKS_PER_SECOND; count++) {
      state.tick += 1;
      moveEnemies(state, events);
      for (const enemy of state.enemies) {
        if (enemy.kind === "firefly" && enemy.flareTicks > 0) flared.add(enemy.id);
      }
    }
    expect(events).toContainEqual({ type: "firefly-volley" });
    expect(flared).toEqual(new Set([first!.id, second!.id]));
  });

  it("let an ant glide back into its block after the hard resin, with no jump", () => {
    const state = row(1, 0, 1000);
    const ant = state.enemies[0]!;
    state.stiff.push({ id: ant.id, ticks: 2, settleTicks: 60 });
    expect(settleShare(state, ant)).toBe(1);
    const shares: number[] = [];
    for (let count = 0; count < 70; count++) {
      drySticky(state);
      shares.push(settleShare(state, ant));
    }
    expect(shares[2]).toBeLessThan(0.1);
    expect(shares.at(-1)).toBe(1);
    expect(shares.slice(2)).toEqual([...shares.slice(2)].sort((one, other) => one - other));
  });

  it("splash from a boss too: the boss does not stick, the ants next to it do", () => {
    const state = createState(1, BOSS_WAVES.seedcracker);
    const boss = state.enemies.find((enemy) => enemy.kind === "seedcracker")!;
    const ants = row(1, 0, 1000).enemies;
    Object.assign(boss, { state: "hovering", x: 0, y: 100 });
    Object.assign(ants[0]!, { id: 9999, x: 60, y: 100 });
    state.enemies = [boss, ...ants];
    splash(state, { x: 0, y: 100 } as GameState["seeds"][number], boss, []);
    expect(state.sticky.map(({ id }) => id)).toEqual([9999]);
  });
});
