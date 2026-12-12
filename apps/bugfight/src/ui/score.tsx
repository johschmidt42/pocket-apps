import { cn } from "@pocket-apps/ui/lib/utils";
import { ACTION_FONT } from "./action-font.ts";
import { DARK_WOOD } from "./wood-style.ts";
import { useTexts } from "./texts.ts";

/**
 * The number at the top left of the field (`pollen` in `Hud`): in the campaign all pollen of Seven, in the free play the
 * grains that he collected in this game.
 * The number pops when it changes. The map of the campaign shows it too, at another `place` (Tailwind classes).
 */
export function Score({ score, place }: { score: number; place?: string }) {
  const texts = useTexts();
  return (
    <p
      aria-label={texts.score(score)}
      className={cn(
        ACTION_FONT,
        DARK_WOOD,
        "absolute top-[2%] left-[1.2%] flex items-center gap-[0.8cqw] rounded-[1cqw] border-[0.2cqw] px-[1.2cqw] py-[0.4cqw] tracking-wider",
        place,
      )}
    >
      {/* A golden grain of pollen with a light spot, as in the game. */}
      <svg viewBox="0 0 100 100" aria-hidden="true" className="size-[2.6cqw]">
        <circle cx="50" cy="50" r="42" fill="#ffcf3a" stroke="#1a0d10" strokeWidth="8" />
        <circle cx="36" cy="36" r="12" fill="#fff6c4" />
      </svg>
      <span
        // A new key starts the animation again for each new score.
        key={score}
        className="inline-block animate-in bg-[linear-gradient(180deg,#fff9c9,#ffd83a_45%,#ff9a1f)] bg-clip-text pr-[0.15em] text-[3cqw] leading-none text-transparent italic duration-200 zoom-in-150"
      >
        {score}
      </span>
    </p>
  );
}
