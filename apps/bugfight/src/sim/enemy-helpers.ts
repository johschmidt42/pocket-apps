import { FIELD, TICKS_PER_SECOND } from "./field.ts";
import type { Beetle, Bombardier, Enemy, Mosquito } from "./state.ts";

/** The helpers that all kinds of enemies use. Each kind has its own file: `ants.ts`, `mosquitoes.ts` and so on. */

export type Point = { x: number; y: number };

/** An enemy that comes from the top edge starts at this height: over the top edge of the field. */
export const ABOVE_FIELD = FIELD.height / 2 + 80;

/** An enemy that is this far out of the field after an attack turns back. */
export const OUT_OF_FIELD = 80;

/** When no enemy is ready for an attack, the next try comes after this time. */
export const RETRY_SECONDS = 0.25;

export function ticksOf(seconds: number): number {
  return Math.round(seconds * TICKS_PER_SECOND);
}

/**
 * True if the enemy blinks or attacks in a straight line: a mosquito that stings, or a beetle that rams. Its
 * direction is fixed then.
 */
export function attacksInLine(enemy: Enemy): enemy is Mosquito | Beetle {
  if (enemy.kind === "mosquito") return enemy.state === "warning" || enemy.state === "diving";
  if (enemy.kind === "beetle") return enemy.state === "warning" || enemy.state === "ramming";
  return false;
}

/** Turns the front of an enemy (its sting, its horn, or the tip of the back part of a bombardier) to a point. */
export function aimAt(enemy: Mosquito | Beetle | Bombardier, point: Point): void {
  const dx = point.x - enemy.x;
  const dy = point.y - enemy.y;
  const length = Math.hypot(dx, dy);
  if (length < 1) return;
  enemy.aimX = dx / length;
  enemy.aimY = dy / length;
}

/** Puts an enemy into a new state. Its time in the state starts at 0. */
export function setState<T extends Enemy>(enemy: T, state: T["state"]): void {
  enemy.state = state;
  enemy.stateTicks = 0;
}
