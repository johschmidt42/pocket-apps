import { isOneOf } from "@pocket-apps/core/one-of";
import { FORK_WAYS } from "../content/forks.ts";
import { UPGRADE_NAMES, type Upgrades } from "../content/upgrades.ts";
import { DEFAULT_SPECIAL, seedsOf, SILK_BOMB } from "../content/weapons.ts";
import type { WorkbenchItem } from "../content/workshop.ts";
import type { CampaignProgress } from "../schema.ts";
import { blastOf, fullCharges, magazineOfPlayer } from "../sim/upgrades.ts";
import type { useTexts } from "./texts.ts";

/** What Seven has now, and what the next step of a thing gives him. */
export type StepChange = { now: string; next: string };

type Texts = ReturnType<typeof useTexts>;

/** How many percent more than the plain value 1 this is. */
export const moreThanPlain = (part: number) => Math.round((part - 1) * 100);

/** The special weapon that Seven uses now. */
export const specialOf = ({ specials }: CampaignProgress) => specials.worn[0] ?? DEFAULT_SPECIAL;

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
    case "blast": {
      const { size, power } = blastOf({ upgrades });
      const value = texts.powerValues[specialOf(progress)];
      return value(moreThanPlain(power), moreThanPlain(size), SILK_BOMB.wrapSeconds * power);
    }
    case "charges":
      return texts.chargesValue(fullCharges({ upgrades }));
  }
}

/**
 * What the next step of a thing on the workbench changes, or null: the thing has no steps, or it is a way of a fork that
 * Seven does not own yet.
 */
export function stepChange(
  texts: Texts,
  progress: CampaignProgress,
  item: WorkbenchItem,
): StepChange | null {
  if (isOneOf(UPGRADE_NAMES, item)) {
    const { upgrades } = progress;
    const more = { ...upgrades, [item]: upgrades[item] + 1 };
    return {
      now: upgradeValue(texts, progress, item, upgrades),
      next: upgradeValue(texts, progress, item, more),
    };
  }
  if (!isOneOf(FORK_WAYS, item)) return null;
  const has = progress.ways[item] ?? 0;
  const now = texts.wayValues[item][has - 1];
  const next = texts.wayValues[item][has];
  return now === undefined || next === undefined ? null : { now, next };
}
