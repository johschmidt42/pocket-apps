import { expect, test } from "vitest";
import { ANT } from "../content/enemies.ts";
import { SILK_BOMB } from "../content/weapons.ts";
import { BOSS_WAVES, WAVES } from "../content/waves.ts";
import { isBoss } from "./boss.ts";
import { isWrapped, settleShare, wrap } from "./cocoons.ts";
import type { SimEvent } from "./events.ts";
import { TICKS_PER_SECOND } from "./field.ts";
import { NO_INPUT } from "./input.ts";
import { createState, type Enemy, type GameState } from "./state.ts";
import { step } from "./step.ts";

const WRAP_TICKS = Math.round(SILK_BOMB.wrapSeconds * TICKS_PER_SECOND);

function run(state: GameState, ticks: number): SimEvent[] {
  const events: SimEvent[] = [];
  for (let tick = 0; tick < ticks; tick++) events.push(...step(state, NO_INPUT));
  return events;
}

/** The block of ants at its place. Nothing hurts Seven. */
function antGame(): GameState {
  const state = createState(1, WAVES.ants);
  state.player.immortal = true;
  run(state, 6 * TICKS_PER_SECOND);
  return state;
}

/** A copy of the place, the state and the time of an enemy. */
const snapshot = (enemy: Enemy) => ({
  x: enemy.x,
  y: enemy.y,
  state: enemy.state,
  stateTicks: enemy.stateTicks,
});

test("a wrapped enemy does not move, and its time waits", () => {
  const state = antGame();
  const ant = state.enemies[0]!;
  const other = state.enemies[1]!;
  wrap(state, ant);
  const before = snapshot(ant);
  const otherX = other.x;
  run(state, 2 * TICKS_PER_SECOND);
  expect(isWrapped(state, ant)).toBe(true);
  expect(snapshot(ant)).toEqual(before);
  // The block moves on without it.
  expect(other.x).not.toBe(otherX);
  expect(isWrapped(state, other)).toBe(false);
});

test("a wrapped enemy takes damage as usual, and its body does not hurt Seven", () => {
  const state = antGame();
  state.player.immortal = false;
  const ant = state.enemies[0]!;
  wrap(state, ant);
  state.player.x = ant.x;
  state.player.y = ant.y;
  state.drops = [];
  // The ants spit no drop: the random numbers stop at 0.
  state.seed = 0;
  const events = run(state, 10);
  expect(events.some((event) => event.type === "player-hit")).toBe(false);
  state.seeds.push({
    x: ant.x,
    y: ant.y,
    prevX: ant.x,
    prevY: ant.y,
    speedX: 0,
    kind: "stone",
    pierce: 0,
    finale: false,
    hit: [],
    speedY: 0,
    radius: 7,
    damage: 3,
  });
  step(state, NO_INPUT);
  expect(ant.hitPoints).toBe(ANT.hitPoints - 3);
});

test("a wrapped enemy does not attack: the attacks of its kind pass it by", () => {
  const wave = {
    ...WAVES.all,
    stinkbugs: { count: 2, top: 270 },
    wasps: { nests: 1, top: 290, wasps: 4 },
  };
  const state = createState(3, wave);
  state.player.immortal = true;
  run(state, 7 * TICKS_PER_SECOND);
  for (const enemy of state.enemies) {
    if (enemy.state !== "waiting") wrap(state, enemy);
  }
  const wrapped = state.enemies.filter((enemy) => isWrapped(state, enemy));
  const before = wrapped.map(snapshot);
  state.drops = [];
  state.stinkBombs = [];
  run(state, 2.5 * TICKS_PER_SECOND);
  // No wrapped enemy started an attack, and none of them shot.
  expect(wrapped.map(snapshot)).toEqual(before);
  expect(state.drops).toHaveLength(0);
  expect(state.stinkBombs).toHaveLength(0);
});

test("the silk tears after its time, and the enemy glides back to its place without a jump", () => {
  const state = antGame();
  const ant = state.enemies[0]!;
  wrap(state, ant);
  run(state, WRAP_TICKS - 1);
  const torn = step(state, NO_INPUT);
  expect(torn).toContainEqual(expect.objectContaining({ type: "silk-torn", id: ant.id }));
  expect(isWrapped(state, ant)).toBe(false);
  // The place of the ant in the block moved on. The ant glides there: no move in one tick is large.
  expect(settleShare(state, ant)).toBeLessThan(0.1);
  let longest = 0;
  for (let tick = 0; tick < SILK_BOMB.settleSeconds * TICKS_PER_SECOND; tick++) {
    step(state, NO_INPUT);
    longest = Math.max(longest, Math.hypot(ant.x - ant.prevX, ant.y - ant.prevY));
  }
  expect(longest).toBeLessThan(15);
  // Then the cocoon is gone, and the ant flies with its block again.
  expect(state.cocoons).toHaveLength(0);
  expect(settleShare(state, ant)).toBe(1);
  const neighbor = state.enemies[1]!;
  const gap = neighbor.x - ant.x;
  run(state, 60);
  expect(neighbor.x - ant.x).toBeCloseTo(gap, 3);
});

test("a new net makes the time full again, and a dead enemy loses its cocoon", () => {
  const state = antGame();
  const ant = state.enemies[0]!;
  wrap(state, ant);
  run(state, 100);
  expect(state.cocoons[0]!.wrapTicks).toBe(WRAP_TICKS - 100);
  wrap(state, ant);
  expect(state.cocoons).toHaveLength(1);
  expect(state.cocoons[0]!.wrapTicks).toBe(WRAP_TICKS);
  state.enemies.splice(0, 1);
  step(state, NO_INPUT);
  expect(state.cocoons).toHaveLength(0);
});

test("a boss tears the silk sooner than the other enemies, also with a stronger bomb", () => {
  const state = createState(1, BOSS_WAVES.flylord);
  const boss = state.enemies.find(isBoss)!;
  wrap(state, boss);
  expect(state.cocoons[0]!.wrapTicks).toBe(1.2 * TICKS_PER_SECOND);
  wrap(state, boss, 1.75);
  expect(state.cocoons[0]!.wrapTicks).toBeCloseTo(2.1 * TICKS_PER_SECOND, 0);
});
