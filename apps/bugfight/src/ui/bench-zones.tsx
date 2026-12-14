import { cn } from "@pocket-apps/ui/lib/utils";
import type { WorkbenchItem } from "../content/workshop.ts";
import { placed, zoneOf, type ZoneLayout, type BenchZone } from "../render/bench-places.ts";
import { useTexts } from "./texts.ts";

/**
 * The place of the name of each zone: over its mat (`matsOf()`), at the left. The tags of the special weapon hang over the
 * top edge of the mat of the talismans in the workshop: there the name stands upright at the left edge.
 */
const PLACES: Record<ZoneLayout, Record<BenchZone, string>> = {
  shop: {
    weapon: "top-[20.6%] left-[2%]",
    special: "top-[20.6%] left-[52.5%]",
    talisman: "top-[76.5%] left-[50.6%] rotate-180 [writing-mode:vertical-rl]",
  },
  full: {
    weapon: "top-[20.6%] left-[2%]",
    special: "top-[20.6%] left-[52.5%]",
    talisman: "top-[76.5%] left-[50.6%] rotate-180 [writing-mode:vertical-rl]",
  },
  coated: {
    weapon: "top-[20.6%] left-[2%]",
    special: "top-[20.6%] left-[52.5%]",
    talisman: "top-[76.5%] left-[50.6%] rotate-180 [writing-mode:vertical-rl]",
  },
  topped: {
    weapon: "top-[19.9%] left-[2%]",
    special: "top-[19.9%] left-[52.5%]",
    talisman: "top-[64.5%] left-[50.6%] rotate-180 [writing-mode:vertical-rl]",
  },
  gear: {
    weapon: "top-[28.8%] left-[1.6%]",
    special: "top-[19.7%] left-[42%]",
    talisman: "top-[55%] left-[39.4%] rotate-180 [writing-mode:vertical-rl]",
  },
};

const ZONES: readonly BenchZone[] = ["weapon", "special", "talisman"];

/** The names of the zones of the workbench: each one stands as a sewn label at the top edge of its mat. */
export function BenchZones({
  items,
  layout,
}: {
  items: readonly WorkbenchItem[];
  layout: ZoneLayout;
}) {
  const texts = useTexts();
  const zones = new Set(placed(items, layout).map(({ item }) => zoneOf(item)));
  return ZONES.filter((zone) => zones.has(zone)).map((zone) => (
    <h3
      key={zone}
      className={cn(
        "absolute rounded-[0.3cqw] bg-[#e8d6ad] px-[0.8cqw] py-[0.15cqw] text-[1.05cqw] font-bold tracking-[0.18em] text-[#3a2410] uppercase shadow-[0_0.15cqw_0.3cqw_rgb(0_0_0/0.5)]",
        PLACES[layout][zone],
      )}
    >
      {texts.benchZones[zone]}
    </h3>
  ));
}
