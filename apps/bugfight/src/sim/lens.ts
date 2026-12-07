import { isRushing } from "./drops.ts";
import { BURNING_GLASS } from "../content/weapons.ts";
import type { SimEvent } from "./events.ts";
import { TICK_SECONDS } from "./field.ts";
import type { GameState } from "./state.ts";

/**
 * The heat of the "Brennglas" for one tick. Burning heats the lens. Without burning, it cools. A full lens locks
 * the weapon until it is cool again, as the tank and the drum do. `beamHits()` makes the beam and its damage.
 */
export function heatLens(state: GameState, wanted: boolean, events: SimEvent[]): void {
  const lens = state.player.gauges.lens;
  if (lens.locked && lens.heat <= 0) lens.locked = false;
  lens.active = wanted && !lens.locked;
  if (!lens.active) {
    lens.heat = Math.max(lens.heat - TICK_SECONDS / BURNING_GLASS.coolSeconds, 0);
    return;
  }
  // In the rush of sugar, the glass does not get hot.
  if (isRushing(state.player)) return;
  lens.heat = Math.min(lens.heat + TICK_SECONDS / BURNING_GLASS.heatSeconds, 1);
  if (lens.heat === 1) {
    lens.locked = true;
    lens.active = false;
    events.push({ type: "lens-hot" });
  }
}
