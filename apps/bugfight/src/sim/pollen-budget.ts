import type { LessonStep } from "../content/campaign.ts";
import { isBoss } from "./boss.ts";
import { isLootless } from "./enemy-kinds.ts";
import { feedingKept } from "./feeding-pollen.ts";
import type { Enemy, GameState } from "./state.ts";

// The fixed sum of pollen of a level of the campaign (`round.budget`; the user's wish, 2026-12-12: "ich würde gerne fix
// festlegen, wie viele Pollen es pro Level gibt"). The sums are in `content/campaign.ts` (`pollen` of each level). The
// free play has no sum (null): there, each dead enemy drops pollen by chance.

/**
 * True in a boss fight, until the boss bursts and its shower falls: the boss keeps all pollen of the level. Its helpers
 * and its seeds drop none: else the player lets the boss live and shoots its helpers again and again for their pollen
 * (the user's wish, 2026-12-12).
 */
export function bossKeepsPollen(state: GameState): boolean {
  return (
    state.showers.length > 0 || state.enemies.some((enemy) => isBoss(enemy) && enemy.hitPoints > 0)
  );
}

/**
 * The waves whose pollen is open now. A lesson is the first wave of its level, and its steps with enemies share the
 * pollen of this wave: else the first group takes all of it, and the aphids of the later steps drop nothing.
 */
function openWaves({ round, lesson }: GameState): number {
  if (lesson === null) return round.number;
  const groups = (steps: LessonStep[]) => steps.filter((step) => "wave" in step).length;
  const all = groups(lesson.steps);
  if (all === 0) return round.number;
  return round.number - 1 + groups(lesson.steps.slice(0, lesson.step + 1)) / all;
}

/**
 * The grains that may still fall now. Without a fixed sum: no limit. Each wave gets the same part of the sum: the grains
 * of the later waves are not open yet. A wave that could not drop all its grains leaves them to the next one. A boss
 * keeps them all (`bossKeepsPollen()`).
 */
export function openGrains(state: GameState): number {
  const { budget, count } = state.round;
  if (budget === null) return Infinity;
  if (bossKeepsPollen(state)) return 0;
  const open = Math.round((budget * openWaves(state)) / count);
  // "Feeding Time" opens its pollen with its swarms, and keeps the shower of its goal until the goal.
  return Math.max(open - state.dropped - feedingKept(state), 0);
}

/** True if the enemy is alive and drops a share of the pollen of its wave when it dies. */
function sharesPollen(enemy: Enemy): boolean {
  return enemy.hitPoints > 0 && !isLootless(enemy);
}

/**
 * The number of the living enemies that drop a share of the pollen. By their ids: while a weapon goes through the list
 * of the enemies, one can be in it twice.
 */
export function lootersLeft(state: GameState): number {
  return new Set(state.enemies.filter(sharesPollen).map((enemy) => enemy.id)).size;
}
