import { isOneOf } from "@pocket-apps/core/one-of";
import { CAMPAIGN, type CampaignLevel, type PartId } from "./campaign.ts";
import {
  forkOf,
  passed,
  WAY_PRICE,
  WAY_STEP_PRICES,
  WAY_STEPS,
  type ForkWay,
  type Ways,
} from "./forks.ts";
import { FIRST_SPECIALS } from "./gear.ts";
import { NO_TALISMANS } from "./talismans.ts";
import { POWER_PRICES, UPGRADES, type UpgradeName } from "./upgrades.ts";
import { SPECIAL_PRICES } from "./workshop.ts";
import type { SpecialWeapon } from "./weapons.ts";

/**
 * The overview of all that the mechanic sells in the campaign (the user, 2026-12-14: a button in the settings that shows the
 * upgrades, their steps and when they come). It reads the plan of the campaign: a new stock of a workshop changes it.
 */

/** A step of a thing: the first chapter that sells it, or null when no chapter sells it yet. `price` 0: free at a fork. */
export type CatalogStep = { step: number; price: number; part: PartId | null };

type Workshop = Extract<CampaignLevel, { kind: "workshop" }>;

/** The first chapter with a workshop like this, or null. */
function firstPartWith(sells: (shop: Workshop) => boolean): PartId | null {
  const part = CAMPAIGN.find(({ levels }) =>
    levels.some((level) => level.kind === "workshop" && sells(level)),
  );
  return part?.id ?? null;
}

/** The steps of an upgrade. */
export function stepsOfUpgrade(name: UpgradeName): CatalogStep[] {
  return UPGRADES[name].prices.map((price, index) => ({
    step: index + 1,
    price,
    part: firstPartWith(({ stock }) => stock.upgrades[name] > index),
  }));
}

/**
 * The steps of a way of a fork. The first one is free at the fork. When Seven took the other way there, it costs
 * `WAY_PRICE`.
 */
export function stepsOfWay(way: ForkWay, ways: Ways): CatalogStep[] {
  const fork = forkOf(way);
  const first = passed(ways, fork) && ways[way] === undefined ? WAY_PRICE : 0;
  return Array.from({ length: WAY_STEPS }, (_, index) => ({
    step: index + 1,
    price: WAY_STEP_PRICES[fork.id][index - 1] ?? first,
    part: firstPartWith((shop) =>
      index === 0 ? shop.fork?.id === fork.id : shop.stock.waySteps[fork.id] > index,
    ),
  }));
}

/**
 * The steps of a special weapon: the weapon itself, and its power. Seven gets one of `FIRST_SPECIALS` for free in the tutorial,
 * before the first chapter: it is the first one that he owns. The other one costs its price. `owned`: the special weapons that he has.
 */
export function stepsOfSpecial(
  special: SpecialWeapon,
  owned: readonly SpecialWeapon[],
): CatalogStep[] {
  const isGift = isOneOf(FIRST_SPECIALS, special) && (owned.length === 0 || owned[0] === special);
  return [isGift ? 0 : SPECIAL_PRICES[special], ...POWER_PRICES].map((price, index) => ({
    step: index + 1,
    price,
    part: firstPartWith(
      ({ stock }) => stock.specials.includes(special) && stock.powerSteps >= index,
    ),
  }));
}

/** The first chapter with talismans on the bench, and the first one that sells one more loop for them. */
export const firstTalismans = (): PartId | null =>
  firstPartWith(({ stock }) => stock.talismans > 0);
export const firstLoop = (): PartId | null =>
  firstPartWith(({ stock }) => stock.talismanPlaces > NO_TALISMANS.places);

/** The chapters with a column in the overview: all parts with a fork. The tutorial sells only spots. */
export const CATALOG_PARTS: readonly PartId[] = CAMPAIGN.filter(({ levels }) =>
  levels.some((level) => level.kind === "workshop" && level.fork !== undefined),
).map(({ id }) => id);
