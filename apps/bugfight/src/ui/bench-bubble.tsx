import { cn } from "@pocket-apps/ui/lib/utils";
import { ACTION_FONT } from "./action-font.ts";
import type { Steps } from "../content/workshop.ts";
import { StepLadder } from "./step-ladder.tsx";
import type { StepChange } from "./step-values.ts";
import { useTexts } from "./texts.ts";
import { PercentText } from "./percent-text.tsx";

/** A text with more letters than this gets a smaller font: it fits the bubble in both languages. */
const LONG_TEXT = 130;

/** The value that Seven has now, and under it the one of the next step, in green. */
function ChangeLines({ now, next }: StepChange) {
  const texts = useTexts();
  return (
    <span className="mt-[0.3cqw] grid grid-cols-[max-content_1fr] items-center gap-x-[0.7cqw] gap-y-[0.35cqw] text-[1.15cqw] whitespace-nowrap">
      <span className="rounded-[0.4cqw] bg-[#e6d6b4] px-[0.5cqw] text-center text-[1cqw]">
        {texts.stepNow}
      </span>
      <span>
        <PercentText text={now} tone="light" />
      </span>
      <span className="rounded-[0.4cqw] bg-[#2f7d23] px-[0.5cqw] text-center text-[1cqw] text-white">
        {texts.stepNext}
      </span>
      <span className="text-[#23661a]">
        <PercentText text={next} tone="line" />
      </span>
    </span>
  );
}

/**
 * The bubble at the top of the workbench: the words of the mechanic, or what the thing under the pointer does. It has one
 * fixed place and size: the tags stay small, and nothing covers the other things. Its tail goes in a bow from its bottom
 * right corner to the face of the figure at its right (the user, 2026-12-13: the bubble with a small straight tail did not
 * look as if the spider said it). The bubble and the tail have the dark line of the figures.
 */
export function BenchBubble({
  name,
  text,
  change = null,
  ladder = null,
  tail = true,
}: {
  name: string | null;
  text: string;
  /** What the next step of the thing changes: the bubble shows it in place of the text. */
  change?: StepChange | null;
  /** A thing with a ladder of steps: the bubble shows all of them in place of the text. */
  ladder?: { values: readonly string[]; steps: Steps } | null;
  /** False in the gear: nobody speaks there, and the things that Seven wears lie where the tail would be. */
  tail?: boolean;
}) {
  return (
    <div className="absolute top-[1.6cqw] right-[21.5cqw] h-[9.2cqw] w-[30cqw]">
      <p className="flex size-full flex-col justify-center rounded-[1.8cqw] border-[0.22cqw] border-[#1a0a08] bg-[#fdf6e3] px-[1.5cqw] text-[1.25cqw] leading-snug font-bold text-[#2a1405] shadow-[0_0.3cqw_0.8cqw_rgb(0_0_0/0.5)]">
        {name !== null && (
          <span className={cn(ACTION_FONT, "-skew-x-6 text-[1.6cqw] text-[#a5482a] italic")}>
            {name}
          </span>
        )}
        {ladder !== null ? (
          <StepLadder {...ladder} />
        ) : change !== null ? (
          <ChangeLines {...change} />
        ) : (
          <span className={cn(text.length > LONG_TEXT && "text-[1.06cqw]")}>
            <PercentText text={text} tone="light" />
          </span>
        )}
      </p>
      {tail && (
        // 10 units are 1 cqw. The fill covers the line of the bubble where the tail starts.
        <svg
          aria-hidden="true"
          viewBox="0 0 80 70"
          className="pointer-events-none absolute top-[5cqw] left-[28cqw] h-[7cqw] w-[8cqw]"
        >
          <path d="M17 5 C34 14 52 28 68 56 C46 50 24 42 6 37 Z" className="fill-[#fdf6e3]" />
          <path
            d="M19.5 6 C36 15 53 29 68 56 C46 50 26 43 8 40.5"
            className="fill-none stroke-[#1a0a08] stroke-[2.2] [stroke-linejoin:round]"
          />
        </svg>
      )}
    </div>
  );
}
