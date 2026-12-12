import { BIG_SEED } from "../content/enemies.ts";
import { OUT_OF_FIELD, type Point } from "./enemy-helpers.ts";
import type { SimEvent } from "./events.ts";
import { FIELD, TICK_SECONDS } from "./field.ts";
import { dropPollen } from "./loot.ts";
import type { BigSeed, GameState } from "./state.ts";

// The big seeds of the seed cracker (`seedcracker.ts`): it tosses them at Seven. A seed flies in a straight line, always
// down, bounces off the sides of the field and leaves the field at the bottom. It spins. See `BIG_SEED`. A seed moves
// only in a wave with the group `bigSeeds` (as each enemy): the wave of the boss fight has it (`BOSS_WAVES`).

/** A wave of the seed cracker has no big seeds at its start: they come when it tosses them. */
export function addBigSeeds(): void {
  // Nothing to add.
}

/** The steepest and the flattest directions of a big seed (radians): always at least `BIG_SEED.down` down. */
const LOWEST = -Math.PI + BIG_SEED.down;
const HIGHEST = -BIG_SEED.down;

/**
 * The directions (radians) of `count` big seeds of one toss at `aim`, `spread` apart: always down. The whole fan moves
 * into the directions that go down, so that two seeds never fly on one path.
 */
export function tossAngles(aim: number, count: number, spread: number): number[] {
  const half = (spread * (count - 1)) / 2;
  // Over the jaws and to the left, the clamp would give the right side: the seeds fly down at the left side.
  const down = aim > Math.PI / 2 ? LOWEST : aim;
  const middle = Math.min(Math.max(down, LOWEST + half), HIGHEST - half);
  return Array.from({ length: count }, (_, index) => middle - half + index * spread);
}

/** A new big seed at a place, in a direction (radians). */
export function newBigSeed(id: number, at: Point, angle: number): BigSeed {
  return {
    kind: "bigseed",
    id,
    x: at.x,
    y: at.y,
    prevX: at.x,
    prevY: at.y,
    hitPoints: BIG_SEED.hitPoints,
    state: "flying",
    stateTicks: 0,
    delayTicks: 0,
    gasTicks: 0,
    speedX: Math.cos(angle) * BIG_SEED.speed,
    speedY: Math.sin(angle) * BIG_SEED.speed,
    spin: 0,
  };
}

/** Moves a big seed for one tick: on its line, and off the sides of the field. It spins. */
export function moveBigSeed(
  _state: GameState,
  seed: BigSeed,
  _group: unknown,
  events: SimEvent[],
): void {
  seed.x += seed.speedX * TICK_SECONDS;
  seed.y += seed.speedY * TICK_SECONDS;
  seed.spin += 2 * Math.PI * BIG_SEED.spin * TICK_SECONDS * (seed.speedX >= 0 ? -1 : 1);
  const side = FIELD.width / 2 - BIG_SEED.radius;
  if (Math.abs(seed.x) > side && Math.sign(seed.x) === Math.sign(seed.speedX)) {
    seed.x = Math.sign(seed.x) * side;
    seed.speedX = -seed.speedX;
    events.push({ type: "seed-bounce", x: seed.x, y: seed.y });
  }
}

/** True for a big seed under the bottom edge: it left the field. */
function isOut(seed: BigSeed): boolean {
  return seed.y < -FIELD.height / 2 - BIG_SEED.radius - OUT_OF_FIELD;
}

/** The big seeds for one tick (`startAttacks` of the kind "bigseed"): a seed under the bottom edge is gone. */
export function seedsLeave(state: GameState): void {
  state.enemies = state.enemies.filter((enemy) => enemy.kind !== "bigseed" || !isOut(enemy));
}

/** A big seed cracks: its pollen falls. In the campaign, the boss keeps all pollen (`bossKeepsPollen()`). */
export function bigSeedDied(state: GameState, seed: BigSeed): void {
  dropPollen(state, seed.x, seed.y, BIG_SEED.pollen);
}
