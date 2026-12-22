import { cn } from "@pocket-apps/ui/lib/utils";
import { Check, Lock } from "lucide-react";
import { ACTION_FONT } from "./action-font.ts";
import type { Steps } from "../content/workshop.ts";
import { StepLadder } from "./step-ladder.tsx";
import type { StepChange } from "./step-values.ts";
import { useTexts } from "./texts.ts";
import { PercentText } from "./percent-text.tsx";

/** A text with more letters than this gets a smaller font: it fits the bubble in both languages. */
const LONG_TEXT = 130;

/**
 * The value that Seven has now, and under it the one of the next step, in green. Without a next step here: that he has the
 * highest one, or that a later chapter sells more.
 */
function ChangeLines({ change }: { change: StepChange }) {
  const texts = useTexts();
  return (
    <span className="flex flex-col text-[1.25cqw] leading-tight">
      <span className="text-[0.9cqw] text-[#2a1405]/60">{texts.stepNow}</span>
      <span>
        <PercentText text={change.now} tone="light" />
      </span>
      <span className="mt-[0.5cqw] border-t-[0.15cqw] border-dashed border-[#c08a3a] pt-[0.4cqw]">
        {change.next !== null ? (
          <span className="flex flex-col text-[#23661a]">
            <span className="text-[0.9cqw]">{texts.stepNext}</span>
            <span>
              <PercentText text={change.next} tone="line" />
            </span>
          </span>
        ) : change.later ? (
          <span className="flex items-center gap-[0.4cqw] text-[1.05cqw] text-[#2a1405]/60">
            <Lock className="size-[1.1cqw] shrink-0" />
            {texts.moreLater}
          </span>
        ) : (
          <span className="flex items-center gap-[0.4cqw] text-[1.05cqw] text-[#23661a]">
            <Check className="size-[1.2cqw] shrink-0 stroke-[3.5]" />
            {texts.fullyUpgraded}
          </span>
        )}
      </span>
    </span>
  );
}

/**
 * The bubble at the top of the workbench: the words of the mechanic, or what the thing under the pointer does. It has one
 * fixed place and size: the tags stay small, and nothing covers the other things. Its tail goes in a bow from its bottom
 * right corner to the face of the figure at its right (the user, 2026-12-13: the bubble with a small straight tail did not
 * look as if the spider said it). The bubble and the tail have the dark line of the figures.
 *
 * For a thing with steps, the name and one line about it stand at the left, and the steps on a card at the right (the user,
 * 2026-12-22: all in one column was too full).
 */
export function BenchBubble({
  name,
  text,
  brief = null,
  change = null,
  ladder = null,
  tail = true,
}: {
  name: string | null;
  text: string;
  /** What a thing with steps does, in one line over its steps. Without steps, the bubble shows only `text`. */
  brief?: string | null;
  /** What the next step of the thing changes: the bubble shows it in place of the text. */
  change?: StepChange | null;
  /** A thing with a ladder of steps: the bubble shows all of them in place of the text. */
  ladder?: { values: readonly string[]; steps: Steps } | null;
  /** False in the gear: nobody speaks there, and the things that Seven wears lie where the tail would be. */
  tail?: boolean;
}) {
  const steps =
    ladder !== null ? (
      <StepLadder {...ladder} />
    ) : change !== null ? (
      <ChangeLines change={change} />
    ) : null;
  const title = name !== null && (
    <span
      className={cn(
        ACTION_FONT,
        "-skew-x-6 text-[#a5482a] italic",
        steps === null ? "text-[1.6cqw] leading-tight" : "mb-[0.5cqw] text-[1.5cqw] leading-none",
      )}
    >
      {name}
    </span>
  );
  return (
    <div className="absolute top-[0.8cqw] right-[20cqw] h-[10.1cqw] w-[33cqw]">
      <div className="flex size-full items-center rounded-[1.8cqw] border-[0.22cqw] border-[#1a0a08] bg-[#fdf6e3] text-[1.25cqw] leading-snug font-bold text-[#2a1405] shadow-[0_0.3cqw_0.8cqw_rgb(0_0_0/0.5)]">
        {steps === null ? (
          <p className="flex flex-col px-[1.5cqw]">
            {title}
            <span className={cn(text.length > LONG_TEXT && "text-[1.06cqw]")}>
              <PercentText text={text} tone="light" />
            </span>
          </p>
        ) : (
          <>
            <p className="flex w-[12.4cqw] shrink-0 flex-col pr-[0.8cqw] pl-[1.4cqw]">
              {title}
              <span className="text-[1.08cqw] leading-tight">{brief}</span>
            </p>
            <div className="mr-[0.7cqw] flex h-[8.4cqw] min-w-0 flex-1 flex-col justify-center rounded-[1.2cqw] bg-[#f1e2bd] px-[0.9cqw]">
              {steps}
            </div>
          </>
        )}
      </div>
      {tail && (
        // 10 units are 1 cqw. The fill covers the line of the bubble where the tail starts.
        <svg
          aria-hidden="true"
          viewBox="0 0 80 70"
          className="pointer-events-none absolute top-[5.8cqw] left-[31cqw] h-[7cqw] w-[8cqw]"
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
