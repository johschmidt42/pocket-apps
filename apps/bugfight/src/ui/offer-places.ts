import type { WorkbenchItem } from "../render/workbench-view.ts";

/**
 * The place of each thing of the workbench (`WORKBENCH_PLACES`) as classes: its middle in percent of the field, and
 * the size of its button (1.3 times the thing), and if its tag hangs over it (a thing near the bottom edge: under it,
 * its tag with its text did not fit). The classes are written out (Tailwind needs whole class names); a
 * test checks them against the places.
 */
export const OFFER_PLACES: Record<
  WorkbenchItem,
  { place: string; size: string; tagAbove: boolean }
> = {
  strength: { place: "left-[15.0%] top-[28.89%]", size: "size-[9.75cqw]", tagAbove: false },
  magazine: { place: "left-[13.75%] top-[66.67%]", size: "size-[10.56cqw]", tagAbove: false },
  spot: { place: "left-[66.88%] top-[78.89%]", size: "size-[8.53cqw]", tagAbove: true },
};
