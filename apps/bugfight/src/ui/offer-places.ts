import type { WorkbenchPlace } from "../render/workbench-view.ts";

/**
 * Each place of the workbench (`WORKBENCH_PLACES`) as classes: its middle in percent of the field, and
 * the size of its button (1.3 times the thing), and if its tag hangs over it (a thing near the bottom edge: under it,
 * its tag with its text did not fit). The classes are written out (Tailwind needs whole class names); a
 * test checks them against the places.
 */
export const OFFER_PLACES: Record<
  WorkbenchPlace,
  { place: string; size: string; tagAbove: boolean }
> = {
  top: { place: "left-[15.0%] top-[28.89%]", size: "size-[9.75cqw]", tagAbove: false },
  bottom: { place: "left-[13.75%] top-[66.67%]", size: "size-[10.56cqw]", tagAbove: false },
  spot: { place: "left-[66.88%] top-[78.89%]", size: "size-[8.53cqw]", tagAbove: true },
  swap: { place: "left-[65.63%] top-[27.78%]", size: "size-[8.94cqw]", tagAbove: false },
  barrelSwap: { place: "left-[28.12%] top-[43.33%]", size: "size-[8.94cqw]", tagAbove: false },
};
