import { Button } from "@pocket-apps/ui/components/button";
import { cn } from "@pocket-apps/ui/lib/utils";
import { Check } from "lucide-react";
import { useState } from "react";
import { canBuySpot, type WorkshopGreeting } from "../content/campaign.ts";
import { PLAYER } from "../content/tuning.ts";
import { canBuy, priceOf, SPOT_PRICE, type UpgradeName } from "../content/upgrades.ts";
import type { CampaignProgress } from "../schema.ts";
import { ActionButton } from "./action-button.tsx";
import { JarPicture } from "./jar-picture.tsx";
import { ACTION_FONT } from "./action-font.ts";
import { useTexts } from "./texts.ts";
import { useUiSound } from "./ui-sound.ts";
import { DARK_WOOD, LIGHT_WOOD, NAILS } from "./wood-style.ts";

/** The look of a line of text on the board. */
const LINE = "font-bold [text-shadow:0_2px_6px_rgb(0_0_0/0.8)]";

/**
 * The workshop of the mechanic (see CAMPAIGN.md): a board of dark wood at the left side of the field, as the other
 * menus (`wood-style.ts`). The scene at her shop stays free at the right: the mechanic and Seven on her deck. Only the
 * left side gets darker. The mechanic greets Seven, the board shows his pollen (the jar of pollen with the number,
 * full when they buy all upgrades that are left) and her upgrades, each with the price of its next step, up to the
 * step `upTo`. Until the player bought one here, a hint asks for it; with too few pollen for each of them, the hint
 * says so. "Continue" goes back to the map.
 */
export function WorkshopScreen({
  greeting,
  offers,
  upTo,
  progress,
  onBuy,
  onBuySpot,
  onDone,
}: {
  /** What the mechanic says. */
  greeting: WorkshopGreeting;
  offers: UpgradeName[];
  upTo: number;
  progress: CampaignProgress;
  onBuy: (name: UpgradeName) => void;
  /** Buys one spot of Seven (the spots stay from level to level in the campaign). */
  onBuySpot: () => void;
  onDone: () => void;
}) {
  const texts = useTexts();
  const play = useUiSound();
  // The steps that Seven had when he came: a step of a workshop before does not count as bought here.
  const [before] = useState(progress);
  const bought =
    offers.some((name) => progress.upgrades[name] > before.upgrades[name]) ||
    progress.spots > before.spots;
  const affordable =
    offers.some((name) => canBuy(name, progress.upgrades, progress.pollen, upTo)) ||
    canBuySpot(progress);
  const fullSpots = progress.spots >= PLAYER.spots;
  // The jar is full when the pollen of Seven buy all upgrades that are left.
  const cost = offers.reduce((sum, name) => sum + (priceOf(name, progress.upgrades, upTo) ?? 0), 0);
  return (
    <section className="absolute inset-0 bg-[linear-gradient(90deg,rgb(4_12_6/0.6)_0%,rgb(4_12_6/0.4)_45%,transparent_62%)]">
      <div
        className={cn(
          DARK_WOOD,
          NAILS,
          "absolute top-1/2 left-[3cqw] flex w-[42cqw] -translate-y-1/2 flex-col items-center gap-[1.1cqw] rounded-[1.2cqw] border-[0.22cqw] px-[2cqw] py-[1.8cqw] text-center text-[#f4f7ee]",
        )}
      >
        <h2
          className={cn(
            ACTION_FONT,
            // The color of the text is a background. Without room at the sides, it cuts the slanted last letter.
            "-skew-x-6 bg-[linear-gradient(180deg,#fff9c9_0%,#ffd83a_32%,#ff7a1a_58%,#d0122a_78%,#5a0717_100%)] bg-clip-text px-[0.2em] text-[5cqw] leading-none tracking-wide text-transparent italic drop-shadow-[0_0.05em_0_#1a0508]",
          )}
        >
          {texts.workshopTitle}
        </h2>
        <p className={cn(LINE, "text-[1.4cqw]")}>{texts.workshopGreetings[greeting]}</p>
        <div className="flex items-center gap-[1cqw]">
          <JarPicture
            share={cost === 0 ? 1 : progress.pollen / cost}
            label={texts.pollenOwned(progress.pollen)}
            className="h-[5.5cqw]"
          />
          <p
            aria-hidden="true"
            className={cn(
              ACTION_FONT,
              "-skew-x-6 text-[3.4cqw] leading-none text-[#ffd83a] italic [text-shadow:0_2px_8px_rgb(0_0_0/0.8)]",
            )}
          >
            {progress.pollen}
          </p>
        </div>
        <ul className="flex w-full flex-col gap-[0.8cqw]">
          {offers.map((name) => {
            const price = priceOf(name, progress.upgrades, upTo);
            const owned = price === null;
            return (
              <li
                key={name}
                className="flex items-center gap-[1.2cqw] rounded-[0.8cqw] bg-[rgb(10_4_1/0.45)] px-[1.2cqw] py-[0.8cqw] text-left"
              >
                <div className="flex flex-1 flex-col gap-[0.3cqw]">
                  <h3
                    className={cn(
                      ACTION_FONT,
                      "-skew-x-6 text-[1.8cqw] leading-none text-[#ffd83a] italic",
                    )}
                  >
                    {texts.upgradeNames[name]}
                  </h3>
                  <p className="text-[1.2cqw]">{texts.upgradeTexts[name]}</p>
                </div>
                {owned ? (
                  <p className="flex items-center gap-[0.4cqw] text-[1.3cqw] font-bold text-[#8be07a]">
                    <Check aria-hidden="true" className="size-[1.5cqw]" />
                    {texts.upgradeBought}
                  </p>
                ) : (
                  <Button
                    disabled={price > progress.pollen}
                    onClick={() => {
                      play("upgradeBought");
                      onBuy(name);
                    }}
                    variant="secondary"
                    className={cn(
                      LIGHT_WOOD,
                      // A board has only slightly round corners.
                      "h-auto shrink-0 rounded-[0.5cqw] border-[0.22cqw] px-[1.2cqw] py-[0.5cqw] text-[1.3cqw] font-bold text-[#1a0508] hover:brightness-110",
                    )}
                  >
                    {texts.buyUpgrade} · {texts.upgradePrice(price)}
                  </Button>
                )}
              </li>
            );
          })}
          <li className="flex items-center gap-[1.2cqw] rounded-[0.8cqw] bg-[rgb(10_4_1/0.45)] px-[1.2cqw] py-[0.8cqw] text-left">
            <div className="flex flex-1 flex-col gap-[0.3cqw]">
              <h3
                className={cn(
                  ACTION_FONT,
                  "-skew-x-6 text-[1.8cqw] leading-none text-[#ffd83a] italic",
                )}
              >
                {texts.spotOffer}
              </h3>
              <p className="text-[1.2cqw]">{texts.spotOfferText}</p>
              {/*
                The spots of Seven on a strip of red, as on his wing covers: a black dot for each spot that he has, a
                pale ring for each spot that he can buy.
              */}
              <p
                className="flex w-fit items-center gap-[0.45cqw] rounded-full bg-[#d4222c] px-[0.6cqw] py-[0.35cqw] shadow-[inset_0_-0.15cqw_0_rgb(0_0_0/0.3)]"
                aria-label={texts.spotsOwned(progress.spots, PLAYER.spots)}
              >
                {Array.from({ length: PLAYER.spots }, (_, index) => (
                  <span
                    key={`spot-${String(index + 1)}`}
                    aria-hidden="true"
                    className={cn(
                      "size-[1.1cqw] rounded-full",
                      index < progress.spots
                        ? "bg-[#140608]"
                        : "border-[0.15cqw] border-dashed border-[rgb(255_255_255/0.6)]",
                    )}
                  />
                ))}
              </p>
            </div>
            {fullSpots ? (
              <p className="flex items-center gap-[0.4cqw] text-[1.3cqw] font-bold text-[#8be07a]">
                <Check aria-hidden="true" className="size-[1.5cqw]" />
                {texts.spotsFull}
              </p>
            ) : (
              <Button
                disabled={!canBuySpot(progress)}
                onClick={() => {
                  play("upgradeBought");
                  onBuySpot();
                }}
                variant="secondary"
                className={cn(
                  LIGHT_WOOD,
                  "h-auto shrink-0 rounded-[0.5cqw] border-[0.22cqw] px-[1.2cqw] py-[0.5cqw] text-[1.3cqw] font-bold text-[#1a0508] hover:brightness-110",
                )}
              >
                {texts.buyUpgrade} · {texts.upgradePrice(SPOT_PRICE)}
              </Button>
            )}
          </li>
        </ul>
        {!bought && (
          <p role="status" className={cn(LINE, "text-[1.3cqw] text-[#ffd83a]")}>
            {affordable ? texts.workshopHint : texts.workshopPoor}
          </p>
        )}
        <ActionButton main onClick={onDone}>
          {texts.workshopDone}
        </ActionButton>
      </div>
    </section>
  );
}
