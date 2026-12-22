import { isOneOf } from "@pocket-apps/core/one-of";
import { FORK_WAYS } from "../content/forks.ts";
import { POWER_PRICES, UPGRADE_NAMES, type Upgrades } from "../content/upgrades.ts";
import { seedsOf, SILK_BOMB, SPECIAL, SPECIAL_WEAPONS } from "../content/weapons.ts";
import type { OfferState, WorkbenchItem } from "../content/workshop.ts";
import type { CampaignProgress } from "../schema.ts";
import { blastOf, fullCharges, magazineOfPlayer } from "../sim/upgrades.ts";
import type { useTexts } from "./texts.ts";

/**
 * What Seven has now, and what the next step of a thing gives him. `next` is null if this workshop sells no next step: then
 * `later` tells if a later chapter sells one.
 */
export type StepChange = { now: string } & ({ next: string } | { next: null; later: boolean });

type Texts = ReturnType<typeof useTexts>;

/** How many percent more than the plain value 1 this is. */
const moreThanPlain = (part: number) => Math.round((part - 1) * 100);

/** What an upgrade gives with these steps, in one short line. */
export function upgradeValue(
  texts: Texts,
  progress: CampaignProgress,
  name: keyof Upgrades,
  upgrades: Upgrades,
): string {
  switch (name) {
    case "strength":
      return texts.strengthValue(
        moreThanPlain(seedsOf(1 + upgrades.strength).damage / seedsOf(1).damage),
      );
    case "magazine": {
      const player = { upgrades, drum: progress.forks.drum, talismans: progress.talismans.worn };
      return texts.gaugeRounds(magazineOfPlayer("seeds", player).rounds);
    }
    case "charges":
      return texts.chargesValue(fullCharges({ upgrades }));
  }
}

/**
 * What the next step of a thing on the workbench changes, or null: the thing has no steps, or it is a way of a fork or a special
 * weapon that Seven does not own yet or that has no next step here (the bubble shows its ladder). An upgrade without a next
 * step here says only what Seven has: "15 % more shots" is wrong when he cannot buy it (the user, 2026-12-22).
 */
export function stepChange(
  texts: Texts,
  progress: CampaignProgress,
  item: WorkbenchItem,
  state: OfferState,
): StepChange | null {
  if (isOneOf(UPGRADE_NAMES, item)) {
    const { upgrades } = progress;
    const now = upgradeValue(texts, progress, item, upgrades);
    if (state.kind !== "price") return { now, next: null, later: state.kind === "most" };
    const more = { ...upgrades, [item]: upgrades[item] + 1 };
    return { now, next: upgradeValue(texts, progress, item, more) };
  }
  if (state.kind !== "price") return null;
  const values = stepValues(texts, item) ?? [];
  const has = stepsHad(progress, item);
  const now = values[has - 1];
  const next = values[has];
  return now === undefined || next === undefined ? null : { now, next };
}

/** The steps of a way of a fork or of a special weapon that Seven has. The first step is the thing itself. */
export function stepsHad(progress: CampaignProgress, item: WorkbenchItem): number {
  if (isOneOf(FORK_WAYS, item)) return progress.ways[item] ?? 0;
  if (!isOneOf(SPECIAL_WEAPONS, item) || !progress.specials.owned.includes(item)) return 0;
  return 1 + (progress.powers[item] ?? 0);
}

/** What a thing with steps does, in one short line, or null for each other thing. */
export function briefOf(texts: Texts, item: WorkbenchItem): string | null {
  return isOneOf(UPGRADE_NAMES, item) || isOneOf(FORK_WAYS, item) || isOneOf(SPECIAL_WEAPONS, item)
    ? texts.itemBriefs[item]
    : null;
}

/**
 * What each step of a way of a fork or of a special weapon gives, in one short line each, or null for each other thing. The
 * first step of a special weapon is the weapon itself.
 */
export function stepValues(texts: Texts, item: WorkbenchItem): readonly string[] | null {
  if (isOneOf(FORK_WAYS, item)) return texts.wayValues[item];
  if (!isOneOf(SPECIAL_WEAPONS, item)) return null;
  const powers = POWER_PRICES.map((_, index) => {
    // The last step gives the feature of the weapon, not more strength.
    if (index + 1 === SPECIAL.featureStep) return texts.powerFeatures[item];
    const { size, power } = blastOf({ powers: { [item]: index + 1 } }, item);
    const value = texts.powerValues[item];
    return value(moreThanPlain(power), moreThanPlain(size), SILK_BOMB.wrapSeconds * power);
  });
  return [texts.powerStarts[item], ...powers];
}
