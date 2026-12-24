import { FIELD, FRONT_FIELD, TICKS_PER_SECOND } from "./field.ts";
import type { Enemy, GameState } from "./state.ts";

/** The helpers that all kinds of enemies use. Each kind has its own file: `ants.ts`, `mosquitoes.ts` and so on. */

export type Point = { x: number; y: number };

/** An enemy seen from above: its place and the direction of its front (a unit vector). */
export type Heading = Point & { aimX: number; aimY: number };

/** A circle in the field: its middle and its radius. */
export type Circle = Point & { radius: number };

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
 * Turns the front of an enemy (its sting, its horn, the tip of the back part of a bombardier, or the head of a stink
 * bug or a weaver) to a point.
 */
export function aimAt(enemy: Heading, point: Point): void {
  const dx = point.x - enemy.x;
  const dy = point.y - enemy.y;
  const length = Math.hypot(dx, dy);
  if (length < 1) return;
  enemy.aimX = dx / length;
  enemy.aimY = dy / length;
}

/**
 * The middle of a place in a row of enemies (the beetles, the bombardiers). The row has `count` places and uses
 * the part `width` of the width of the field.
 */
export function rowX(count: number, width: number, slot: number, field = FRONT_FIELD): number {
  return ((slot + 0.5) / count - 0.5) * field.width * width;
}

/** The next attack of a kind comes after `ticks`. */
export type Countdown = { ticks: number };

/** The next attack of a row: after `ticks`, the enemy at `slot` attacks (or the next one that can). */
export type RowAttack = Countdown & { slot: number };

/**
 * The enemies of a row attack one after the other, in the order of the row. Counts down the time to the next
 * attack. When it is time, returns the next enemy that is ready: `readyAt(slot)` finds it. An enemy that is not
 * ready lets the next one go. After an attack, the next one comes after `everySeconds`. If no enemy is ready,
 * the row tries again soon. Returns `undefined` when no attack starts in this tick.
 */
export function nextInRow<T extends Enemy>(
  attack: RowAttack,
  count: number,
  everySeconds: number,
  readyAt: (slot: number) => T | undefined,
): T | undefined {
  attack.ticks -= 1;
  if (attack.ticks > 0) return undefined;
  for (let tried = 0; tried < count; tried++) {
    const slot = (attack.slot + tried) % count;
    const ready = readyAt(slot);
    if (ready === undefined) continue;
    attack.slot = (slot + 1) % count;
    attack.ticks = ticksOf(everySeconds);
    return ready;
  }
  attack.ticks = ticksOf(RETRY_SECONDS);
  return undefined;
}

/** New enemies join a fight that runs: each one gets its id. */
export function joinFight(state: GameState, members: Enemy[]): void {
  for (const member of members) {
    member.id = state.nextId;
    state.nextId += 1;
    state.enemies.push(member);
  }
}

/** Puts an enemy into a new state. Its time in the state starts at 0. */
export function setState<T extends Enemy>(enemy: T, state: T["state"]): void {
  enemy.state = state;
  enemy.stateTicks = 0;
}

/**
 * The way of an enemy from the top edge down to its place, after an attack that took it out of the field (the dive of
 * a carpenter ant, the drop of a rose chafer): fast at first, slow at the end. Returns true at the end of the way.
 */
export function backFromTop(
  enemy: Point & { stateTicks: number },
  place: Point,
  seconds: number,
): boolean {
  const ticks = ticksOf(seconds);
  const rest = 1 - Math.min(enemy.stateTicks / ticks, 1);
  enemy.x = place.x;
  enemy.y = ABOVE_FIELD + (place.y - ABOVE_FIELD) * (1 - rest * rest);
  return enemy.stateTicks >= ticks;
}

/**
 * An enemy that left the field in its attack (the dive of a mosquito or a carpenter ant, the drop of a chafer) jumps
 * over the top edge, over its place. From there, it comes back down. It does not slide across the picture.
 */
export function restartOverPlace(
  enemy: Point & { prevX: number; prevY: number },
  place: Point,
): void {
  enemy.x = place.x;
  enemy.y = ABOVE_FIELD;
  enemy.prevX = enemy.x;
  enemy.prevY = enemy.y;
}

/** The time since the start of the round, in seconds: the clock of a level. */
export function roundSeconds(state: GameState): number {
  return (state.tick - state.round.startTick) / TICKS_PER_SECOND;
}

/** The next free ID of a thing in the field. */
export function newId(state: GameState): number {
  const id = state.nextId;
  state.nextId += 1;
  return id;
}
