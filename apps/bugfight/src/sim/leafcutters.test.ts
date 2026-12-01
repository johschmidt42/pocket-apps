import { describe, expect, test } from "vitest";
import { LEAFCUTTER } from "../content/enemies.ts";
import { WAVES } from "../content/waves.ts";
import type { SimEvent } from "./events.ts";
import { gasHits, hurt } from "./hits.ts";
import { leafOf } from "./leafcutters.ts";
import { createState, type GameState, type Leafcutter } from "./state.ts";
import { runUntil } from "./testing.ts";

const BLOCK = WAVES.leafcutters.leafcutters!;

const antsOf = (state: GameState): Leafcutter[] =>
  state.enemies.filter((enemy): enemy is Leafcutter => enemy.kind === "leafcutter");

/** A game with the block of leafcutter ants, after the first one is at its place. Nothing can hurt Seven. */
function blockGame(): { state: GameState; ant: Leafcutter } {
  const state = createState(1, WAVES.leafcutters);
  state.player.immortal = true;
  const ant = antsOf(state)[0]!;
  runUntil(state, () => ant.state === "formation" || ant.state === "spitting");
  return { state, ant };
}

describe("the leafcutter ants", () => {
  test("fly in a block as the flying ants, each one with a whole leaf", () => {
    const state = createState(1, WAVES.leafcutters);
    expect(antsOf(state)).toHaveLength(BLOCK.columns * BLOCK.rows);
    expect(antsOf(state).every((ant) => leafOf(ant) === 1)).toBe(true);
  });

  test("the leaf takes the stones until it tears; then one stone kills the ant", () => {
    const { state, ant } = blockGame();
    const events: SimEvent[] = [];
    expect(hurt(state, ant, 8, events)).toBe(false);
    expect(ant.hitPoints).toBe(LEAFCUTTER.hitPoints);
    expect(leafOf(ant)).toBeCloseTo(2 / 3, 6);
    expect(events).toContainEqual({ type: "enemy-hit", id: ant.id });
    hurt(state, ant, 8, events);
    expect(events.some((event) => event.type === "leaf-torn")).toBe(false);
    hurt(state, ant, 8, events);
    expect(leafOf(ant)).toBe(0);
    expect(events.some((event) => event.type === "leaf-torn")).toBe(true);
    expect(ant.hitPoints).toBe(LEAFCUTTER.hitPoints);
    expect(hurt(state, ant, 8, events)).toBe(true);
  });

  test("the gas goes under the leaf and hurts the body", () => {
    const { state, ant } = blockGame();
    state.puffs.push({
      x: ant.x,
      y: ant.y,
      prevX: ant.x,
      prevY: ant.y,
      speedX: 0,
      speedY: 0,
      age: 0,
      life: 60,
      radius: 30,
      startRadius: 30,
      endRadius: 30,
      damage: 3,
      look: 0,
    });
    gasHits(state, []);
    expect(ant.hitPoints).toBe(LEAFCUTTER.hitPoints - 3);
    expect(leafOf(ant)).toBe(1);
  });
});
