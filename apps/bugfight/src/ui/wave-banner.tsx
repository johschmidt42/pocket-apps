import { cn } from "@pocket-apps/ui/lib/utils";
import type { Hud } from "../game/game.ts";
import { ACTION_FONT } from "./action-font.ts";
import { useTexts } from "./texts.ts";

/**
 * Big words in the middle of the field before and at the start of each wave of a round with more waves:
 * "Wave 2 / 5", in the look of the title. The sim says when (`banner`): no timer of the browser.
 */
export function WaveBanner({ wave }: { wave: Hud["wave"] }) {
  const texts = useTexts();
  if (!wave.banner) return null;
  return (
    <p
      role="status"
      // A new key starts the animation again for each wave.
      key={wave.number}
      className={cn(
        ACTION_FONT,
        "pointer-events-none absolute inset-x-0 top-[34%] flex animate-in justify-center leading-none italic duration-300 zoom-in-50 fade-in",
      )}
    >
      <span className="-skew-x-6 bg-[linear-gradient(180deg,#fff6c8,#ffd83a_45%,#ff9a1f)] bg-clip-text px-[0.2em] text-[6cqw] text-transparent drop-shadow-[0_0.05em_0_#2a1200]">
        {texts.wave} {wave.number} / {wave.count}
      </span>
    </p>
  );
}
