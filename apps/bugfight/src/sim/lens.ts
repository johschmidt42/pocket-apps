import { BURNING_GLASS } from "../content/weapons.ts";
import type { SimEvent } from "./events.ts";
import { TICK_SECONDS } from "./field.ts";
import type { GameState } from "./state.ts";

/**
 * The heat of the "Brennglas" for one tick. Burning heats the lens. Without burning, it cools. A full lens locks
 * the weapon until it is cool again, as the tank and the drum do. `beamHits()` makes the beam and its damage.
 */
export function heatLens(state: GameState, wanted: boolean, events: SimEvent[]): void {
  const { player } = state;
  if (player.lensLocked && player.heat <= 0) player.lensLocked = false;
  player.burning = wanted && !player.lensLocked;
  if (!player.burning) {
    player.heat = Math.max(player.heat - TICK_SECONDS / BURNING_GLASS.coolSeconds, 0);
    return;
  }
  player.heat = Math.min(player.heat + TICK_SECONDS / BURNING_GLASS.heatSeconds, 1);
  if (player.heat === 1) {
    player.lensLocked = true;
    player.burning = false;
    events.push({ type: "lens-hot" });
  }
}
