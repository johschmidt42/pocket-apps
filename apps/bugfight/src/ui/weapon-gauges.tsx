import { cn } from "@pocket-apps/ui/lib/utils";
import { NO_UPGRADES } from "../content/upgrades.ts";
import type { CampaignProgress } from "../schema.ts";
import { magazineOfPlayer } from "../sim/upgrades.ts";
import { ACTION_FONT } from "./action-font.ts";
import { useTexts } from "./texts.ts";

/** The name of a value on the label. */
const NAME = "text-[1.15cqw] font-bold";
/** A value on the label. */
const VALUE = "-skew-x-6 text-[1.5cqw] leading-none italic";

/**
 * The label at the weapon on the workbench (the user's wish, 2026-12-12: the workshop did not show what Seven has): the
 * fire power at the start of a level, as lights up to the highest one of this chapter (`most`), and the rounds of the
 * magazine.
 */
export function WeaponGauges({ progress, most }: { progress: CampaignProgress; most: number }) {
  const texts = useTexts();
  const { upgrades, forks, talismans } = progress;
  const level = 1 + upgrades.strength;
  const rounds = magazineOfPlayer("seeds", {
    upgrades,
    drum: forks.drum,
    talismans: talismans.worn,
  }).rounds;
  const plain = magazineOfPlayer("seeds", {
    upgrades: NO_UPGRADES,
    drum: forks.drum,
    talismans: [],
  }).rounds;
  return (
    <dl className="absolute top-[66%] left-[38%] flex w-max -translate-x-1/2 gap-[1.5cqw] rounded-[0.5cqw] bg-[#2a1405]/85 px-[1cqw] py-[0.8cqw] text-[#f3e7c9] shadow-[0_0.25cqw_0.6cqw_rgb(0_0_0/0.55)]">
      <div className="flex flex-col gap-[0.4cqw]">
        <dt className={NAME}>{texts.gaugeStrength}</dt>
        <dd className="flex items-center gap-[0.7cqw]">
          <span className={cn(ACTION_FONT, VALUE)}>{texts.gaugeLevel(level, most)}</span>
          <span aria-hidden="true" className="flex gap-[0.35cqw]">
            {Array.from({ length: most }, (_, index) => index + 1).map((step) => (
              <span
                key={step}
                className={cn(
                  "h-[1.3cqw] w-[0.7cqw] rounded-[0.2cqw] border-[0.12cqw] border-[#ffd83a]/70",
                  step <= level && "bg-[#ffd83a] shadow-[0_0_0.6cqw_#ff9a1f]",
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
          {rounds > plain && <span className="text-[#ffd83a]"> +{rounds - plain}</span>}
        </dd>
      </div>
    </dl>
  );
}
