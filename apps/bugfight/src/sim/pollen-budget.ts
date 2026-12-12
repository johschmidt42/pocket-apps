import { isBoss } from "./boss.ts";
import { simOf } from "./enemy-kinds.ts";
import type { Enemy, GameState } from "./state.ts";

// The fixed sum of pollen of a level of the campaign (`round.budget`; the user's wish, 2026-12-12: "ich würde gerne fix
// festlegen, wie viele Pollen es pro Level gibt"). The sums are in `content/campaign.ts` (`pollen` of each level). The
// free play has no sum (null): there, each dead enemy drops pollen by chance.

/** In a boss fight, the boss keeps this part of the pollen for its shower: its helpers and its seeds share the rest. */
const BOSS_PART = 0.6;

/** True while a boss lives. */
export function hasBoss(state: GameState): boolean {
  return state.enemies.some((enemy) => isBoss(enemy) && enemy.hitPoints > 0);
}

/**
 * The grains that may still fall now. Without a fixed sum: no limit. Each wave gets the same part of the sum: the grains
 * of the later waves are not open yet. A wave that could not drop all its grains leaves them to the next one.
 */
export function openGrains(state: GameState): number {
  const { budget, number, count } = state.round;
  if (budget === null) return Infinity;
  const kept = hasBoss(state)
    ? Math.ceil(budget * BOSS_PART)
    : budget - Math.round((budget * number) / count);
  return Math.max(budget - kept - state.dropped, 0);
}

/** True if the enemy is alive and drops a share of the pollen of its wave when it dies. */
function sharesPollen(enemy: Enemy): boolean {
  return enemy.hitPoints > 0 && !simOf(enemy.kind).lootless;
}

/**
 * The number of the living enemies that drop a share of the pollen. By their ids: while a weapon goes through the list
 * of the enemies, one can be in it twice.
 */
export function lootersLeft(state: GameState): number {
  return new Set(state.enemies.filter(sharesPollen).map((enemy) => enemy.id)).size;
}
