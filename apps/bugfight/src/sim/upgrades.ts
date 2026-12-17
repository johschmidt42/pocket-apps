import {
  BARREL_FORK,
  COATING_FORK,
  DRUM_FORK,
  STONE_FORK,
  stepOf,
  TOP_FORK,
} from "../content/forks.ts";
import { FIRST_SPECIALS, type Gear } from "../content/gear.ts";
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

/** The size of the burst of a special weapon and the strength of its effect, with the steps of its power. */
export function blastOf(
  { powers }: Pick<Player, "powers">,
  special: SpecialWeapon,
): { size: number; power: number } {
  const { radius, power } = SPECIAL.blast;
  const steps = powers[special] ?? 0;
  return { size: 1 + radius * steps, power: 1 + power * steps };
}

/**
 * Puts these talismans on Seven at the start of a game: in the campaign (`equip()`) and in the free play. The acorn cap,
 * the maple seed and the cocoon are ready, and the honeycomb and the sting count from 0.
 */
export function wearTalismans(player: Player, worn: readonly Talisman[]): void {
  player.talismans = [...worn];
  player.acorn = worn.includes("acorn");
  player.maple = worn.includes("maple") ? { angle: 0, restTicks: 0 } : null;
  player.honey = 0;
  player.sinceSting = 0;
  player.cocoon = worn.includes("cocoon");
}

/**
 * Gives Seven his gear at the start of a level of the campaign: the upgrades (his fire power starts higher, his
 * magazines hold more rounds and start full), the steps of the ways that he uses, his special weapons with all their
 * charges, and his talismans. The acorn cap and the maple seed are ready in each level.
 */
export function equip(state: GameState, gear: Gear): void {
  const { player } = state;
  const { upgrades, powers, forks, ways, specials, talismans } = gear;
  player.upgrades = upgrades;
  player.powers = powers;
  player.level = Math.min(player.level + upgrades.strength, MAX_LEVEL);
  player.coreStep = stepOf(forks, ways, STONE_FORK);
  player.coatStep = stepOf(forks, ways, COATING_FORK);
  player.barrelStep = stepOf(forks, ways, BARREL_FORK);
  player.drumStep = stepOf(forks, ways, DRUM_FORK);
  player.topStep = stepOf(forks, ways, TOP_FORK);
  wearTalismans(player, talismans.worn);
  const charges = fullCharges(player);
  // Before he chooses one in the workshop of the tutorial, he tries both.
  const [first = DEFAULT_SPECIAL, ...others] =
    specials.owned.length === 0 ? FIRST_SPECIALS : specials.worn;
  player.special = first;
  player.charges = charges;
  player.spareSpecials = others.map((kind) => ({ kind, charges }));
  for (const weapon of MAGAZINE_WEAPONS) {
    player.gauges[weapon] = fullMagazine(magazineOfPlayer(weapon, player));
  }
}
