import { companionOf } from "../content/gifts.ts";
import {
  BARREL_FORK,
  COATING_FORK,
  DRUM_FORK,
  STONE_FORK,
  stepOf,
  TOP_FORK,
  TRIGGER_FORK,
} from "../content/forks.ts";
import { FIRST_SPECIAL, type Gear } from "../content/gear.ts";
import { TALISMAN, type Talisman } from "../content/talismans.ts";
import { MAX_LEVEL } from "../content/tuning.ts";
import { magazineOf } from "../content/upgrades.ts";
import {
  DEFAULT_SPECIAL,
  MAGAZINE_SPECS,
  MAGAZINE_WEAPONS,
  SPECIAL,
  withDrum,
  type MagazineSpec,
  type MagazineWeapon,
  type SpecialWeapon,
} from "../content/weapons.ts";
import { createCompanion } from "./companion.ts";
import { fullMagazine, type GameState, type Player } from "./state.ts";

/**
 * The magazine of a primary weapon of Seven: with the upgrades of the workshop, and for the "Kernspucker" with its
 * drum (a big drum, or a fast one). With the wing of a dragonfly (a talisman), it fills again faster.
 */
export function magazineOfPlayer(
  weapon: MagazineWeapon,
  player: Pick<Player, "upgrades" | "drum" | "talismans">,
): MagazineSpec {
  const bought = magazineOf(MAGAZINE_SPECS[weapon], player.upgrades);
  const spec = weapon === "seeds" ? withDrum(bought, player.drum) : bought;
  if (!player.talismans.includes("wing")) return spec;
  const { refill } = TALISMAN.wing;
  return {
    ...spec,
    refillSeconds: spec.refillSeconds * refill,
    refillDelaySeconds: spec.refillDelaySeconds * refill,
  };
}

/** The most charges of each special weapon: more with the upgrade "charges". */
export function fullCharges({ upgrades }: Pick<Player, "upgrades">): number {
  return SPECIAL.charges + upgrades.charges;
}

/** True with the last step of the power of this special weapon: it has its feature (`SPECIAL.featureStep`). */
export function hasFeature({ powers }: Pick<Player, "powers">, special: SpecialWeapon): boolean {
  return (powers[special] ?? 0) >= SPECIAL.featureStep;
}

/**
 * The size of the burst of a special weapon and the strength of its effect, with the steps of its power. The last step
 * adds nothing here: it gives the feature.
 */
export function blastOf(
  { powers }: Pick<Player, "powers">,
  special: SpecialWeapon,
): { size: number; power: number } {
  const { radius, power } = SPECIAL.blast;
  const steps = Math.min(powers[special] ?? 0, SPECIAL.featureStep - 1);
  return { size: 1 + radius * steps, power: 1 + power * steps };
}

/**
 * Puts these talismans on Seven at the start of a game: in the campaign (`equip()`) and in the free play. The acorn cap,
 * the maple seed and the scarab amulet are ready.
 */
export function wearTalismans(player: Player, worn: readonly Talisman[]): void {
  player.talismans = [...worn];
  player.acorn = worn.includes("acorn");
  player.scarab = worn.includes("scarab");
  player.maple = worn.includes("maple") ? { angle: 0, restTicks: 0 } : null;
}

/**
 * Gives Seven his gear at the start of a level of the campaign: the upgrades (his fire power starts higher, his
 * magazines hold more rounds and start full), the steps of the ways that he uses, his special weapons with all their
 * charges (or none, if the player took all of them off), his talismans, and his companion if he has one. The acorn cap, the maple seed and the scarab amulet are ready in each level.
 */
export function equip(state: GameState, gear: Gear): void {
  const { player } = state;
  const { upgrades, powers, forks, ways, specials, talismans, gifts } = gear;
  player.upgrades = upgrades;
  player.powers = powers;
  player.level = Math.min(player.level + upgrades.strength, MAX_LEVEL);
  player.coreStep = stepOf(forks, ways, STONE_FORK);
  player.coatStep = stepOf(forks, ways, COATING_FORK);
  player.barrelStep = stepOf(forks, ways, BARREL_FORK);
  player.drumStep = stepOf(forks, ways, DRUM_FORK);
  player.topStep = stepOf(forks, ways, TOP_FORK);
  player.triggerStep = stepOf(forks, ways, TRIGGER_FORK);
  wearTalismans(player, talismans.worn);
  const friend = companionOf(gifts);
  player.companion = friend === null ? null : createCompanion(player, friend);
  player.charges = fullCharges(player);
  // An old save with no special weapon of his own: he carries the first one.
  const [first = DEFAULT_SPECIAL, ...others] =
    specials.owned.length === 0 ? [FIRST_SPECIAL] : specials.worn;
  player.special = first;
  player.spareSpecials = others;
  // The player took all special weapons off: Seven fights without one.
  if (specials.owned.length > 0 && specials.worn.length === 0) player.onlyPrimary = true;
  for (const weapon of MAGAZINE_WEAPONS) {
    player.gauges[weapon] = fullMagazine(magazineOfPlayer(weapon, player));
  }
}
