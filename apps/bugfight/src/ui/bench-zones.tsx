import { cn } from "@pocket-apps/ui/lib/utils";
import type { WorkbenchItem } from "../content/workshop.ts";
import { matsOf, type BenchLayout, type BenchZone } from "../render/bench-places.ts";
import { useTexts } from "./texts.ts";

/** The place of the name of each zone: over its mat (`matsOf()`), at the left. */
const PLACES: Record<BenchLayout, Record<BenchZone, string>> = {
  shop: {
    weapon: "top-[20.6%] left-[2%]",
    special: "top-[20.6%] left-[52.5%]",
    talisman: "top-[68.8%] left-[66%]",
  },
  gear: {
    weapon: "top-[20.6%] left-[2%]",
    special: "top-[20.6%] left-[52.5%]",
    talisman: "top-[44.6%] left-[76%]",
  },
};

/** The names of the zones of the workbench: each one stands as a sewn label at the top edge of its mat. */
export function BenchZones({
  items,
  layout,
}: {
  items: readonly WorkbenchItem[];
  layout: BenchLayout;
}) {
  const texts = useTexts();
  return matsOf(items, layout).map(({ zone }) => (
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
