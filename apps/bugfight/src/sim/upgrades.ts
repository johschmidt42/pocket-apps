import { MAX_LEVEL } from "../content/tuning.ts";
import { magazineOf, type Upgrades } from "../content/upgrades.ts";
import {
  MAGAZINE_SPECS,
  MAGAZINE_WEAPONS,
  withDrum,
  type MagazineSpec,
  type MagazineWeapon,
} from "../content/weapons.ts";
import { fullMagazine, type GameState, type Player } from "./state.ts";

/**
 * The magazine of a primary weapon of Seven: with the upgrades of the workshop, and for the "Kernspucker" with its
 * drum (a big drum, or a fast one).
 */
export function magazineOfPlayer(
  weapon: MagazineWeapon,
  player: Pick<Player, "upgrades" | "drum">,
): MagazineSpec {
  const spec = magazineOf(MAGAZINE_SPECS[weapon], player.upgrades);
  return weapon === "seeds" ? withDrum(spec, player.drum) : spec;
}

/**
 * Gives Seven the upgrades of the workshop at the start of a game of the campaign: his fire power starts higher
 * ("strength"), and the magazines of the primary weapons hold more rounds ("magazine"). They start full.
 */
export function applyUpgrades(state: GameState, upgrades: Upgrades): void {
  const { player } = state;
  player.upgrades = upgrades;
  player.level = Math.min(player.level + upgrades.strength, MAX_LEVEL);
  for (const weapon of MAGAZINE_WEAPONS) {
    player.gauges[weapon] = fullMagazine(magazineOfPlayer(weapon, player));
  }
}
