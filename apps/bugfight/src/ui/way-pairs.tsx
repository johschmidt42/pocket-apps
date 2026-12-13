import { Button } from "@pocket-apps/ui/components/button";
import { cn } from "@pocket-apps/ui/lib/utils";
import { ArrowLeftRight } from "lucide-react";
import { FORKS, wayAt, type Fork, type ForkWay } from "../content/forks.ts";
import type { WorkbenchItem } from "../content/workshop.ts";
import type { CampaignProgress } from "../schema.ts";
import { placed, type BenchPlace, type ZoneLayout } from "../render/bench-places.ts";
import { ACTION_FONT } from "./action-font.ts";
import { useTexts } from "./texts.ts";
import { useUiSound } from "./ui-sound.ts";

/** The height of the middle of each row of the bench, as in `OFFER_PLACES`. */
const ROWS: Partial<Record<BenchPlace, string>> = {
  a1: "top-[33.33%]",
  a2: "top-[57.22%]",
  a3: "top-[81.33%]",
};

/** A fork with both its ways on the bench, and the row where they lie. */
function pairsOf(items: readonly WorkbenchItem[], layout: ZoneLayout) {
  const things = placed(items, layout);
  return FORKS.flatMap((fork) => {
    const [first, second] = fork.ways.map((way) => things.find(({ item }) => item === way));
    const row = first === undefined || second === undefined ? undefined : ROWS[first.place];
    return row === undefined ? [] : [{ fork, row }];
  });
}

/** A patch of leather under the two ways of a fork: they belong together. It lies under the tags. */
export function WayPatches({
  items,
  layout,
}: {
  items: readonly WorkbenchItem[];
  layout: ZoneLayout;
}) {
  return pairsOf(items, layout).map(({ fork, row }) => (
    <div
      key={fork.part}
      aria-hidden="true"
      className={cn(
        "pointer-events-none absolute left-[12.8%] h-[12.7cqw] w-[23.6cqw] -translate-x-1/2 -translate-y-[3.4cqw] rounded-[0.9cqw] border-[0.16cqw] border-dashed border-[#ffd98a]/55 bg-[#f3dfae]/12",
        row,
      )}
    />
  ));
}

/**
 * The coin between the two ways of a fork (the user, 2026-12-13: it was not clear that Seven cannot use both at the same
 * time): "or". As soon as he owns both, the coin is a button that changes to the other one.
 */
export function WayCoins({
  items,
  layout,
  progress,
  onWear,
}: {
  items: readonly WorkbenchItem[];
  layout: ZoneLayout;
  progress: CampaignProgress;
  onWear: (way: ForkWay) => void;
}) {
  const texts = useTexts();
  const play = useUiSound();
  /** The way of this fork that Seven owns and does not use, or undefined. */
  const otherOf = (fork: Fork) =>
    fork.ways.find((way) => (progress.ways[way] ?? 0) > 0 && wayAt(progress.forks, fork) !== way);
  return pairsOf(items, layout).map(({ fork, row }) => {
    const other = otherOf(fork);
    const place = cn(
      ACTION_FONT,
      "absolute left-[12.8%] z-10 grid size-[3.9cqw] -translate-1/2 place-items-center rounded-full border-[0.22cqw] border-[#1a0d06] bg-[#ffd25a] p-0 text-[1.15cqw] text-[#2a1405] italic shadow-[0_0.25cqw_0.5cqw_rgb(0_0_0/0.6)]",
      row,
    );
    return other === undefined ? (
      <span key={fork.part} aria-hidden="true" className={cn(place, "pointer-events-none")}>
        {texts.forkOr}
      </span>
    ) : (
      <Button
        key={fork.part}
        aria-label={texts.swapWay(texts.itemNames[other])}
        className={cn(place, "hover:bg-[#ffe694]")}
        onClick={() => {
          play("talismanWorn");
          onWear(other);
        }}
      >
        <ArrowLeftRight aria-hidden="true" className="size-[1.9cqw]" />
      </Button>
    );
  });
}
