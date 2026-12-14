import { DEATHWATCH } from "../content/deathwatch.ts";
import { ticksOf } from "../sim/enemy-helpers.ts";
import type { Deathwatch } from "../sim/state.ts";

/**
 * How near the next jump of the hands is, from 0 to 1: the beetle and the hands tremble before it. While it strikes the
 * hour: 1 for each strike that is left, 0 when it is out of breath.
 */
export function clockTremble({ clock, state, stateTicks, fired }: Deathwatch): number {
  if (clock === null) return 0;
  if (state === "striking") {
    const { strikeSeconds } = DEATHWATCH.clock;
    const last = clock.strikes === 0 && stateTicks > fired + ticksOf(strikeSeconds / 2);
    return last ? 0 : 1;
  }
  return state === "ticking" ? Math.min(clock.ticks / ticksOf(clock.move.wait), 1) : 0;
}
