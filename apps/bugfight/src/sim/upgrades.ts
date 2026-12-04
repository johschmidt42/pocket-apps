import { MAX_LEVEL } from "../content/tuning.ts";
import { magazineOf, type Upgrades } from "../content/upgrades.ts";
import { DANDELION, SEED_SHOOTER } from "../content/weapons.ts";
import { fullMagazine, type GameState } from "./state.ts";

/**
 * Gives Seven the upgrades of the workshop at the start of a game of the campaign: his fire power starts higher
 * ("strength"), and the magazines of the primary weapons hold more rounds ("magazine"). They start full.
 */
export function applyUpgrades(state: GameState, upgrades: Upgrades): void {
  const { player } = state;
  player.upgrades = upgrades;
  player.level = Math.min(player.level + upgrades.strength, MAX_LEVEL);
  player.gauges.seeds = fullMagazine(magazineOf(SEED_SHOOTER.magazine, upgrades));
  player.gauges.dandelion = fullMagazine(magazineOf(DANDELION.magazine, upgrades));
}
