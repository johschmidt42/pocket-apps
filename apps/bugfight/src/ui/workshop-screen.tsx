import { Button } from "@pocket-apps/ui/components/button";
import { cn } from "@pocket-apps/ui/lib/utils";
import { Check } from "lucide-react";
import { canBuy, priceOf, type UpgradeName } from "../content/upgrades.ts";
import type { CampaignProgress } from "../schema.ts";
import { ActionButton } from "./action-button.tsx";
import { ACTION_FONT } from "./action-font.ts";
import { ScreenFrame } from "./screen-frame.tsx";
import { useTexts } from "./texts.ts";
import { useUiSound } from "./ui-sound.ts";
import { DARK_WOOD, LIGHT_WOOD, NAILS } from "./wood-style.ts";

/** The look of a line of text on the screen. */
const LINE = "font-bold [text-shadow:0_2px_8px_rgb(0_0_0/0.8)]";

/**
 * The workshop of the mechanic (see CAMPAIGN.md): a menu over the scene at her shop, with a board of dark wood for each
 * upgrade, as the other menus (`wood-style.ts`). The mechanic greets Seven, the screen shows his pollen and her
 * upgrades, each with its price. Until the player bought one, a hint asks for it; with too few pollen for each of them,
 * the hint says so. "Continue" goes back to the map.
 */
export function WorkshopScreen({
  offers,
  progress,
  onBuy,
  onDone,
}: {
  offers: UpgradeName[];
  progress: CampaignProgress;
  onBuy: (name: UpgradeName) => void;
  onDone: () => void;
}) {
  const texts = useTexts();
  const play = useUiSound();
  const bought = offers.some((name) => progress.upgrades[name] > 0);
  const affordable = offers.some((name) => canBuy(name, progress.upgrades, progress.pollen));
  return (
    <ScreenFrame title={texts.workshopTitle} dim>
      <p className={cn(LINE, "max-w-[60cqw] text-[1.6cqw]")}>{texts.workshopGreeting}</p>
      <p className={cn(LINE, "text-[1.7cqw] text-[#ffd83a]")}>
        {texts.pollenOwned(progress.pollen)}
      </p>
      <ul className="grid grid-cols-1 gap-[1.2cqw] sm:grid-cols-2">
        {offers.map((name) => {
          const price = priceOf(name, progress.upgrades);
          const owned = price === null;
          return (
            <li
              key={name}
              className={cn(
                DARK_WOOD,
                NAILS,
                "flex w-[24cqw] flex-col items-center gap-[0.6cqw] rounded-[1cqw] border-[0.22cqw] p-[1.4cqw]",
              )}
            >
              <h3
                className={cn(
                  ACTION_FONT,
                  "-skew-x-6 text-[2cqw] leading-none text-[#ffd83a] italic",
                )}
              >
                {texts.upgradeNames[name]}
              </h3>
              <p className="text-[1.3cqw] text-[#f4f7ee]">{texts.upgradeTexts[name]}</p>
              {owned ? (
                <p className="flex items-center gap-[0.4cqw] text-[1.4cqw] font-bold text-[#8be07a]">
                  <Check aria-hidden="true" className="size-[1.6cqw]" />
                  {texts.upgradeBought}
                </p>
              ) : (
                <Button
                  disabled={price > progress.pollen}
                  onClick={() => {
                    play("capsule");
                    onBuy(name);
                  }}
                  variant="secondary"
                  className={cn(
                    LIGHT_WOOD,
                    // A board has only slightly round corners.
                    "h-auto rounded-[0.5cqw] border-[0.22cqw] px-[1.4cqw] py-[0.5cqw] text-[1.4cqw] font-bold text-[#1a0508] hover:brightness-110",
                  )}
                >
                  {texts.buyUpgrade} · {texts.upgradePrice(price)}
                </Button>
              )}
            </li>
          );
        })}
      </ul>
      {!bought && (
        <p role="status" className={cn(LINE, "text-[1.6cqw] text-[#ffd83a]")}>
          {affordable ? texts.workshopHint : texts.workshopPoor}
        </p>
      )}
      <ActionButton main onClick={onDone}>
        {texts.workshopDone}
      </ActionButton>
    </ScreenFrame>
  );
}
