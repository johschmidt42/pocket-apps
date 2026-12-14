import { Button } from "@pocket-apps/ui/components/button";
import { cn } from "@pocket-apps/ui/lib/utils";
import { ArrowLeftRight } from "lucide-react";
import { FORKS, isWayOfPart, type ForkWay } from "../content/forks.ts";
import type { WorkbenchItem } from "../content/workshop.ts";
import type { CampaignProgress } from "../schema.ts";
import { placed, type BenchPlace, type ZoneLayout } from "../render/bench-places.ts";
import { ACTION_FONT } from "./action-font.ts";
import { useTexts } from "./texts.ts";
import { useUiSound } from "./ui-sound.ts";

/**
 * A group of ways of which Seven uses only one at a time, side by side on the bench: the two ways of a fork, or all his
 * kinds of stones in his gear. `patch` is the place of the leather under them, `coins` are the places between them, `coin` is the size of a
 * coin.
 */
type WayGroup = {
  key: string;
  ways: readonly ForkWay[];
  patch: string;
  coins: readonly string[];
  coin: string;
};

/** The height of the middle of each row of a workshop, as in `OFFER_PLACES`. */
const ROWS: Partial<Record<BenchPlace, string>> = {
  a1: "top-[33.33%]",
  a2: "top-[57.22%]",
  a3: "top-[81.33%]",
};
const BIG_COIN = "size-[3.9cqw] text-[1.15cqw]";
const SMALL_COIN = "size-[2.5cqw] text-[0.85cqw]";
/** The size of a patch under two things in the gear. */
const GEAR_PATCH = "h-[10.4cqw] -translate-y-[3.8cqw]";

/** The patch under two, three or four kinds of stones in the gear. */
const STONE_PATCHES: Record<number, string> = {
  2: "top-[51.89%] left-[10.44%] w-[17.6cqw]",
  3: "top-[51.89%] left-[15.00%] w-[26.8cqw]",
  4: "top-[51.89%] left-[19.56%] w-[35.9cqw]",
};
/** The places between the kinds of stones in the gear. */
const STONE_GAPS = [
  "top-[51.89%] left-[10.44%]",
  "top-[51.89%] left-[19.56%]",
  "top-[51.89%] left-[28.69%]",
] as const;

/** The groups in a workshop: each fork with both its ways on the bench. */
function shopGroups(items: readonly WorkbenchItem[], layout: ZoneLayout): WayGroup[] {
  const things = placed(items, layout);
  return FORKS.flatMap((fork) => {
    const [first, second] = fork.ways.map((way) => things.find(({ item }) => item === way));
    const row = first === undefined || second === undefined ? undefined : ROWS[first.place];
    if (row === undefined) return [];
    return [
      {
        key: fork.id,
        ways: fork.ways,
        patch: cn("left-[12.8%] h-[12.7cqw] w-[23.6cqw] -translate-y-[3.4cqw]", row),
        coins: [cn("left-[12.8%]", row)],
        coin: BIG_COIN,
      },
    ];
  });
}

/** The groups in the gear: all his kinds of stones in one row, and the pairs of the barrel and of the drum under it. */
function gearGroups(items: readonly WorkbenchItem[]): WayGroup[] {
  const pairs = (["barrel", "drum"] as const).map((part) => {
    const place = part === "barrel" ? "top-[72.67%] left-[10.44%]" : "top-[72.67%] left-[28.69%]";
    return { key: part, part, patch: cn(GEAR_PATCH, "w-[17.6cqw]", place), coins: [place] };
  });
  const stones = items.filter((item) => isWayOfPart(item, "core"));
  const row = {
    key: "core",
    part: "core" as const,
    patch: cn(GEAR_PATCH, STONE_PATCHES[stones.length]),
    coins: STONE_GAPS.slice(0, Math.max(stones.length - 1, 0)),
  };
  return [row, ...pairs].flatMap(({ key, part, patch, coins }) => {
    const ways = items.filter((item) => isWayOfPart(item, part));
    return ways.length < 2 ? [] : [{ key, ways, patch, coins, coin: SMALL_COIN }];
  });
}

const groupsOf = (items: readonly WorkbenchItem[], layout: ZoneLayout): WayGroup[] =>
  layout === "gear" ? gearGroups(items) : shopGroups(items, layout);

/**
 * A patch of leather under the ways of which Seven uses one: they belong together. It lies under the tags. With more than
 * two of them, a sewn label says it too.
 */
export function WayPatches({
  items,
  layout,
}: {
  items: readonly WorkbenchItem[];
  layout: ZoneLayout;
}) {
  const texts = useTexts();
  return groupsOf(items, layout).map(({ key, ways, patch }) => (
    <div
      key={key}
      className={cn(
        "pointer-events-none absolute -translate-x-1/2 rounded-[0.9cqw] border-[0.16cqw] border-dashed border-[#ffd98a]/55 bg-[#f3dfae]/12",
        patch,
      )}
    >
      {ways.length > 2 && (
        <p className="absolute -top-[1.1cqw] right-[0.8cqw] rounded-[0.3cqw] bg-[#ffd25a] px-[0.8cqw] py-[0.1cqw] text-[1.05cqw] font-bold text-[#2a1405] shadow-[0_0.15cqw_0.3cqw_rgb(0_0_0/0.5)]">
          {texts.onlyOne}
        </p>
      )}
    </div>
  ));
}

/**
 * The coin between two ways of a group (the user, 2026-12-13: it was not clear that Seven cannot use both at the same
 * time): "or". As soon as he owns both ways of a pair, the coin is a button that changes to the other one. Between more
 * than two kinds of stones, it stays "or": a click on the stones themselves changes to them.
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
  return groupsOf(items, layout).flatMap(({ key, ways, coins, coin }) => {
    const owns = (way: ForkWay) => (progress.ways[way] ?? 0) > 0;
    const uses = (way: ForkWay) => Object.values(progress.forks).includes(way);
    const other =
      ways.length === 2 && ways.every(owns) ? ways.find((way) => !uses(way)) : undefined;
    return coins.map((at) => {
      const place = cn(
        ACTION_FONT,
        "absolute z-10 grid -translate-1/2 place-items-center rounded-full border-[0.22cqw] border-[#1a0d06] bg-[#ffd25a] p-0 text-[#2a1405] italic shadow-[0_0.25cqw_0.5cqw_rgb(0_0_0/0.6)]",
        coin,
        at,
      );
      return other === undefined ? (
        <span key={`${key} ${at}`} aria-hidden="true" className={cn(place, "pointer-events-none")}>
          {texts.forkOr}
        </span>
      ) : (
        <Button
          key={`${key} ${at}`}
          aria-label={texts.swapWay(texts.itemNames[other])}
          className={cn(place, "hover:bg-[#ffe694]")}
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
  });
}
