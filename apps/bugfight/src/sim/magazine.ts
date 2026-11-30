import type { MagazineSpec } from "../content/weapons.ts";
import { TICKS_PER_SECOND } from "./field.ts";
import type { Magazine } from "./state.ts";

/** What a magazine did in a tick: a use, a use that took the last round (the weapon is locked now), or nothing. */
export type MagazineResult = "used" | "emptied" | null;

/**
 * A magazine for one tick: the drum of the "Kernspucker" or the clock of the "Pusteblume". While the player holds the
 * button, a use takes rounds, at most `usesPerSecond` times per second. Without uses, the magazine fills again, round
 * by round. An empty magazine locks the weapon until it is full again.
 *
 * `fire` makes the shot or the puff. It gets the rounds that are left and returns the rounds that the use takes. It
 * runs only when the weapon fires in this tick.
 */
export function cycleMagazine(
  magazine: Magazine,
  spec: MagazineSpec,
  wanted: boolean,
  fire: (rounds: number) => number,
): MagazineResult {
  if (magazine.waitTicks > 0) magazine.waitTicks -= 1;
  if (magazine.locked && magazine.rounds >= spec.rounds) magazine.locked = false;

  if (wanted && !magazine.locked && magazine.rounds > 0) {
    magazine.idleTicks = 0;
    // The player holds the button, but the last use was a moment ago.
    if (magazine.waitTicks > 0) return null;
    magazine.rounds -= fire(magazine.rounds);
    magazine.waitTicks = Math.round(TICKS_PER_SECOND / spec.usesPerSecond);
    if (magazine.rounds > 0) return "used";
    magazine.locked = true;
    return "emptied";
  }

  magazine.idleTicks += 1;
  if (magazine.rounds >= spec.rounds) return null;
  // An empty magazine fills at once. A magazine with rounds waits a moment first.
  const delay = magazine.locked ? 0 : Math.round(spec.refillDelaySeconds * TICKS_PER_SECOND);
  const perRound = Math.round((spec.refillSeconds / spec.rounds) * TICKS_PER_SECOND);
  const waited = magazine.idleTicks - delay;
  if (waited > 0 && waited % perRound === 0) magazine.rounds += 1;
  return null;
}
