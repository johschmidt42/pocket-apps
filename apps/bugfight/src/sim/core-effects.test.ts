import { describe, expect, it } from "vitest";
import { FIRST_ANTS, BOSS_WAVES } from "../content/waves.ts";
import { SEED_SHOOTER } from "../content/weapons.ts";
import { burnEnemies, drySticky, ignite, movesNow, speedShare, stick } from "./core-effects.ts";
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
    expect(burned).toBeLessThan(10 * SEED_SHOOTER.chili.burn);
    ignite(state, ant, 10);
    burn(state, SEED_SHOOTER.chili.seconds - 0.1);
    expect(state.burns).toHaveLength(1);
    burn(state, 0.2);
    expect(state.burns).toHaveLength(0);
    expect(1000 - ant.hitPoints).toBeCloseTo(20 * SEED_SHOOTER.chili.burn);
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
