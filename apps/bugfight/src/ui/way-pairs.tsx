import { Button } from "@pocket-apps/ui/components/button";
import { cn } from "@pocket-apps/ui/lib/utils";
import { ArrowLeftRight } from "lucide-react";
import { FORKS, wayAt, type Fork, type ForkId, type ForkWay } from "../content/forks.ts";
import type { WorkbenchItem } from "../content/workshop.ts";
import type { CampaignProgress } from "../schema.ts";
import type { ZoneLayout } from "../render/bench-places.ts";
import { ACTION_FONT } from "./action-font.ts";
import { useTexts } from "./texts.ts";
import { useUiSound } from "./ui-sound.ts";

/**
 * The place of a fork on the bench: `tray` is the tray under its two ways, `coin` the place and the size of the coin
 * between them.
 */
type PairPlace = { tray: string; coin: string };

const BIG_COIN = "size-[3.9cqw] text-[1.15cqw]";
const MIDDLE_COIN = "size-[3cqw] text-[0.95cqw]";
const SMALL_COIN = "size-[2.5cqw] text-[0.85cqw]";
/** The tray under a pair in each layout, without its place. */
const BIG_TRAY = "h-[12.7cqw] w-[23.6cqw] -translate-y-[3.5cqw]";
const MIDDLE_TRAY = "h-[12.7cqw] w-[20.6cqw] -translate-y-[3.5cqw]";
const LOW_TRAY = "h-[10.8cqw] w-[20.6cqw] -translate-y-[3.5cqw]";
const SMALL_TRAY = "h-[10.4cqw] w-[17.8cqw] -translate-y-[3.8cqw]";

/** The place of each pair in each layout: its middle, as in `OFFER_PLACES`. */
const PAIRS: Record<ZoneLayout, Partial<Record<ForkId, PairPlace>>> = {
  shop: {
    stones: pair("top-[57.22%] left-[12.8%]", BIG_TRAY, BIG_COIN),
    barrel: pair("top-[81.33%] left-[12.8%]", BIG_TRAY, BIG_COIN),
  },
  full: {
    stones: pair("top-[33.33%] left-[12.8%]", BIG_TRAY, BIG_COIN),
    barrel: pair("top-[57.22%] left-[12.8%]", BIG_TRAY, BIG_COIN),
    drum: pair("top-[81.33%] left-[12.8%]", BIG_TRAY, BIG_COIN),
  },
  coated: {
    stones: pair("top-[33.33%] left-[11.41%]", MIDDLE_TRAY, MIDDLE_COIN),
    coating: pair("top-[33.33%] left-[33.59%]", MIDDLE_TRAY, MIDDLE_COIN),
    barrel: pair("top-[57.22%] left-[11.41%]", MIDDLE_TRAY, MIDDLE_COIN),
    drum: pair("top-[57.22%] left-[33.59%]", MIDDLE_TRAY, MIDDLE_COIN),
  },
  topped: {
    stones: pair("top-[31.89%] left-[11.41%]", LOW_TRAY, SMALL_COIN),
    coating: pair("top-[31.89%] left-[33.59%]", LOW_TRAY, SMALL_COIN),
    barrel: pair("top-[52.44%] left-[11.41%]", LOW_TRAY, SMALL_COIN),
    drum: pair("top-[52.44%] left-[33.59%]", LOW_TRAY, SMALL_COIN),
    top: pair("top-[73.00%] left-[11.41%]", LOW_TRAY, SMALL_COIN),
  },
  gear: {
    stones: pair("top-[40.89%] left-[10.44%]", SMALL_TRAY, SMALL_COIN),
    coating: pair("top-[40.89%] left-[28.69%]", SMALL_TRAY, SMALL_COIN),
    barrel: pair("top-[61.11%] left-[10.44%]", SMALL_TRAY, SMALL_COIN),
    drum: pair("top-[61.11%] left-[28.69%]", SMALL_TRAY, SMALL_COIN),
    top: pair("top-[81.33%] left-[10.44%]", SMALL_TRAY, SMALL_COIN),
  },
};

function pair(place: string, tray: string, coin: string): PairPlace {
  return { tray: cn(place, tray), coin: cn(place, coin) };
}

/** The forks with a way on the bench now. In the gear, a way can lie there without the other one (`both` is false). */
function pairsOf(
  items: readonly WorkbenchItem[],
  layout: ZoneLayout,
): (PairPlace & { fork: Fork; both: boolean })[] {
  return FORKS.flatMap((fork) => {
    const at = PAIRS[layout][fork.id];
    const ways: readonly ForkWay[] = fork.ways;
    const lying = ways.filter((way) => items.includes(way));
    return at === undefined || lying.length === 0 ? [] : [{ ...at, fork, both: lying.length > 1 }];
  });
}

/**
 * The tray under the two ways of a fork, with the name of the part: "Stones", "Coating", "Barrel", "Drum", "Attachment". The half with the
 * way that Seven uses now is lit with a golden frame, and the other half is dark, as at the choice of a fork (the user,
 * 2026-12-14: he did not see at a look what he had chosen, and a "+" between only two of the parts made him wonder about the
 * others). It lies under the tags.
 */
export function WayTrays({
  items,
  layout,
  progress,
}: {
  items: readonly WorkbenchItem[];
  layout: ZoneLayout;
  progress: CampaignProgress;
}) {
  const texts = useTexts();
  return pairsOf(items, layout).map(({ fork, tray }) => {
    const used = wayAt(progress.forks, fork);
    return (
      <div
        key={fork.id}
        className={cn(
          "pointer-events-none absolute flex -translate-x-1/2 gap-[0.3cqw] rounded-[1cqw] bg-[#f3dfae]/12 p-[0.3cqw] outline-[0.14cqw] outline-[#ffd98a]/45",
          tray,
        )}
      >
        {fork.ways.map((way) => (
          <span
            key={way}
            className={cn(
              "flex-1 rounded-[0.8cqw]",
              used === way &&
                "bg-[#ffd83a]/14 shadow-[0_0_1.2cqw_rgb(255_201_51/0.45)] outline-[0.26cqw] outline-[#ffc933]",
              used !== null && used !== way && items.includes(way) && "bg-black/50",
            )}
          />
        ))}
        <p
          className={cn(
            "absolute left-1/2 -translate-x-1/2 rounded-[0.3cqw] bg-[#e8d6ad] px-[0.6cqw] py-[0.05cqw] text-[0.9cqw] leading-snug font-bold tracking-[0.08em] text-[#3a2410] uppercase shadow-[0_0.15cqw_0.3cqw_rgb(0_0_0/0.5)]",
            layout === "topped" ? "-top-[0.45cqw]" : "-top-[0.75cqw]",
          )}
        >
          {texts.weaponPartNames[fork.id]}
        </p>
      </div>
    );
  });
}

const COIN =
  "absolute z-10 grid -translate-1/2 place-items-center rounded-full border-[0.22cqw] border-[#1a0d06] bg-[#ffd25a] p-0 text-[#2a1405] italic shadow-[0_0.25cqw_0.5cqw_rgb(0_0_0/0.6)]";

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
  return pairsOf(items, layout).map(({ fork, coin, both }) => {
    if (!both) return null;
    const ways: readonly ForkWay[] = fork.ways;
    const owns = (way: ForkWay) => (progress.ways[way] ?? 0) > 0;
    const used = wayAt(progress.forks, fork);
    const other = ways.every(owns) ? ways.find((way) => way !== used) : undefined;
    const look = cn(ACTION_FONT, COIN, coin);
    return other === undefined ? (
      <span key={fork.id} aria-hidden="true" className={cn(look, "pointer-events-none")}>
        {texts.forkOr}
      </span>
    ) : (
      <Button
        key={fork.id}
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
}
