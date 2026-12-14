import { describe, expect, it } from "vitest";
import { FIRST_ANTS, BOSS_WAVES } from "../content/waves.ts";
import { SEED_SHOOTER } from "../content/weapons.ts";
import {
  burnEnemies,
  drySticky,
  ignite,
  movesNow,
  speedShare,
  splash,
  splashRadius,
  stick,
  stickyFactor,
} from "./core-effects.ts";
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

describe("the fire of the chili stones", () => {
  it("burns its damage in pulses until it is out; a new hit adds to it and burns again for the full time", () => {
    const state = oneAnt(1000);
    const ant = state.enemies[0]!;
    ignite(state, ant, 10);
    const events = burn(state, 1);
    expect(events.filter((event) => event.type === "enemy-hit")).toHaveLength(
      SEED_SHOOTER.chili.pulsesPerSecond,
    );
    const burned = 1000 - ant.hitPoints;
    expect(burned).toBeGreaterThan(0);
    expect(burned).toBeLessThan(10 * SEED_SHOOTER.chili.burn[0]!);
    ignite(state, ant, 10);
    burn(state, SEED_SHOOTER.chili.seconds - 0.1);
    expect(state.burns).toHaveLength(1);
    burn(state, 0.2);
    expect(state.burns).toHaveLength(0);
    expect(1000 - ant.hitPoints).toBeCloseTo(20 * SEED_SHOOTER.chili.burn[0]!);
  });

  it("kills an enemy, which is then gone; the fire of a dead enemy is gone too", () => {
    const state = oneAnt(1);
    ignite(state, state.enemies[0]!, 100);
    const events = burn(state, 1);
    expect(events.some((event) => event.type === "enemy-died")).toBe(true);
    expect(state.enemies).toHaveLength(0);
    expect(state.burns).toHaveLength(0);
    const other = oneAnt(1000);
    ignite(other, other.enemies[0]!, 10);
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
    expect(speedShare(state, ant)).toBe(SEED_SHOOTER.resin.slow);
    const moves = Array.from({ length: 100 }, () => movesNow(state, ant)).filter(Boolean).length;
    expect(Math.abs(moves - 100 * SEED_SHOOTER.resin.slow)).toBeLessThanOrEqual(1);
    // A new hit makes the time full again.
    for (let tick = 0; tick < TICKS_PER_SECOND; tick++) drySticky(state);
    stick(state, ant);
    for (let tick = 0; tick < (SEED_SHOOTER.resin.seconds - 0.1) * TICKS_PER_SECOND; tick++) {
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
    expect(ignite(boss, cracker, 10)).toBe(false);
    expect(boss.burns).toHaveLength(0);
    expect(speedShare(boss, cracker)).toBe(1);
    // The resin of a dead enemy is gone.
    stick(state, ant);
    state.enemies.length = 0;
    drySticky(state);
    expect(state.sticky).toHaveLength(0);
  });
});

/** A row of ants with this distance. All of them have these hit points. */
function row(count: number, distance: number, hitPoints: number): GameState {
  const state = createState(1, { ants: { ...FIRST_ANTS, columns: count, rows: 1 } });
  state.enemies.forEach((enemy, index) => {
    Object.assign(enemy, { state: "hovering", x: index * distance - 300, y: 100, hitPoints });
  });
  return state;
}

describe("the steps of the chili stones", () => {
  it.each([
    [1, 0],
    [2, 1],
    [3, 2],
  ])("with the step %i, the fire of a dead enemy jumps to %i near enemies", (coreStep, jumps) => {
    const state = row(5, 60, 1000);
    state.player.coreStep = coreStep;
    const [first] = state.enemies;
    first!.hitPoints = 1;
    ignite(state, first!, 20);
    const events = burn(state, 0.5);
    const jumped = events.filter((event) => event.type === "fire-jump");
    expect(jumped).toHaveLength(jumps);
    // The nearest ones burn now.
    const near = state.enemies.slice(0, jumps).map(({ id }) => id);
    expect(state.burns.map(({ id }) => id)).toEqual(near);
  });

  it("burn stronger with each step, and the fire does not jump over a wide gap", () => {
    const burnOf = (coreStep: number) => {
      const state = oneAnt(1000);
      state.player.coreStep = coreStep;
      ignite(state, state.enemies[0]!, 10);
      return state.burns[0]!.damage;
    };
    expect(burnOf(2)).toBeGreaterThan(burnOf(1));
    expect(burnOf(3)).toBeGreaterThan(burnOf(2));
    const wide = row(2, SEED_SHOOTER.chili.jumpReach + 50, 1000);
    wide.player.coreStep = 3;
    wide.enemies[0]!.hitPoints = 1;
    ignite(wide, wide.enemies[0]!, 20);
    expect(burn(wide, 0.5).some((event) => event.type === "fire-jump")).toBe(false);
  });
});

describe("the steps of the resin stones", () => {
  it("splash on the enemies near the hit: more of them with each step, and they take more damage", () => {
    const stuckWith = (coreStep: number) => {
      const state = row(12, 25, 1000);
      state.player.coreStep = coreStep;
      const [hit] = state.enemies;
      const events: SimEvent[] = [];
      splash(state, { x: hit!.x, y: hit!.y } as GameState["seeds"][number], hit!, events);
      expect(events).toEqual([
        { type: "seed-stick", x: hit!.x, y: hit!.y, radius: splashRadius(state) },
      ]);
      expect(stickyFactor(state, hit!)).toBe(SEED_SHOOTER.resin.more[coreStep - 1]);
      expect(stickyFactor(state, state.enemies.at(-1)!)).toBe(1);
      return state.sticky.length;
    };
    expect(stuckWith(1)).toBeGreaterThan(1);
    expect(stuckWith(3)).toBeGreaterThan(stuckWith(1));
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
