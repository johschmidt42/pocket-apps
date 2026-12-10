import { describe, expect, test } from "vitest";
import { LEAF, LEAFCUTTER } from "../content/enemies.ts";
import { WAVES } from "../content/waves.ts";
import { FIELD, TICKS_PER_SECOND } from "./field.ts";
import { burnLeaf, catchInLeaf, leafInBeam, moveLeaves, tearLeaves } from "./leafcutters.ts";
import { NO_INPUT } from "./input.ts";
import {
  createState,
  type FallingLeaf,
  type GameState,
  type Leafcutter,
  type Seed,
} from "./state.ts";
import { step } from "./step.ts";
import { runUntil } from "./testing.ts";

const BLOCK = WAVES.leafcutters.leafcutters!;

const antsOf = (state: GameState): Leafcutter[] =>
  state.enemies.filter((enemy): enemy is Leafcutter => enemy.kind === "leafcutter");

/** A game with the block of leafcutter ants. Nothing can hurt Seven. */
function game(): GameState {
  const state = createState(1, WAVES.leafcutters);
  state.player.immortal = true;
  return state;
}

/** A leaf at a place, as if an ant had just cut it. */
function leafAt(state: GameState, x: number, y: number): FallingLeaf {
  const leaf = { x, y, prevX: x, prevY: y, startX: x, age: 0, hitPoints: LEAF.hitPoints, look: 0 };
  state.leaves.push(leaf);
  return leaf;
}

/** A stone of Seven at a place. */
const stone = (x: number, y: number): Seed => ({
  x,
  y,
  prevX: x,
  prevY: y,
  speedX: 0,
  kind: "stone",
  pierce: 0,
  charged: false,
  hit: [],
  speedY: 900,
  radius: 7,
  damage: 8,
});

describe("the leafcutter ants", () => {
  test("fly in a block as the flying ants, and one stone kills one", () => {
    const state = game();
    expect(antsOf(state)).toHaveLength(BLOCK.columns * BLOCK.rows);
    expect(antsOf(state).every((ant) => ant.hitPoints === LEAFCUTTER.hitPoints)).toBe(true);
  });

  test("cut leaves at their places in the block; the leaves sail down in a zigzag and leave at the bottom edge", () => {
    const state = game();
    expect(state.leaves).toHaveLength(0);
    const events = runUntil(state, () => state.leaves.length > 0, 20);
    const [leaf] = state.leaves;
    // The sound hears the cut.
    expect(events.filter((event) => event.type === "leaf-cut")).toHaveLength(1);
    const xs: number[] = [];
    runUntil(
      state,
      () => {
        if (!state.leaves.includes(leaf!)) return true;
        xs.push(leaf!.x);
        return false;
      },
      20,
    );
    // It sailed to both sides of its start, and it fell out at the bottom edge.
    expect(Math.max(...xs) - Math.min(...xs)).toBeGreaterThan(LEAF.swayDistance);
    expect(leaf!.y).toBeLessThan(-FIELD.height / 2);
  });

  test("a leaf catches the stones until it tears", () => {
    const state = game();
    const leaf = leafAt(state, 0, 100);
    const events: Parameters<typeof catchInLeaf>[2] = [];
    expect(catchInLeaf(state, stone(500, 100), events)).toBe(false);
    expect(catchInLeaf(state, stone(5, 95), events)).toBe(true);
    expect(leaf.hitPoints).toBe(LEAF.hitPoints - 8);
    expect(events).toContainEqual({ type: "leaf-hit", x: 0, y: 100 });
    catchInLeaf(state, stone(0, 100), events);
    catchInLeaf(state, stone(0, 100), events);
    expect(state.leaves).toHaveLength(0);
    expect(events.some((event) => event.type === "leaf-torn")).toBe(true);
  });

  test("a stone of Seven sticks in a leaf before it reaches the ant behind it", () => {
    const state = game();
    // An ant of the bottom row: no other ant is under it.
    const ant = antsOf(state).find((one) => one.row === BLOCK.rows - 1)!;
    runUntil(state, () => ant.state === "formation");
    state.leaves = [];
    state.player.x = ant.x;
    state.player.y = ant.y - 300;
    const leaf = leafAt(state, ant.x, ant.y - 120);
    leaf.startX = ant.x;
    state.seeds.push(stone(ant.x, ant.y - 200));
    for (let tick = 0; tick < TICKS_PER_SECOND / 4; tick++) step(state, NO_INPUT);
    expect(leaf.hitPoints).toBeLessThan(LEAF.hitPoints);
    expect(ant.hitPoints).toBe(LEAFCUTTER.hitPoints);
  });

  test("the beam meets the nearest leaf above it and burns it fast", () => {
    const state = game();
    const near = leafAt(state, 0, 0);
    leafAt(state, 0, 200);
    leafAt(state, 300, -100);
    expect(leafInBeam(state, 0, 6, -300)?.leaf).toBe(near);
    expect(leafInBeam(state, 0, 6, 300)).toBeNull();
    const events: Parameters<typeof burnLeaf>[3] = [];
    burnLeaf(state, near, 4, events);
    expect(near.hitPoints).toBe(LEAF.hitPoints - 4 * LEAF.beamBurn);
  });

  test("the beam of the burning glass burns a leaf over Seven in the game", () => {
    const state = game();
    state.enemies = [];
    state.player.primary = "lens";
    state.player.weapon = "lens";
    const leaf = leafAt(state, state.player.x, state.player.y + 200);
    leaf.startX = state.player.x;
    leaf.look = 0;
    // The beam stops at the leaf while the leaf burns.
    let stopped = false;
    for (let tick = 0; tick < TICKS_PER_SECOND / 2 && leaf.hitPoints === LEAF.hitPoints; tick++) {
      step(state, { ...NO_INPUT, fire: true });
      stopped = (state.beam?.toY ?? Infinity) <= leaf.y;
    }
    expect(leaf.hitPoints).toBeLessThan(LEAF.hitPoints);
    expect(stopped).toBe(true);
  });

  test("a chestnut rocket tears all leaves in its circle", () => {
    const state = game();
    leafAt(state, 0, 0);
    leafAt(state, 50, 20);
    const far = leafAt(state, 600, 0);
    const events: Parameters<typeof tearLeaves>[3] = [];
    tearLeaves(state, { x: 0, y: 0 }, 100, events);
    expect(state.leaves).toEqual([far]);
    expect(events.filter((event) => event.type === "leaf-torn")).toHaveLength(2);
  });

  test("no ant cuts a leaf after the end of the game, and the leaves fall on", () => {
    const state = game();
    runUntil(state, () => state.leaves.length > 0, 20);
    state.over = "won";
    const count = state.leaves.length;
    const [leaf] = state.leaves;
    const before = leaf!.y;
    moveLeaves(state);
    expect(leaf!.y).toBeLessThan(before);
    for (let tick = 0; tick < 2 * TICKS_PER_SECOND; tick++) step(state, NO_INPUT);
    expect(state.leaves.length).toBeLessThanOrEqual(count);
  });
});
