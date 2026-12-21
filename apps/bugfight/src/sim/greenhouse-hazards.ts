import type { SimEvent } from "./events.ts";
import { heatHurts, heatPlay, roofDropHits } from "./heat.ts";
import { poisonHurts, poisonPlay } from "./poison.ts";
import type { GameState } from "./state.ts";

// Two hazard levels of the greenhouse with no kind of enemy of their own: the poison of the gardener and the midday heat.
// Their guests are known enemies (`guests.ts`). `step()` calls them after all hits, before it checks the end of the wave.

/** The poison and the heat for one tick: the stones on the drops, then the things of the levels and their guests. */
export function greenhousePlay(state: GameState, events: SimEvent[]): void {
  roofDropHits(state, events);
  poisonPlay(state, events);
  heatPlay(state, events);
}

/** True if a cloud of poison or a burning spot hurt Seven in this tick. */
export function greenhouseHurts(state: GameState): boolean {
  return poisonHurts(state) || heatHurts(state);
}
