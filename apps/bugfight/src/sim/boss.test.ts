import { expect, test } from "vitest";
import { BOSS_WAVES, WAVES } from "../content/waves.ts";
import { burstWithBoss, isBoss, isDesperate, phaseCount, phaseStarts } from "./boss.ts";
import type { SimEvent } from "./events.ts";
import { NO_INPUT } from "./input.ts";
import { createState } from "./state.ts";
import { step } from "./step.ts";
import { runUntil } from "./testing.ts";

test("when a boss dies, all other enemies burst with it, and their shots are gone", () => {
  const state = createState(1, BOSS_WAVES.antqueen);
  state.player.immortal = true;
  runUntil(state, () => state.enemies.some((enemy) => enemy.kind === "bearer"), 10);
  // A drop in the flight.
  state.drops.push({ x: 0, y: 0, prevX: 0, prevY: 0, speedX: 0, speedY: -100, radius: 6 });
  const queen = state.enemies.find((enemy) => enemy.kind === "antqueen");
  const others = state.enemies.filter((enemy) => enemy !== queen).map((enemy) => enemy.id);
  expect(others.length).toBeGreaterThan(0);
  state.enemies = state.enemies.filter((enemy) => enemy !== queen);
  const events: SimEvent[] = [
    { type: "enemy-died", id: queen!.id, kind: "antqueen", x: queen!.x, y: queen!.y },
  ];
  burstWithBoss(state, events);
  expect(state.enemies).toHaveLength(0);
  expect(state.drops).toHaveLength(0);
  const died = events.filter((event) => event.type === "enemy-died").map((event) => event.id);
  expect(died).toEqual([queen!.id, ...others]);
  // The game is won in the next tick: no enemy is left.
  const next = step(state, NO_INPUT);
  expect(next).toContainEqual({ type: "wave-cleared" });
});

test("the death of an enemy that is no boss takes no one with it", () => {
  const state = createState(1, WAVES.ants);
  const [ant] = state.enemies;
  const count = state.enemies.length;
  burstWithBoss(state, [{ type: "enemy-died", id: ant!.id, kind: "ant", x: 0, y: 0 }]);
  expect(state.enemies).toHaveLength(count);
});

test("a mini boss has 3 phases, the boss of a chapter 5: each is desperate in the last third of its phases", () => {
  const miniBoss = createState(1, BOSS_WAVES.seedcracker).enemies.find(isBoss)!;
  expect(phaseCount(miniBoss)).toBe(3);
  expect(phaseStarts(miniBoss).map((start) => Math.round(start * 100))).toEqual([67, 33]);
  const queen = createState(1, BOSS_WAVES.antqueen).enemies.find(isBoss)!;
  expect(phaseCount(queen)).toBe(5);
  expect(phaseStarts(queen).map((start) => Math.round(start * 100))).toEqual([80, 60, 40, 20]);
  const desperate = (boss: typeof queen, phases: number[]) =>
    phases.map((phase) => {
      Object.assign(boss, { phase });
      return isDesperate(boss);
    });
  expect(desperate(miniBoss, [1, 2, 3])).toEqual([false, false, true]);
  expect(desperate(queen, [1, 2, 3, 4, 5])).toEqual([false, false, false, true, true]);
});
