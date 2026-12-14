import { isOneOf } from "@pocket-apps/core/one-of";
import type { CampaignProgress } from "../schema.ts";
import { FORK_WAYS, forkOf, withWay } from "./forks.ts";
import type { WorkbenchItem } from "./workshop.ts";
import { takeOff, wear, type Slots } from "./slots.ts";
import { TALISMANS, type Talisman } from "./talismans.ts";
import { SPECIAL_WEAPONS, type SpecialWeapon } from "./weapons.ts";

/**
 * The gear of Seven: what he owns and what he uses in the next level. The player changes it on the map and in each workshop, for free (the
 * user's wish, 2026-12-13: with both ways of a fork, he can change between them there whenever he wants).
 */

/** The part of the progress that Seven takes into a level (`equip()` in `sim/upgrades.ts`). */
export type Gear = Pick<
  CampaignProgress,
  "upgrades" | "powers" | "forks" | "ways" | "specials" | "talismans"
>;

/** A thing that Seven can use or put aside. */
const GEAR_ITEMS = [...FORK_WAYS, ...SPECIAL_WEAPONS, ...TALISMANS] as const;
export type GearItem = (typeof GEAR_ITEMS)[number];

/** True if a thing of the workbench is a thing that Seven can use or put aside. */
export function isGearItem(item: WorkbenchItem): item is GearItem {
  return isOneOf(GEAR_ITEMS, item);
}

/**
 * The first special weapons (the user's wish, 2026-12-14): Seven tries both in the tutorial, and takes one of them in its
 * workshop for free. If the player skips the tutorial, the dice decide. The workshops of chapter 1 sell the other one.
 */
export const FIRST_SPECIALS = ["rocket", "silk"] as const satisfies readonly SpecialWeapon[];

/** The special weapons at the start of the campaign: none is his own yet. */
export const NO_SPECIALS: Slots<SpecialWeapon> = { owned: [], worn: [], places: 1 };

/** All things that Seven owns and can use, in a fixed order, and if he uses each one now. */
export function gearOf(progress: CampaignProgress): { item: GearItem; worn: boolean }[] {
  const { forks, ways, specials, talismans } = progress;
  return [
    ...FORK_WAYS.filter((way) => (ways[way] ?? 0) > 0).map((way) => ({
      item: way,
      worn: forks[forkOf(way).part] === way,
    })),
    ...SPECIAL_WEAPONS.filter((special) => specials.owned.includes(special)).map((special) => ({
      item: special,
      worn: specials.worn.includes(special),
    })),
    ...TALISMANS.filter((talisman) => talismans.owned.includes(talisman)).map((talisman) => ({
      item: talisman,
      worn: talismans.worn.includes(talisman),
    })),
  ];
}

/** True for a thing that Seven can do without: he always has a special weapon and a way at each fork, but no talisman is a must. */
export function canTakeOff(item: GearItem): item is Talisman {
  return isOneOf(TALISMANS, item);
}

/**
 * The progress after a click on a thing of the gear: Seven uses it from now on. A talisman that he wears comes off, and its
 * place stays empty (the user, 2026-12-14: "Man kann talismane nicht abwählen?"). The same progress if he does not own the
 * thing, or if he uses it already and cannot do without it.
 */
export function progressAfterPick(progress: CampaignProgress, item: GearItem): CampaignProgress {
  const found = gearOf(progress).find((one) => one.item === item);
  if (found === undefined) return progress;
  if (canTakeOff(item)) {
    const { talismans } = progress;
    return { ...progress, talismans: (found.worn ? takeOff : wear)(talismans, item) };
  }
  if (found.worn) return progress;
  if (isOneOf(SPECIAL_WEAPONS, item)) {
    return { ...progress, specials: wear(progress.specials, item) };
  }
  return { ...progress, forks: withWay(progress.forks, item) };
}
