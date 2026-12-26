import { cn } from "@pocket-apps/ui/lib/utils";
import { firstLoop, firstTalismans } from "../content/catalog.ts";
import { priceIn, type Difficulty } from "../content/difficulties.ts";
import {
  NO_TALISMANS,
  TALISMAN_CHAPTERS,
  TALISMAN_PRICES,
  TALISMANS,
} from "../content/talismans.ts";
import { TALISMAN_PLACE_PRICE } from "../content/workshop.ts";
import type { CampaignProgress } from "../schema.ts";
import { DoneMark } from "./done-mark.tsx";
import { TALISMAN_ICONS } from "./talisman-icons.tsx";
import { useTexts } from "./texts.ts";
import { PercentText } from "./percent-text.tsx";

/** The talismans in the overview: a card for each one with its price, and the rule how a workshop lays them out. */
export function CatalogTalismans({
  progress,
  difficulty,
}: {
  progress: CampaignProgress;
  difficulty: Difficulty;
}) {
  const texts = useTexts();
  const { owned, places } = progress.talismans;
  const first = firstTalismans();
  const loop = firstLoop();
  const card = (has: boolean) =>
    cn(
      "flex items-start gap-[0.7cqw] rounded-[0.6cqw] border-[0.12cqw] p-[0.6cqw]",
      has ? "border-[#ffc933] bg-[#ffc933]/18" : "border-[#e6d2ad]/25 bg-black/30",
    );
  return (
    <>
      {first !== null && (
        <p className="text-[1.15cqw] text-[#e6d2ad]">
          {texts.catalogTalismans(texts.partNames[first])}
        </p>
      )}
      <ul className="grid grid-cols-3 gap-[0.7cqw]">
        {TALISMANS.map((talisman) => (
          <li key={talisman} className={card(owned.includes(talisman))}>
            <svg viewBox="0 0 40 40" aria-hidden="true" className="size-[3.6cqw] shrink-0">
              {TALISMAN_ICONS[talisman]}
            </svg>
            <div className="min-w-0 flex-1">
              <div className="flex items-baseline justify-between gap-[0.4cqw]">
                <h3 className="text-[1.25cqw] leading-tight font-bold">
                  {texts.itemNames[talisman]}
                </h3>
                <p className="text-[1cqw] font-bold whitespace-nowrap text-[#ffd83a]">
                  {owned.includes(talisman) ? (
                    <DoneMark>{texts.catalogOwned}</DoneMark>
                  ) : (
                    texts.pollenPrice(priceIn(difficulty, TALISMAN_PRICES[talisman]))
                  )}
                </p>
              </div>
              {TALISMAN_CHAPTERS[talisman] > 1 && (
                <p className="text-[0.95cqw] leading-tight text-[#ffd83a] italic">
                  {texts.catalogFromChapter(TALISMAN_CHAPTERS[talisman])}
                </p>
              )}
              <p className="text-[1cqw] leading-snug text-[#e6d2ad]">
                <PercentText text={texts.itemTexts[talisman]} />
              </p>
            </div>
          </li>
        ))}
        {loop !== null && (
          <li
            className={cn(card(places > NO_TALISMANS.places), "col-span-3 flex-col gap-[0.1cqw]")}
          >
            <h3 className="text-[1.25cqw] leading-tight font-bold">
              {texts.itemNames["talisman-place"]}
            </h3>
            <p className="text-[1cqw] leading-snug text-[#e6d2ad]">
              {texts.itemTexts["talisman-place"]}{" "}
              {texts.catalogLoop(texts.partNames[loop], priceIn(difficulty, TALISMAN_PLACE_PRICE))}
            </p>
          </li>
        )}
      </ul>
    </>
  );
}
