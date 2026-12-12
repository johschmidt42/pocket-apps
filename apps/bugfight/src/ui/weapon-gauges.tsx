import { cn } from "@pocket-apps/ui/lib/utils";
import { NO_UPGRADES, UPGRADES } from "../content/upgrades.ts";
import type { CampaignProgress } from "../schema.ts";
import { magazineOfPlayer } from "../sim/upgrades.ts";
import { ACTION_FONT } from "./action-font.ts";
import { useTexts } from "./texts.ts";

/** The name of a value on the label. */
const NAME = "text-[1.15cqw] font-bold";
/** A value on the label. */
const VALUE = "-skew-x-6 text-[1.7cqw] leading-none italic";

/**
 * The label at the weapon on the workbench (the user's wish, 2026-12-12: the workshop did not show what Seven has): the
 * fire power at the start of a level, as lights up to the highest one that the workshops sell, and the rounds of the
 * magazine.
 */
export function WeaponGauges({ progress }: { progress: CampaignProgress }) {
  const texts = useTexts();
  const { upgrades, forks } = progress;
  const level = 1 + upgrades.strength;
  const most = 1 + UPGRADES.strength.prices.length;
  const rounds = magazineOfPlayer("seeds", { upgrades, drum: forks.drum }).rounds;
  const plain = magazineOfPlayer("seeds", { upgrades: NO_UPGRADES, drum: forks.drum }).rounds;
  return (
    <dl className="absolute top-[72%] left-[43.5%] flex -translate-x-1/2 gap-[2cqw] rounded-[0.5cqw] bg-[#2a1405]/85 px-[1.4cqw] py-[0.8cqw] text-[#f3e7c9] shadow-[0_0.25cqw_0.6cqw_rgb(0_0_0/0.55)]">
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
