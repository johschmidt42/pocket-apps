import { Button } from "@pocket-apps/ui/components/button";
import { cn } from "@pocket-apps/ui/lib/utils";
import { ArrowLeftRight, Plus } from "lucide-react";
import { baseOf, FORKS, type ForkId, type ForkWay } from "../content/forks.ts";
import type { WorkbenchItem } from "../content/workshop.ts";
import type { CampaignProgress } from "../schema.ts";
import type { ZoneLayout } from "../render/bench-places.ts";
import { ACTION_FONT } from "./action-font.ts";
import { useTexts } from "./texts.ts";
import { useUiSound } from "./ui-sound.ts";

/**
 * The two ways of a fork side by side on the bench: Seven uses only one of them at a time. `patch` is the place of the leather
 * under them, `coin` the place and the size of the coin between them. A fork on top of another one (the coating) has a `plus`
 * to it.
 */
type WayPair = {
  fork: ForkId;
  ways: readonly ForkWay[];
  patch: string;
  coin: string;
  plus?: string;
};
type PairPlace = Omit<WayPair, "fork" | "ways">;

const BIG_COIN = "size-[3.9cqw] text-[1.15cqw]";
const MIDDLE_COIN = "size-[3cqw] text-[0.95cqw]";
const SMALL_COIN = "size-[2.5cqw] text-[0.85cqw]";
/** The patch under a pair in each layout, without its place. */
const BIG_PATCH = "h-[12.7cqw] w-[23.6cqw] -translate-y-[3.4cqw]";
const MIDDLE_PATCH = "h-[12.7cqw] w-[20.2cqw] -translate-y-[3.4cqw]";
const SMALL_PATCH = "h-[10.4cqw] w-[17.6cqw] -translate-y-[3.8cqw]";

/** The place of each pair in each layout: its middle, as in `OFFER_PLACES`. */
const PAIRS: Record<ZoneLayout, Partial<Record<ForkId, PairPlace>>> = {
  shop: {
    stones: pair("top-[57.22%] left-[12.8%]", BIG_PATCH, BIG_COIN),
    barrel: pair("top-[81.33%] left-[12.8%]", BIG_PATCH, BIG_COIN),
  },
  full: {
    stones: pair("top-[33.33%] left-[12.8%]", BIG_PATCH, BIG_COIN),
    barrel: pair("top-[57.22%] left-[12.8%]", BIG_PATCH, BIG_COIN),
    drum: pair("top-[81.33%] left-[12.8%]", BIG_PATCH, BIG_COIN),
  },
  coated: {
    stones: pair("top-[33.33%] left-[11.41%]", MIDDLE_PATCH, MIDDLE_COIN),
    coating: {
      ...pair("top-[33.33%] left-[33.59%]", MIDDLE_PATCH, MIDDLE_COIN),
      plus: "top-[33.33%] left-[22.5%] size-[3.4cqw]",
    },
    barrel: pair("top-[57.22%] left-[11.41%]", MIDDLE_PATCH, MIDDLE_COIN),
    drum: pair("top-[57.22%] left-[33.59%]", MIDDLE_PATCH, MIDDLE_COIN),
  },
  gear: {
    stones: pair("top-[51.89%] left-[10.44%]", SMALL_PATCH, SMALL_COIN),
    coating: {
      ...pair("top-[51.89%] left-[28.69%]", SMALL_PATCH, SMALL_COIN),
      plus: "top-[51.89%] left-[19.56%] size-[2.7cqw]",
    },
    barrel: pair("top-[72.67%] left-[10.44%]", SMALL_PATCH, SMALL_COIN),
    drum: pair("top-[72.67%] left-[28.69%]", SMALL_PATCH, SMALL_COIN),
  },
};

function pair(place: string, patch: string, coin: string): PairPlace {
  return { patch: cn(place, patch), coin: cn(place, coin) };
}

/** The pairs on the bench now. In the gear, a way can lie there without the other one: then it is no pair. */
function pairsOf(items: readonly WorkbenchItem[], layout: ZoneLayout): WayPair[] {
  return FORKS.flatMap((fork) => {
    const at = PAIRS[layout][fork.id];
    if (at === undefined || !fork.ways.every((way) => items.includes(way))) return [];
    return [{ fork: fork.id, ways: fork.ways, ...at }];
  });
}

/** The "+" between two layers of the same part, as soon as a way of each one lies on the bench. */
function plusesOf(items: readonly WorkbenchItem[], layout: ZoneLayout): string[] {
  return FORKS.flatMap((fork) => {
    const under = baseOf(fork);
    const plus = PAIRS[layout][fork.id]?.plus;
    const lies = ({ ways }: { ways: readonly ForkWay[] }) =>
      ways.some((way) => items.includes(way));
    return under === null || plus === undefined || !lies(fork) || !lies(under) ? [] : [plus];
  });
}

/**
 * A patch of leather under the two ways of a fork: they belong together. It lies under the tags. The patch of the coating has
 * a sewn label: it comes on top of the stones.
 */
export function WayPatches({
  items,
  layout,
}: {
  items: readonly WorkbenchItem[];
  layout: ZoneLayout;
}) {
  const texts = useTexts();
  return pairsOf(items, layout).map(({ fork, patch, plus }) => (
    <div
      key={fork}
      className={cn(
        "pointer-events-none absolute -translate-x-1/2 rounded-[0.9cqw] border-[0.16cqw] border-dashed border-[#ffd98a]/55 bg-[#f3dfae]/12",
        patch,
      )}
    >
      {plus !== undefined && (
        <p className="absolute -top-[1.1cqw] right-[0.8cqw] rounded-[0.3cqw] bg-[#ffd25a] px-[0.8cqw] py-[0.1cqw] text-[1.05cqw] font-bold text-[#2a1405] shadow-[0_0.15cqw_0.3cqw_rgb(0_0_0/0.5)]">
          {texts.onTop}
        </p>
      )}
    </div>
  ));
}

const COIN =
  "absolute z-10 grid -translate-1/2 place-items-center rounded-full border-[0.22cqw] border-[#1a0d06] bg-[#ffd25a] p-0 text-[#2a1405] italic shadow-[0_0.25cqw_0.5cqw_rgb(0_0_0/0.6)]";

/**
 * The coin between the two ways of a fork (the user, 2026-12-13: it was not clear that Seven cannot use both at the same
 * time): "or". As soon as he owns both, the coin is a button that changes to the other one. A light "+" stands between the
 * stones and their coating: he uses one of each (the user, 2026-12-14).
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
  const pluses = plusesOf(items, layout).map((place) => (
    <span
      key={place}
      aria-hidden="true"
      className={cn(COIN, "pointer-events-none bg-[#9fe07a]", place)}
    >
      <Plus className="size-[1.9cqw] stroke-[3.5]" />
    </span>
  ));
  const coins = pairsOf(items, layout).map(({ fork, ways, coin }) => {
    const owns = (way: ForkWay) => (progress.ways[way] ?? 0) > 0;
    const uses = (way: ForkWay) => Object.values(progress.forks).includes(way);
    const other = ways.every(owns) ? ways.find((way) => !uses(way)) : undefined;
    const look = cn(ACTION_FONT, COIN, coin);
    return other === undefined ? (
      <span key={fork} aria-hidden="true" className={cn(look, "pointer-events-none")}>
        {texts.forkOr}
      </span>
    ) : (
      <Button
        key={fork}
        aria-label={texts.swapWay(texts.itemNames[other])}
        className={cn(look, "hover:bg-[#ffe694]")}
        onClick={() => {
          play("talismanWorn");
          onWear(other);
        }}
      >
        <ArrowLeftRight
          aria-hidden="true"
          className={layout === "gear" ? "size-[1.3cqw]" : "size-[1.9cqw]"}
        />
      </Button>
    );
  });
  return [...coins, ...pluses];
}
