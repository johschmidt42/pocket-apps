import { cn } from "@pocket-apps/ui/lib/utils";
import { NO_UPGRADES } from "../content/upgrades.ts";
import type { WorkbenchItem } from "../content/workshop.ts";
import type { ZoneLayout } from "../render/bench-places.ts";
import type { CampaignProgress } from "../schema.ts";
import { magazineOfPlayer } from "../sim/upgrades.ts";
import { ACTION_FONT } from "./action-font.ts";
import { useTexts } from "./texts.ts";

/** The name of a value on the label. */
const NAME = "text-[1.15cqw] font-bold";
/** A value on the label. */
const VALUE = "-skew-x-6 text-[1.5cqw] leading-none italic";

/**
 * The place of the label in each layout: under the weapon. In the full workshop, the strength and the magazine lie under the
 * label. With the coating, it stands under the mat of the ways, and with the attachment under all mats at the left. In the gear, it stands at the left of the weapon, over the mat with the ways.
 */
const PLACES: Record<ZoneLayout, string> = {
  shop: "top-[66%] left-[38%]",
  full: "top-[44%] left-[38%]",
  coated: "top-[74.6%] left-[37.2%]",
  topped: "top-[88.6%] left-[14%]",
  gear: "top-[18.4%] left-[15%]",
};

/** The light of the level that the thing under the pointer gives. */
const GAIN_LIGHT = "animate-pulse border-[#9fe07a] bg-[#9fe07a] shadow-[0_0_0.8cqw_#5fd030]";

/**
 * The label at the weapon on the workbench (the user's wish, 2026-12-12: the workshop did not show what Seven has): the
 * fire power at the start of a level, as lights up to the highest one of this chapter (`most`), and the rounds of the
 * magazine. With the pointer on one of these upgrades, it shows in green what the next step gives.
 */
export function WeaponGauges({
  progress,
  most,
  next = null,
  layout,
}: {
  progress: CampaignProgress;
  most: number;
  /** The thing under the pointer that Seven can buy: the label shows what the strength or the magazine is with it. */
  next?: WorkbenchItem | null;
  layout: ZoneLayout;
}) {
  const texts = useTexts();
  const { upgrades, forks, talismans } = progress;
  const level = 1 + upgrades.strength;
  const rounds = magazineOfPlayer("seeds", {
    upgrades,
    drum: forks.drum,
    talismans: talismans.worn,
  }).rounds;
  const { rounds: more } = magazineOfPlayer("seeds", {
    upgrades: { ...upgrades, magazine: upgrades.magazine + 1 },
    drum: forks.drum,
    talismans: [],
  });
  const plain = magazineOfPlayer("seeds", {
    upgrades: NO_UPGRADES,
    drum: forks.drum,
    talismans: [],
  }).rounds;
  return (
    <dl
      className={cn(
        "absolute flex w-max -translate-x-1/2 gap-[1.2cqw] rounded-[0.5cqw] bg-[#2a1405]/85 px-[1cqw] py-[0.8cqw] text-[#f3e7c9] shadow-[0_0.25cqw_0.6cqw_rgb(0_0_0/0.55)]",
        PLACES[layout],
      )}
    >
      <div className="flex flex-col gap-[0.4cqw]">
        <dt className={NAME}>{texts.gaugeStrength}</dt>
        <dd className="flex items-center gap-[0.7cqw]">
          <span className={cn(ACTION_FONT, VALUE)}>{texts.gaugeLevel(level, most)}</span>
          <span aria-hidden="true" className="flex gap-[0.28cqw]">
            {Array.from({ length: most }, (_, index) => index + 1).map((step) => (
              <span
                key={step}
                className={cn(
                  "h-[1.3cqw] w-[0.55cqw] rounded-[0.18cqw] border-[0.12cqw] border-[#ffd83a]/70",
                  step <= level && "bg-[#ffd83a] shadow-[0_0_0.6cqw_#ff9a1f]",
                  step === level + 1 && next === "strength" && GAIN_LIGHT,
                )}
              />
            ))}
          </span>
        </dd>
      </div>
      <div className="flex flex-col gap-[0.4cqw]">
        <dt className={NAME}>{texts.gaugeMagazine}</dt>
        <dd className={cn(ACTION_FONT, VALUE)}>
          {texts.gaugeRounds(rounds)}
          {next === "magazine" ? (
            <span className="text-[#9fe07a]"> → {more}</span>
          ) : (
            rounds > plain && <span className="text-[#ffd83a]"> +{rounds - plain}</span>
          )}
        </dd>
      </div>
    </dl>
  );
}
