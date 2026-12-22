import { expect, it } from "vitest";
import { FIRST_ANTS } from "../content/waves.ts";
import type { SimEvent } from "./events.ts";
import { TICKS_PER_SECOND } from "./field.ts";
import { fadeSights, markSight, sightFactor } from "./sight.ts";
import { createState, type Enemy } from "./state.ts";
import { step } from "./step.ts";
import { NO_INPUT } from "./input.ts";

function stateWithEnemy() {
  const state = createState(1, { ants: FIRST_ANTS });
  while (state.enemies.length === 0) step(state, NO_INPUT);
  Object.assign(state.player, { top: "sight", topStep: 1 });
  return { state, enemy: state.enemies[0]! };
}

it("each hit on the same enemy gives 2 % more, up to 20 %, and the marks fade", () => {
  const { state, enemy } = stateWithEnemy();
  const events: SimEvent[] = [];
  expect(sightFactor(state, enemy)).toBe(1);
  markSight(state, enemy, events);
  expect(sightFactor(state, enemy)).toBeCloseTo(1.02);
  for (let hit = 0; hit < 20; hit++) markSight(state, enemy, events);
  expect(sightFactor(state, enemy)).toBeCloseTo(1.2);
  expect(events.filter((event) => event.type === "sight-full")).toHaveLength(1);
  // The steps 2 and 3 of the way: up to 30 and 40 %.
  state.player.topStep = 2;
  expect(sightFactor(state, enemy)).toBeCloseTo(1.3);
  state.player.topStep = 3;
  expect(sightFactor(state, enemy)).toBeCloseTo(1.4);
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
  expect(sightFactor(state, boss)).toBeCloseTo(1.02);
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
