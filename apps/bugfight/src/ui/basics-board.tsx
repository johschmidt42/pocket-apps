import { cn } from "@pocket-apps/ui/lib/utils";
import type { ReactNode } from "react";
import { NO_UPGRADES } from "../content/upgrades.ts";
import type { WorkbenchItem } from "../content/workshop.ts";
import type { ZoneLayout } from "../render/bench-places.ts";
import type { CampaignProgress } from "../schema.ts";
import { fullCharges, magazineOfPlayer } from "../sim/upgrades.ts";
import { ACTION_FONT } from "./action-font.ts";
import { useTexts } from "./texts.ts";

/**
 * The place of the board in each layout: at the left on the mat of the basics. In a large
 * workshop, it lies flat under them, and in the gear flat under the head.
 */
const PLACES: Partial<Record<ZoneLayout, string>> = {
  shop: "top-[67.5%] left-[9.2%] -translate-y-1/2",
  basics: "top-[72%] left-[42.5%] -translate-y-1/2",
  gear: "top-[18.4%] left-[18.5%]",
};

/** The light of the level that the thing under the pointer gives. */
const GAIN_LIGHT = "animate-pulse border-[#9fe07a] bg-[#9fe07a] shadow-[0_0_0.8cqw_#5fd030]";
/** The value after the next step, in green. */
const GAIN = "text-[#9fe07a]";

/** One value: its name at the left, and the value at the right of it. */
function Value({ name, children }: { name: string; children: ReactNode }) {
  return (
    <div className="flex items-center justify-between gap-[0.5cqw] whitespace-nowrap">
      <dt className="text-[1.05cqw] font-bold">{name}</dt>
      <dd className={cn(ACTION_FONT, "-skew-x-6 text-[1.2cqw] leading-none italic")}>{children}</dd>
    </div>
  );
}

/**
 * The board on the mat of the basics (the user's wish, 2026-12-12: the workshop did not show what Seven has): the fire power
 * at the start of a level, with lights up to the highest one of this chapter (`most`), the rounds of the magazine, and the
 * charges of the special weapons. With the pointer on one of these upgrades, it shows in green what the next step gives.
 */
export function BasicsBoard({
  progress,
  most,
  next = null,
  layout,
}: {
  progress: CampaignProgress;
  most: number;
  /** The thing under the pointer that Seven can buy. */
  next?: WorkbenchItem | null;
  layout: ZoneLayout;
}) {
  const texts = useTexts();
  const { upgrades, forks, talismans } = progress;
  const level = 1 + upgrades.strength;
  const roundsWith = (steps: number, worn: typeof talismans.worn) =>
    magazineOfPlayer("seeds", {
      upgrades: { ...NO_UPGRADES, magazine: steps },
      drum: forks.drum,
      talismans: worn,
    }).rounds;
  const rounds = roundsWith(upgrades.magazine, talismans.worn);
  const plain = roundsWith(0, []);
  const charges = fullCharges({ upgrades });
  return (
    <dl
      className={cn(
        "absolute flex -translate-x-1/2 rounded-[0.5cqw] bg-[#2a1405]/85 px-[0.75cqw] text-[#f3e7c9] shadow-[0_0.25cqw_0.6cqw_rgb(0_0_0/0.55)]",
        layout !== "shop"
          ? "w-max gap-[1.6cqw] py-[0.6cqw]"
          : "w-[14.4cqw] flex-col gap-[0.75cqw] py-[0.8cqw]",
        PLACES[layout],
      )}
    >
      <Value name={texts.gaugeStrength}>
        <span className="sr-only">{texts.gaugeLevel(level, most)}</span>
        <span aria-hidden="true" className="flex gap-[0.28cqw]">
          {Array.from({ length: most }, (_, index) => index + 1).map((step) => (
            <span
              key={step}
              className={cn(
                "h-[1.3cqw] w-[0.6cqw] rounded-[0.18cqw] border-[0.12cqw] border-[#ffd83a]/70",
                step <= level && "bg-[#ffd83a] shadow-[0_0_0.6cqw_#ff9a1f]",
                step === level + 1 && next === "strength" && GAIN_LIGHT,
              )}
            />
          ))}
        </span>
      </Value>
      <Value name={texts.gaugeMagazine}>
        {texts.gaugeRounds(rounds)}
        {next === "magazine" ? (
          <span className={GAIN}> → {roundsWith(upgrades.magazine + 1, [])}</span>
        ) : (
          rounds > plain && <span className="text-[#ffd83a]"> +{rounds - plain}</span>
        )}
      </Value>
      <Value name={texts.gaugeCharges}>
        {charges}
        {next === "charges" && <span className={GAIN}> → {charges + 1}</span>}
      </Value>
    </dl>
  );
}
