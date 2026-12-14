import { TALISMAN } from "../content/talismans.ts";
import { ticksOf } from "./enemy-helpers.ts";
import type { SimEvent } from "./events.ts";
import type { Player } from "./state.ts";

/**
 * The lotus leaf (a talisman): water and dirt roll off it as pearls. The first shot that would hit Seven rolls off too, and
 * the leaf needs some seconds until it is dry again. It is a help only against shots: the body of an enemy still hurts.
 */

const REST_TICKS = ticksOf(TALISMAN.lotus.restSeconds);
const SAFE_TICKS = ticksOf(TALISMAN.lotus.safeSeconds);

/** The leaf dries for one tick. */
export function dryLotus({ lotus }: Player): void {
  if (lotus !== null && lotus.restTicks > 0) lotus.restTicks -= 1;
}

/** True while the leaf is ready for a shot. */
export function isLotusReady({ lotus }: Pick<Player, "lotus">): boolean {
  return lotus?.restTicks === 0;
}

/**
 * A shot touches Seven here. True if it rolls off: the leaf is ready, or another shot of the same volley rolled off just
 * now. Only the first one has a pearl.
 */
export function rollsOff(
  { lotus }: Player,
  { x, y }: { x: number; y: number },
  events: SimEvent[],
): boolean {
  if (lotus === null) return false;
  if (lotus.restTicks > 0) return lotus.restTicks > REST_TICKS - SAFE_TICKS;
  lotus.restTicks = REST_TICKS;
  events.push({ type: "lotus-pearl", x, y });
  return true;
}
