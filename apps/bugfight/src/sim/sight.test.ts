import { expect, it } from "vitest";
import { FIRST_ANTS } from "../content/waves.ts";
import type { SimEvent } from "./events.ts";
import { fadeSights, markSight, sightFactor } from "./sight.ts";
import { createState, type Enemy } from "./state.ts";
import { step } from "./step.ts";
import { NO_INPUT } from "./input.ts";

function stateWithEnemy() {
  const state = createState(1, { ants: FIRST_ANTS });
  while (state.enemies.length === 0) step(state, NO_INPUT);
  state.player.sight = true;
  return { state, enemy: state.enemies[0]! };
}

it("PROTOTYPE: each hit on the same enemy gives 2 % more, up to 20 %, and the marks fade", () => {
  const { state, enemy } = stateWithEnemy();
  const events: SimEvent[] = [];
  expect(sightFactor(state, enemy)).toBe(1);
  markSight(state, enemy, events);
  expect(sightFactor(state, enemy)).toBeCloseTo(1.02);
  for (let hit = 0; hit < 20; hit++) markSight(state, enemy, events);
  expect(sightFactor(state, enemy)).toBeCloseTo(1.2);
  expect(events.filter((event) => event.type === "sight-full")).toHaveLength(1);
  for (let tick = 0; tick < 1.2 * 120; tick++) fadeSights(state);
  expect(sightFactor(state, enemy)).toBe(1);
});

it("PROTOTYPE: a silverfish slips out of the sight, and a boss gets no marks", () => {
  const { state, enemy } = stateWithEnemy();
  const events: SimEvent[] = [];
  const silverfish = { ...enemy, id: 900, kind: "silverfish" } as Enemy;
  markSight(state, silverfish, events);
  markSight(state, silverfish, events);
  expect(sightFactor(state, silverfish)).toBe(1);
  expect(events.filter((event) => event.type === "sight-slip")).toHaveLength(1);
  const boss = { ...enemy, id: 901, kind: "antqueen" } as Enemy;
  markSight(state, boss, events);
  expect(sightFactor(state, boss)).toBe(1);
});
