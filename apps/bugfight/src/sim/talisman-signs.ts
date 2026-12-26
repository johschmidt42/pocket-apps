import type { Talisman } from "../content/talismans.ts";
import { isMagazineWeapon } from "../content/weapons.ts";
import type { SimEvent } from "./events.ts";
import { isBoss } from "./boss.ts";
import { isAmberPulling } from "./loot.ts";
import { speedIn } from "./pearl-ring.ts";
import { hornFactor } from "./seeds.ts";
import type { GameState } from "./state.ts";

// The signs of the talismans in the cockpit (the user, 2026-12-17: "Talismans need to show me somehow what they do"). A
// talisman lights up when it worked one time, and it glows while it works all the time.

/** The events of the talismans that have their own events. */
const OWN_EVENTS: Partial<Record<SimEvent["type"], Talisman>> = {
  "acorn-broken": "acorn",
  "scarab-saved": "scarab",
  "maple-strike": "maple",
  "nettle-burst": "nettle",
  "airbell-burst": "airbell",
  "rubber-bounce": "rubber",
};

/** The talisman that worked in an event, or null for an event of no talisman. */
export function talismanOf(event: SimEvent): Talisman | null {
  if (event.type === "talisman-worked") return event.talisman;
  return OWN_EVENTS[event.type] ?? null;
}

/**
 * True while a talisman works all the time: the horn with few spots, the pearl that slows an enemy shot, the wing while
 * the empty magazine fills again, the amber that pulls a piece from far away, the bubble of the diving bell around Seven,
 * the thistle head always, the scarab amulet until it saved Seven, and the tooth of the stag beetle while a boss lives.
 */
export function isTalismanOn(state: GameState, talisman: Talisman): boolean {
  const { player } = state;
  if (!player.talismans.includes(talisman)) return false;
  switch (talisman) {
    case "horn":
      return hornFactor(player) > 1;
    case "pearl":
      return state.drops.some((drop) => speedIn(state, drop) < 1);
    case "wing":
      return isMagazineWeapon(player.weapon) && player.gauges[player.weapon].locked;
    case "amber":
      return isAmberPulling(state);
    case "airbell":
      return player.inAirbell && player.safeTicks > 0;
    case "thistle":
      return true;
    case "scarab":
      return player.scarab;
    case "tooth":
      return state.enemies.some((enemy) => isBoss(enemy) && enemy.hitPoints > 0);
    case "pouch":
    case "acorn":
    case "clover":
    case "jelly":
    case "maple":
    case "nettle":
    case "rubber":
    case "cherries":
      return false;
  }
}
