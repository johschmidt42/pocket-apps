import { Button } from "@pocket-apps/ui/components/button";
import { cn } from "@pocket-apps/ui/lib/utils";
import { Check } from "lucide-react";
import type { ReactNode } from "react";
import { ACTION_FONT } from "./action-font.ts";
import { useTexts } from "./texts.ts";
import { useUiSound } from "./ui-sound.ts";
import { LIGHT_WOOD } from "./wood-style.ts";

/**
 * One offer of the workshop (`workshop-screen.tsx`): its name, its text, an optional picture under the text, and at
 * the right its price on a button of light wood. An offer that the player cannot buy any more shows `done` with a
 * check mark in its place.
 */
export function WorkshopRow({
  title,
  text,
  extra,
  price,
  done,
  disabled,
  onBuy,
}: {
  title: string;
  text: string;
  extra?: ReactNode;
  /** The price in pollen. */
  price: number;
  /** The text in the place of the button, or null while the offer is for sale. */
  done: string | null;
  disabled: boolean;
  onBuy: () => void;
}) {
  const texts = useTexts();
  const play = useUiSound();
  return (
    <li className="flex items-center gap-[1.2cqw] rounded-[0.8cqw] bg-[rgb(10_4_1/0.45)] px-[1.2cqw] py-[0.8cqw] text-left">
      <div className="flex flex-1 flex-col gap-[0.3cqw]">
        <h3
          className={cn(ACTION_FONT, "-skew-x-6 text-[1.8cqw] leading-none text-[#ffd83a] italic")}
        >
          {title}
        </h3>
        <p className="text-[1.2cqw]">{text}</p>
        {extra}
      </div>
      {done !== null ? (
        <p className="flex items-center gap-[0.4cqw] text-[1.3cqw] font-bold text-[#8be07a]">
          <Check aria-hidden="true" className="size-[1.5cqw]" />
          {done}
        </p>
      ) : (
        <Button
          disabled={disabled}
          onClick={() => {
            play("upgradeBought");
            onBuy();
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
}
