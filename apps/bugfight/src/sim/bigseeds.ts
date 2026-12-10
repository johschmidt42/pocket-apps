import { BIG_SEED } from "../content/enemies.ts";
import { OUT_OF_FIELD, type Point } from "./enemy-helpers.ts";
import type { SimEvent } from "./events.ts";
import { FIELD, TICK_SECONDS } from "./field.ts";
import { dropPollen } from "./loot.ts";
import type { BigSeed, GameState } from "./state.ts";

// The big seeds of the seed cracker (`seedcracker.ts`): it tosses them at Seven. A seed flies in a straight line, always
// down, bounces off the sides of the field and leaves the field at the bottom. It spins. See `BIG_SEED`.

/** A wave of the seed cracker has no big seeds at its start: they come when it tosses them. */
export function addBigSeeds(): void {
  // Nothing to add.
}

/** A new big seed at a place, in a direction (radians), but always at least `BIG_SEED.down` down. */
export function newBigSeed(id: number, at: Point, angle: number): BigSeed {
  const lowest = -Math.PI + BIG_SEED.down;
  const highest = -BIG_SEED.down;
  // Over its place and to the left, the clamp would give the right side: it flies down at the left side.
  const aim = angle > Math.PI / 2 ? lowest : Math.min(Math.max(angle, lowest), highest);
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
    speedX: Math.cos(aim) * BIG_SEED.speed,
    speedY: Math.sin(aim) * BIG_SEED.speed,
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

/** A big seed cracks: its pollen falls. */
export function bigSeedDied(state: GameState, seed: BigSeed): void {
  dropPollen(state, seed.x, seed.y, BIG_SEED.pollen);
}
