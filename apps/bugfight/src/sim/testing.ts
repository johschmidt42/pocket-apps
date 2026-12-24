import { ticksOf } from "./enemy-helpers.ts";
import type { SimEvent } from "./events.ts";
import { TICKS_PER_SECOND } from "./field.ts";
import { NO_INPUT } from "./input.ts";
import type { GameState } from "./state.ts";
import { step } from "./step.ts";

/**
 * For the unit tests of the sim: runs the sim with no input until `done` is true. Returns the events of the ticks that
 * ran. Fails after `mostSeconds` of game time.
 */
export function runUntil(state: GameState, done: () => boolean, mostSeconds = 30): SimEvent[] {
  const events: SimEvent[] = [];
  for (let tick = 0; tick < mostSeconds * TICKS_PER_SECOND; tick++) {
    if (done()) return events;
    events.push(...step(state, NO_INPUT));
  }
  throw new Error(`Not done after ${String(mostSeconds)} seconds.`);
}

/** Runs the sim with no input for this time. Returns the events of the ticks that ran. */
export function runFor(state: GameState, seconds: number): SimEvent[] {
  const events: SimEvent[] = [];
  for (let tick = 0; tick < ticksOf(seconds); tick++) events.push(...step(state, NO_INPUT));
  return events;
}
