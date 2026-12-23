import { cn } from "@pocket-apps/ui/lib/utils";
import type { WorkbenchItem } from "../content/workshop.ts";
import {
  BENCH_ZONES,
  placed,
  zoneOf,
  type ZoneLayout,
  type BenchZone,
} from "../render/bench-places.ts";
import { useTexts } from "./texts.ts";

/**
 * The place of the name of each zone: over its mat (`matsOf()`), at the left. Where the tags of the row before hang over the
 * top edge of a mat, the name stands upright at its left edge. On a page of a workshop, the tab is the name:
 * only the label of the talismans stays, to say how many of them Seven can wear at a time.
 */
const PLACES: Record<ZoneLayout, Partial<Record<BenchZone, string>>> = {
  shop: {
    weapon: "top-[19.7%] left-[2%]",
    basics: "top-[51.4%] left-[2%]",
    special: "top-[19.7%] left-[52.5%]",
    talisman: "top-[51.4%] left-[52.5%]",
  },
  spitter: {},
  basics: {},
  specials: {},
  talismans: { talisman: "top-[25%] right-[18%]" },
  colors: {},
  gear: {
    weapon: "top-[28.8%] left-[1.6%]",
    special: "top-[19.7%] left-[42%]",
    talisman: "top-[55%] left-[39.4%] rotate-180 [writing-mode:vertical-rl]",
  },
};

/** The sign of the special weapons in the gear when they lie in two rows. */
const HIGH_SIGN = "top-[2.3%] left-[42%]";

/** The names of the zones of the workbench: each one stands as a sewn label at the top edge of its mat. */
export function BenchZones({
  items,
  layout,
  talismanPlaces,
}: {
  items: readonly WorkbenchItem[];
  layout: ZoneLayout;
  /** The talismans that Seven can wear at a time: the name of their mat says it. */
  talismanPlaces: number;
}) {
  const texts = useTexts();
  const things = placed(items, layout);
  const zones = new Set(things.map(({ item }) => zoneOf(item)));
  const twoRows = things.some(({ place }) => place === "r1");
  return BENCH_ZONES.filter((zone) => zones.has(zone) && PLACES[layout][zone] !== undefined).map(
    (zone) => (
      <h3
        key={zone}
        className={cn(
          "absolute rounded-[0.3cqw] bg-[#e8d6ad] px-[0.8cqw] py-[0.15cqw] text-[1.05cqw] font-bold tracking-[0.18em] text-[#3a2410] uppercase shadow-[0_0.15cqw_0.3cqw_rgb(0_0_0/0.5)]",
          zone === "special" && twoRows ? HIGH_SIGN : PLACES[layout][zone],
        )}
      >
        <span className={cn(layout === "talismans" && "sr-only")}>{texts.benchZones[zone]}</span>
        {zone === "talisman" && " "}
        {/* The space keeps the two parts apart for a screen reader. */}
        {zone === "talisman" && " "}
        {zone === "talisman" && (
          <span
            className={cn(
              "tracking-normal text-[#8a3412] normal-case",
              layout !== "talismans" && "ml-[0.6cqw]",
            )}
          >
            {texts.talismanLimit(talismanPlaces)}
          </span>
        )}
      </h3>
    ),
  );
}
