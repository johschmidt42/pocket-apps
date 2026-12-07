import { cn } from "@pocket-apps/ui/lib/utils";
import { ACTION_FONT } from "./action-font.ts";
import { useTexts } from "./texts.ts";

/**
 * The banner of a checkpoint of the journey (`?flow=journey`): "Checkpoint" in the look of the title, smaller than the
 * banner of a wave, while the flight goes on. The game says when (`checkpoint` of the displays).
 */
export function CheckpointBanner({ checkpoint }: { checkpoint: number }) {
  const texts = useTexts();
  return (
    <p
      role="status"
      // A new key starts the animation again for each checkpoint.
      key={checkpoint}
      className={cn(
        ACTION_FONT,
        "pointer-events-none absolute inset-x-0 top-[30%] flex animate-in justify-center leading-none italic duration-300 zoom-in-50 fade-in",
      )}
    >
      <span className="-skew-x-6 bg-[linear-gradient(180deg,#fff6c8,#ffd83a_45%,#ff9a1f)] bg-clip-text px-[0.2em] text-[4.5cqw] text-transparent drop-shadow-[0_0.05em_0_#2a1200]">
        {texts.checkpoint}
      </span>
    </p>
  );
}
