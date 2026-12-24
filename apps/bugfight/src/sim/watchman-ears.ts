import { WATCHMAN as BOSS } from "../content/watchman.ts";
import { clamp } from "./curves.ts";
import type { SimEvent } from "./events.ts";
import { TICK_SECONDS } from "./field.ts";
import type { GameState, Watchman, WatchmanNoise } from "./state.ts";
import { loudestCrystal } from "./watch-crystals.ts";

/**
 * The ears of the Blind Watchman (`watchman.ts`). Each shot of Seven makes him louder. A crystal that rings is always
 * louder than Seven.
 */

/** The noise of Seven in one tick: his shots add to it, and it goes down all the time. */
export function followNoise(state: GameState, boss: Watchman, events: readonly SimEvent[]): void {
  const { shot, special, quiet } = BOSS.ears;
  const { lens, spray } = state.player.gauges;
  // The beam and the gas hiss all the time: as loud as six shots in a second.
  let more = lens.active || spray.active ? shot * 6 * TICK_SECONDS : 0;
  for (const event of events) {
    if (event.type === "seed-shot" || event.type === "fluff-blown") more += shot;
    if (event.type === "special-fired") more += special;
  }
  boss.noise = clamp(boss.noise + more - quiet * TICK_SECONDS, 0, 1);
}

/** What he hears now: the crystal that began to ring last, else Seven while he is loud, else nothing. */
export function hearNoise(state: GameState, boss: Watchman): WatchmanNoise | null {
  const crystal = loudestCrystal(state);
  if (crystal !== undefined) return { x: crystal.x, y: crystal.y, crystal: crystal.id };
  if (boss.noise < BOSS.ears.hears) return null;
  return { x: state.player.x, y: state.player.y, crystal: null };
}
