import { isOneOf } from "@pocket-apps/core/one-of";
import type { CampaignProgress } from "../schema.ts";
import type { CampaignLevel } from "./campaign.ts";
import { FORK_WAYS, forkOf, withWay } from "./forks.ts";
import type { WorkbenchItem } from "./workshop.ts";
import { takeOff, wear, type Slots } from "./slots.ts";
import { TALISMANS, type Talisman } from "./talismans.ts";
import { SPECIAL_WEAPONS, type SpecialWeapon } from "./weapons.ts";

/**
 * The gear of Seven: what he owns and what he uses in the next level. The player changes it on the gear screen (from the map or a workshop), for free (the
 * user's wish, 2026-12-13: with both ways of a fork, he can change between them there whenever he wants).
 */

/** The part of the progress that Seven takes into a level (`equip()` in `sim/upgrades.ts`). */
export type Gear = Pick<
  CampaignProgress,
  "upgrades" | "powers" | "forks" | "ways" | "specials" | "talismans" | "gifts"
>;

/** A thing that Seven can use or put aside. */
const GEAR_ITEMS = [...FORK_WAYS, ...SPECIAL_WEAPONS, ...TALISMANS] as const;
export type GearItem = (typeof GEAR_ITEMS)[number];

/** True if a thing of the workbench is a thing that Seven can use or put aside. */
export function isGearItem(item: WorkbenchItem): item is GearItem {
  return isOneOf(GEAR_ITEMS, item);
}

/**
 * The first special weapon: the silk bomb (the user, 2026-12-21: the tutorial starts with the silk bomb only, with no
 * choice). Seven has it from the start of the campaign. The workshops of chapter 1 sell the chestnut rocket. (From
 * 2026-12-14 to 90.0, he tried the rocket and the silk bomb in the tutorial, and took one of them in its workshop.)
 */
export const FIRST_SPECIAL = "silk" satisfies SpecialWeapon;

/** No special weapon: none is his own. */
export const NO_SPECIALS: Slots<SpecialWeapon> = { owned: [], worn: [], places: 1 };

/** The special weapons at the start of the campaign: the silk bomb, which he carries. */
export const START_SPECIALS: Slots<SpecialWeapon> = {
  owned: [FIRST_SPECIAL],
  worn: [FIRST_SPECIAL],
  places: 1,
};

/**
 * The progress with the gear that Seven has in this level. A lesson teaches the silk bomb: he carries only it there, also
 * when he plays the lesson again with other special weapons. The gifts stay at home then: the firefly would shoot the targets.
 */
export function gearInLevel(
  level: Pick<CampaignLevel, "kind"> | null,
  progress: CampaignProgress,
): CampaignProgress {
  return level?.kind === "lesson" ? { ...progress, specials: START_SPECIALS, gifts: [] } : progress;
}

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

/**
 * True for a thing that Seven can do without. He always has a way at each fork, but no talisman and no special weapon is a must
 * (the user, 2026-12-23: "It's fine for the user to be able to deselect all of them to not use any special weapons").
 */
export function canTakeOff(item: GearItem): item is Talisman | SpecialWeapon {
  return isOneOf(TALISMANS, item) || isOneOf(SPECIAL_WEAPONS, item);
}

/**
 * The progress after a click on a thing of the gear: Seven uses it from now on. A talisman or a special weapon that he uses
 * comes off, and its place stays empty (the user, 2026-12-14: "Man kann talismane nicht abwählen?"). The same progress if he does not own the
 * thing, or if he uses it already and cannot do without it.
 */
export function progressAfterPick(progress: CampaignProgress, item: GearItem): CampaignProgress {
  const found = gearOf(progress).find((one) => one.item === item);
  if (found === undefined) return progress;
  const change = found.worn ? takeOff : wear;
  if (isOneOf(TALISMANS, item)) {
    return { ...progress, talismans: change(progress.talismans, item) };
  }
  if (isOneOf(SPECIAL_WEAPONS, item)) {
    return { ...progress, specials: change(progress.specials, item) };
  }
  if (found.worn) return progress;
  return { ...progress, forks: withWay(progress.forks, item) };
}
