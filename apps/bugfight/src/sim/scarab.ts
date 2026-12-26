import { TALISMAN } from "../content/talismans.ts";
import { blastThings } from "./blast-circle.ts";
import { ticksOf } from "./enemy-helpers.ts";
import type { SimEvent } from "./events.ts";
import type { GameState } from "./state.ts";

/**
 * The scarab amulet (a talisman): Seven lost his last spot. The amulet saves him, if it did not do so in this level yet: he
 * gets some spots back, the shield of dew is around him for a short time, and the enemy shots near him are gone. Returns true
 * if he lives on.
 */
export function savedByScarab(state: GameState, events: SimEvent[]): boolean {
  const { player } = state;
  if (!player.scarab) return false;
  const { spots, safeSeconds, clear } = TALISMAN.scarab;
  const { x, y } = player;
  player.scarab = false;
  player.spots = spots;
  player.shieldTicks = Math.max(player.shieldTicks, ticksOf(safeSeconds));
  events.push({ type: "scarab-saved", x, y });
  blastThings(state, { x, y, radius: clear }, events);
  return true;
}
