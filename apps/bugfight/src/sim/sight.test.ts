import { expect, it } from "vitest";
import { FIRST_ANTS } from "../content/waves.ts";
import type { SimEvent } from "./events.ts";
import { TICKS_PER_SECOND } from "./field.ts";
import { fadeSights, markSight, sightFactor, steerToMarks } from "./sight.ts";
import { createState, type Enemy, type Seed } from "./state.ts";
import { step } from "./step.ts";
import { NO_INPUT } from "./input.ts";

function stateWithEnemy() {
  const state = createState(1, { ants: FIRST_ANTS });
  while (state.enemies.length === 0) step(state, NO_INPUT);
  Object.assign(state.player, { top: "sight", topStep: 1 });
  return { state, enemy: state.enemies[0]! };
}

it("each hit on the same enemy gives 1.5 % more, up to 15 %, and the marks fade", () => {
  const { state, enemy } = stateWithEnemy();
  const events: SimEvent[] = [];
  expect(sightFactor(state, enemy)).toBe(1);
  markSight(state, enemy, events);
  expect(sightFactor(state, enemy)).toBeCloseTo(1.015, 4);
  for (let hit = 0; hit < 20; hit++) markSight(state, enemy, events);
  expect(sightFactor(state, enemy)).toBeCloseTo(1.15);
  expect(events.filter((event) => event.type === "sight-full")).toHaveLength(1);
  // The steps 2 and 3 of the way: up to 20 and 25 %.
  state.player.topStep = 2;
  expect(sightFactor(state, enemy)).toBeCloseTo(1.2);
  state.player.topStep = 3;
  expect(sightFactor(state, enemy)).toBeCloseTo(1.25);
  for (let tick = 0; tick < 120; tick++) fadeSights(state);
  expect(sightFactor(state, enemy)).toBe(1);
});

it("a silverfish slips out of the sight, and a boss gets marks too", () => {
  const { state, enemy } = stateWithEnemy();
  const events: SimEvent[] = [];
  const silverfish = { ...enemy, id: 900, kind: "silverfish" } as Enemy;
  markSight(state, silverfish, events);
  markSight(state, silverfish, events);
  expect(sightFactor(state, silverfish)).toBe(1);
  expect(events.filter((event) => event.type === "sight-slip")).toHaveLength(1);
  const boss = { ...enemy, id: 901, kind: "antqueen" } as Enemy;
  markSight(state, boss, events);
  expect(sightFactor(state, boss)).toBeCloseTo(1.015, 4);
});

it("beats a tough enemy with fewer stones, and the most with step 3", () => {
  const seconds = (gun: object) => {
    const state = createState(1, { ants: { ...FIRST_ANTS, columns: 1, rows: 1, swayDistance: 0 } });
    const ant = state.enemies[0]!;
    Object.assign(ant, { state: "formation", hitPoints: 400 });
    Object.assign(state.player, { primary: "seeds", weapon: "seeds", immortal: true, ...gun });
    state.player.x = ant.x;
    while (state.enemies.length > 0 && state.tick < 60 * TICKS_PER_SECOND) {
      state.player.x = ant.x;
      step(state, { ...NO_INPUT, fire: true });
    }
    return state.tick / TICKS_PER_SECOND;
  };
  const plain = seconds({});
  const first = seconds({ top: "sight", topStep: 1 });
  expect(first).toBeLessThan(plain);
  expect(seconds({ top: "sight", topStep: 3 })).toBeLessThan(first);
});

it("bends the stones a little to an enemy with three marks at step 4, and to no other one", () => {
  const { state, enemy } = stateWithEnemy();
  Object.assign(enemy, { state: "formation", x: 60, y: 300 });
  const stone = (more: Partial<Seed> = {}): Seed => ({
    ...{ x: 0, y: -300, prevX: 0, prevY: -300, speedX: 0, speedY: 1700, radius: 8, damage: 8 },
    ...{ kind: "stone", pierce: 0, finale: false, hit: [], ...more },
  });
  /** The speed to the side after one tick of the sight. */
  const bend = (more: Partial<Seed> = {}) => {
    state.seeds = [stone(more)];
    steerToMarks(state);
    return state.seeds[0]!.speedX;
  };
  state.player.topStep = 4;
  for (let hit = 0; hit < 2; hit++) markSight(state, enemy, []);
  expect(bend()).toBe(0);
  markSight(state, enemy, []);
  // A little: at most 0.35 radians in a second. The speed stays the same.
  expect(bend()).toBeCloseTo(1700 * Math.sin(0.35 / TICKS_PER_SECOND), 3);
  expect(Math.hypot(state.seeds[0]!.speedX, state.seeds[0]!.speedY)).toBeCloseTo(1700);
  // Not for a stone that already hit it, a splinter, a shot of the companion, or a stone far beside its way.
  expect(bend({ hit: [enemy.id] })).toBe(0);
  expect(bend({ kind: "splinter" })).toBe(0);
  expect(bend({ glow: { kind: "friend" } })).toBe(0);
  expect(bend({ x: -600 })).toBe(0);
  state.player.topStep = 3;
  expect(bend()).toBe(0);
});
