import { TALISMAN } from "../content/talismans.ts";
import { PLAYER } from "../content/tuning.ts";
import { clearShots } from "./blast-circle.ts";
import { ticksOf } from "./enemy-helpers.ts";
import type { SimEvent } from "./events.ts";
import type { GameState, Player } from "./state.ts";

/**
 * The diving bell (a talisman): the water spider lives under water in a bubble of air that it spins itself. After a hit, such
 * a bubble wraps Seven. He is safe for a longer time, and at its end the bubble bursts and blows the shots near him away.
 */

/** A hit on Seven: for some time, nothing hurts him. With the diving bell, the bubble wraps him, and the time is longer. */
export function makeSafe(player: Player): void {
  player.inAirbell = player.talismans.includes("airbell");
  player.safeTicks = ticksOf(PLAYER.safeSeconds * (player.inAirbell ? TALISMAN.airbell.safe : 1));
}

/** The safe time after a hit for one tick. At its end, the bubble bursts. */
export function passSafeTick(state: GameState, events: SimEvent[]): void {
  const { player } = state;
  player.safeTicks -= 1;
  if (player.safeTicks > 0 || !player.inAirbell) return;
  player.inAirbell = false;
  const { x, y } = player;
  clearShots(state, { x, y, radius: TALISMAN.airbell.clear });
  events.push({ type: "airbell-burst", x, y });
}
