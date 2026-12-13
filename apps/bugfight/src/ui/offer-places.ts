import type { BenchPlace } from "../render/bench-places.ts";

/**
 * Each place of the workbench (`BENCH_PLACES`) as classes: its middle in percent of the field, and the size of its button
 * (1.2 times the thing). The classes are written out (Tailwind needs whole class names); a test checks them against the
 * places.
 */
export const OFFER_PLACES: Record<BenchPlace, { place: string; size: string }> = {
  a1: { place: "left-[6.88%] top-[33.33%]", size: "size-[6.90cqw]" },
  b1: { place: "left-[18.75%] top-[33.33%]", size: "size-[6.90cqw]" },
  a2: { place: "left-[6.88%] top-[57.22%]", size: "size-[6.90cqw]" },
  b2: { place: "left-[18.75%] top-[57.22%]", size: "size-[6.90cqw]" },
  a3: { place: "left-[6.88%] top-[81.33%]", size: "size-[6.90cqw]" },
  b3: { place: "left-[18.75%] top-[81.33%]", size: "size-[6.90cqw]" },
  c1: { place: "left-[57.50%] top-[33.33%]", size: "size-[6.90cqw]" },
  d1: { place: "left-[69.38%] top-[33.33%]", size: "size-[6.90cqw]" },
  c2: { place: "left-[57.50%] top-[57.22%]", size: "size-[6.90cqw]" },
  d2: { place: "left-[69.38%] top-[57.22%]", size: "size-[6.90cqw]" },
  e2: { place: "left-[81.25%] top-[57.22%]", size: "size-[6.90cqw]" },
  f2: { place: "left-[93.13%] top-[57.22%]", size: "size-[6.90cqw]" },
  c3: { place: "left-[57.50%] top-[81.33%]", size: "size-[6.90cqw]" },
  d3: { place: "left-[69.38%] top-[81.33%]", size: "size-[6.90cqw]" },
  e3: { place: "left-[81.25%] top-[81.33%]", size: "size-[6.90cqw]" },
  f3: { place: "left-[93.13%] top-[81.33%]", size: "size-[6.90cqw]" },
  left: { place: "left-[18.75%] top-[37.78%]", size: "size-[14.25cqw]" },
  right: { place: "left-[52.50%] top-[37.78%]", size: "size-[14.25cqw]" },
  spot: { place: "left-[82.00%] top-[83.33%]", size: "size-[6.90cqw]" },
};
