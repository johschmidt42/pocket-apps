import { cn } from "@pocket-apps/ui/lib/utils";
import type { WorkbenchItem } from "../content/workshop.ts";
import { plusAt, type BenchPlace, type ZoneLayout } from "../render/bench-places.ts";
import { ACTION_FONT } from "./action-font.ts";
import { useTexts } from "./texts.ts";

/** The middle between the strength and the magazine, for each place of the strength. */
const PLACES: Partial<Record<BenchPlace, string>> = {
  a1: "top-[33.33%] left-[12.81%]",
  m1: "top-[62.22%] left-[37.97%]",
  x1: "top-[81.33%] left-[11.56%]",
  n3: "top-[73.00%] left-[33.59%]",
};

/**
 * The sign between the strength and the magazine (the user, 2026-12-14: they looked like one more choice between two things): a green
 * "+" and the words "Both work". The two ways of a fork have a golden "or" there. It is only a sign: a click goes through it.
 */
export function BothMark({
  items,
  layout,
}: {
  items: readonly WorkbenchItem[];
  layout: ZoneLayout;
}) {
  const texts = useTexts();
  const place = plusAt(items, layout);
  const at = place === null ? undefined : PLACES[place];
  if (at === undefined) return null;
  return (
    <div
      className={cn(
        "pointer-events-none absolute z-10 flex w-[4.4cqw] -translate-x-1/2 -translate-y-[2.6cqw] flex-col items-center gap-[0.25cqw]",
        at,
      )}
    >
      <span
        aria-hidden="true"
        className={cn(
          ACTION_FONT,
          "grid size-[2.6cqw] place-items-center rounded-full border-[0.22cqw] border-[#0d2409] bg-[#8fd35a] text-[2cqw] leading-none text-[#0d2409] shadow-[0_0.25cqw_0.5cqw_rgb(0_0_0/0.6)]",
        )}
      >
        +
      </span>
      <p className="text-center text-[0.9cqw] leading-[1.05] font-bold text-[#d6f5bd] [text-shadow:0_0.1cqw_0.3cqw_rgb(0_0_0/0.9)]">
        {texts.bothWork}
      </p>
    </div>
  );
}
