import { describe, expect, test } from "vitest";
import { ANT } from "../content/enemies.ts";
import { CAPSULE, LOOT, WAVE_BREAK_SECONDS } from "../content/tuning.ts";
import { WAVES } from "../content/waves.ts";
import { TICKS_PER_SECOND } from "./field.ts";
import { hurt } from "./hits.ts";
import { NO_INPUT } from "./input.ts";
import { dropLoot } from "./loot.ts";
import { createState, type GameState } from "./state.ts";
import { step } from "./step.ts";
import { runUntil } from "./testing.ts";

/** Kills each enemy of the wave at once, as a weapon would. */
function killAll(state: GameState): void {
  for (const enemy of state.enemies) hurt(state, enemy, 10_000, []);
  state.enemies = [];
}

describe("a round of waves", () => {
  test("after the last enemy of a wave, the next wave comes after a pause, with new ids", () => {
    const state = createState(1, WAVES.carpenters, { next: [WAVES.hornets, WAVES.mothers] });
    state.player.immortal = true;
    expect(state.round).toMatchObject({ number: 1, count: 3 });
    const lastId = Math.max(...state.enemies.map((enemy) => enemy.id));
    killAll(state);
    const events = runUntil(state, () => state.round.breakTicks > 0);
    expect(events).toContainEqual({ type: "wave-done", number: 1 });
    expect(state.over).toBeNull();
    // The pause: the field is free.
    runUntil(state, () => state.enemies.length > 0, WAVE_BREAK_SECONDS + 0.1);
    expect(state.round).toMatchObject({ number: 2, breakTicks: 0, startTick: state.tick - 1 });
    expect(state.enemies.every((enemy) => enemy.kind === "hornet")).toBe(true);
    expect(Math.min(...state.enemies.map((enemy) => enemy.id))).toBeGreaterThan(lastId);
    // The last wave: then the game is won.
    killAll(state);
    runUntil(state, () => state.enemies.length > 0, WAVE_BREAK_SECONDS + 0.1);
    expect(state.round.number).toBe(3);
    killAll(state);
    const last = runUntil(state, () => state.over !== null);
    expect(state.over).toBe("won");
    expect(last).toContainEqual({ type: "wave-cleared" });
  });

  test("the wasps of a later wave know their nest by its new id", () => {
    const state = createState(1, WAVES.ants, { next: [WAVES.wasps] });
    state.player.immortal = true;
    killAll(state);
    runUntil(state, () => state.enemies.length > 0, WAVE_BREAK_SECONDS + 1);
    const nest = state.enemies.find((enemy) => enemy.kind === "nest")!;
    const wasps = state.enemies.filter((enemy) => enemy.kind === "wasp");
    expect(wasps.length).toBeGreaterThan(0);
    expect(wasps.every((wasp) => wasp.nestId === nest.id)).toBe(true);
  });

  test("a game that is lost in the pause gets no next wave", () => {
    const state = createState(1, WAVES.ants, { next: [WAVES.hornets] });
    killAll(state);
    runUntil(state, () => state.round.breakTicks > 0);
    state.over = "lost";
    for (let tick = 0; tick < (WAVE_BREAK_SECONDS + 0.5) * TICKS_PER_SECOND; tick++) {
      step(state, NO_INPUT);
    }
    expect(state.enemies).toHaveLength(0);
  });
});

describe("the settings of a round", () => {
  test("toughness: a hit takes a part of its damage", () => {
    const tough = createState(1, WAVES.ants, { toughness: 2 });
    const [ant] = tough.enemies;
    hurt(tough, ant!, 4, []);
    expect(ant!.hitPoints).toBe(ANT.hitPoints - 2);
    const soft = createState(1, WAVES.ants, { toughness: 0.5 });
    expect(hurt(soft, soft.enemies[0]!, 4, [])).toBe(true);
  });

  test("loot: more pollen and more capsules, or fewer", () => {
    const drops = (loot: number) => {
      const state = createState(1, WAVES.ants, { loot });
      for (let index = 0; index < 400; index++) dropLoot(state, 0, 0);
      return {
        pollen: state.loot.filter((piece) => piece.kind === "pollen").length,
        capsules: state.loot.filter((piece) => piece.kind === "capsule").length,
      };
    };
    const normal = drops(1);
    const lots = drops(2);
    const little = drops(0.5);
    expect(lots.pollen).toBeGreaterThan(normal.pollen * 1.4);
    expect(lots.capsules).toBeGreaterThan(normal.capsules * 1.4);
    expect(little.pollen).toBeLessThan(normal.pollen * 0.75);
    expect(little.capsules).toBeLessThan(normal.capsules * 0.75);
    // At least one capsule after twice as many enemies as before.
    expect(little.capsules).toBeGreaterThanOrEqual(400 / (2 * CAPSULE.atLeastEvery) - 1);
    expect(LOOT.chance * 2).toBeLessThan(1);
  });
});
