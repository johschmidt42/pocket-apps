import { PINWHEEL } from "../content/pinwheel.ts";
import type { Point } from "./enemy-helpers.ts";
import { isReachable } from "./enemy-kinds.ts";
import type { GameState } from "./state.ts";

// What the bot does with the pinwheel of chapter 7: it stays in the free strip under the sails, and it shoots at the outer
// half of the sails on the side that makes the wheel faster.

/** The bot shoots at the sails this far to a side of the hub. */
const LEVER = 250;
/** The highest place of the bot: under the reach of the sails. */
const HIGHEST = PINWHEEL.hub.y - PINWHEEL.reach - 26;
/** From this speed on, the bot helps with its own stones at the edge of the wheel. */
const FAST_ENOUGH = 3.8;

/** Where the bot drives the wheel now, or null in other levels and when it hunts an enemy that the sails do not reach. */
export function pinwheelDrive(state: GameState): Point | null {
  const wheel = state.pinwheel;
  if (wheel?.endTicks !== null) return null;
  const { hub, reach } = PINWHEEL;
  const inReach = state.enemies.filter((enemy) => {
    const far = Math.hypot(enemy.x - hub.x, enemy.y - hub.y);
    return isReachable(enemy) && far < reach + 20;
  });
  if (state.enemies.length > 0 && inReach.length === 0) return null;
  if (Math.abs(wheel.speed) > FAST_ENOUGH) return null;
  // The coming wind turns the wheel its way: the bot goes with it.
  const side = wheel.gale?.side ?? (wheel.speed < 0 ? -1 : 1);
  return { x: hub.x + side * LEVER, y: HIGHEST };
}

/** A place under the sails, near the place that the bot wants. */
export function underSails(state: GameState, want: Point): Point {
  if (state.pinwheel?.endTicks !== null) return want;
  return { x: want.x, y: Math.min(want.y, HIGHEST) };
}
