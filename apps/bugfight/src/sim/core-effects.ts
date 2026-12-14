import { isReachable, isUnderWater, simOf } from "./enemy-kinds.ts";
import { bodyOf } from "../content/enemies.ts";
import { SEED_SHOOTER } from "../content/weapons.ts";
import { isBossKind } from "./boss.ts";
import { ticksOf } from "./enemy-helpers.ts";
import type { SimEvent } from "./events.ts";
import { TICKS_PER_SECOND } from "./field.ts";
import { hurt } from "./hits.ts";
import type { Enemy, GameState, Seed } from "./state.ts";

/**
 * What the chili stones and the resin stones leave on an enemy (a prototype of the upgrades, 2026-12-10). A chili stone
 * sets the enemy on fire: each hit adds to the fire, and the fire burns its damage in pulses until it is out. A resin
 * stone sticks the enemy: it moves and attacks slower for a short time. `moveEnemies()` asks `movesNow()`.
 */

const BURN_TICKS = ticksOf(SEED_SHOOTER.chili.seconds);
const PULSE_TICKS = Math.round(TICKS_PER_SECOND / SEED_SHOOTER.chili.pulsesPerSecond);
const STICKY_TICKS = ticksOf(SEED_SHOOTER.resin.seconds);

/**
 * True for an enemy that no fire and no resin holds on: a boss (the user's wish, 2026-12-10), and the plants of the water
 * pearl. They are wet, and flames on all of them would hide what is in them.
 */
function isSafe({ kind }: Enemy): boolean {
  return isBossKind(kind) || kind === "pondtile";
}

/**
 * A chili stone with this damage hit the enemy: its fire gets more, and burns again for its full time. Returns
 * true if the enemy burns.
 */
export function ignite(state: GameState, enemy: Enemy, damage: number): boolean {
  if (isSafe(enemy)) return false;
  const added = damage * SEED_SHOOTER.chili.burn;
  const burn = state.burns.find((candidate) => candidate.id === enemy.id);
  if (burn === undefined) {
    state.burns.push({ id: enemy.id, damage: added, ticks: BURN_TICKS, pulseTicks: PULSE_TICKS });
    return true;
  }
  burn.damage += added;
  burn.ticks = BURN_TICKS;
  return true;
}

/**
 * A resin stone hit the enemy: it sticks for the full time again. Returns true if the enemy sticks.
 */
export function stick(state: GameState, enemy: Enemy): boolean {
  if (isSafe(enemy)) return false;
  const sticky = state.sticky.find((candidate) => candidate.id === enemy.id);
  if (sticky === undefined) state.sticky.push({ id: enemy.id, ticks: STICKY_TICKS, carry: 0 });
  else sticky.ticks = STICKY_TICKS;
  return true;
}

/**
 * Each fire burns for one tick. At each pulse, it does a part of its damage: the damage that is left, shared over the
 * pulses that are left. A fire on a dead enemy is gone; an enemy that the fire kills is gone too. An enemy that dives into
 * the pond puts its fire out.
 */
export function burnEnemies(state: GameState, events: SimEvent[]): void {
  let kept = 0;
  for (const burn of state.burns) {
    const index = state.enemies.findIndex((enemy) => enemy.id === burn.id);
    const enemy = state.enemies[index];
    if (enemy === undefined) continue;
    // Water puts out a fire: an enemy that dives burns no more.
    if (isUnderWater(enemy)) continue;
    burn.ticks -= 1;
    burn.pulseTicks -= 1;
    if (burn.pulseTicks <= 0 || burn.ticks <= 0) {
      burn.pulseTicks = PULSE_TICKS;
      const pulses = Math.max(Math.ceil(burn.ticks / PULSE_TICKS), 1);
      const damage = burn.ticks <= 0 ? burn.damage : burn.damage / pulses;
      burn.damage -= damage;
      if (hurt(state, enemy, damage, events)) {
        state.enemies.splice(index, 1);
        continue;
      }
    }
    if (burn.ticks <= 0) continue;
    state.burns[kept] = burn;
    kept += 1;
  }
  state.burns.length = kept;
}

/** The resin on each enemy dries for one tick. The resin of a dead enemy is gone. */
export function drySticky(state: GameState): void {
  let kept = 0;
  for (const sticky of state.sticky) {
    sticky.ticks -= 1;
    if (sticky.ticks <= 0) continue;
    if (!state.enemies.some((enemy) => enemy.id === sticky.id)) continue;
    state.sticky[kept] = sticky;
    kept += 1;
  }
  state.sticky.length = kept;
}

/** The share of its speed that an enemy has: less while it sticks. */
export function speedShare(state: GameState, enemy: Enemy): number {
  return state.sticky.some((sticky) => sticky.id === enemy.id) ? SEED_SHOOTER.resin.slow : 1;
}

/**
 * True if the enemy moves in this tick. A sticky enemy saves its share of a move in each tick, and moves when it has a
 * full move: at half the speed, it moves in each second tick. All of it is slower: its way and its times.
 */
export function movesNow(state: GameState, enemy: Enemy): boolean {
  const sticky = state.sticky.find((candidate) => candidate.id === enemy.id);
  if (sticky === undefined) return true;
  sticky.carry += speedShare(state, enemy);
  if (sticky.carry < 1) return false;
  sticky.carry -= 1;
  return true;
}

/**
 * A blast stone of the finale drum bursts: each enemy in its radius (but not one that waits out of the field) takes
 * `damage` times the damage of the stone. A kill gives the refill drum nothing: the two drums are two ways.
 */
export function finaleBlast(state: GameState, seed: Seed, events: SimEvent[]): void {
  const { radius, damage } = SEED_SHOOTER.drums.finale;
  events.push({ type: "finale-blast", x: seed.x, y: seed.y });
  let kept = 0;
  for (const enemy of state.enemies) {
    const near =
      Math.hypot(enemy.x - seed.x, enemy.y - seed.y) < radius + bodyOf(enemy.kind).radius;
    if (near && isReachable(enemy))
      simOf(enemy.kind).push?.(enemy, seed, seed.damage * damage, events);
    if (isReachable(enemy) && near && hurt(state, enemy, seed.damage * damage, events)) continue;
    state.enemies[kept] = enemy;
    kept += 1;
  }
  state.enemies.length = kept;
}
