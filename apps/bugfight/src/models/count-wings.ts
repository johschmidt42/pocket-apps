import type { PictureName } from "./model.ts";

// The painted parts of the Count (`count.ts`, `render/count-painter.ts`) and of his guests: their frames in the units of the
// figure. A frame has its joint at (0, 0): `x` goes out from the body, `y` goes to the back (up on the screen). The left
// part is the mirror picture of the right one.

/** The picture of a part goes from (`left`, `low`) to (`right`, `high`), measured from its joint. */
export type CountFrame = { left: number; right: number; low: number; high: number };

/**
 * A wing of a bat has two parts. The arm: from the shoulder to the wrist, with the skin back to the foot. The hand: from the
 * wrist out to the tip, with its long fingers. The hand folds back at the wrist.
 */
export const COUNT_ARM: CountFrame = { left: -8, right: 64, low: -18, high: 50 };
export const COUNT_HAND: CountFrame = { left: -7, right: 67, low: -13, high: 51 };
/** The wrist, from the shoulder. */
export const COUNT_WRIST = { x: 53, y: -9 };
/** One half of the closed cape. The two halves lie over each other in the middle. */
export const COUNT_WRAP: CountFrame = { left: -12, right: 29, low: -31, high: 48 };
export const COUNT_EAR: CountFrame = { left: -10, right: 13, low: -4, high: 31 };
export const COUNT_BACK: CountFrame = { left: -25, right: 25, low: -25, high: 33 };
export const COUNT_FACE: CountFrame = { left: -18, right: 18, low: -19, high: 17 };
export const COUNTBAT_WING: CountFrame = { left: -2, right: 29, low: -9, high: 17 };
export const COUNTMOTH_WING: CountFrame = { left: -2, right: 24, low: -12, high: 20 };

/** The size of the picture of a part, and the place of its middle from its joint. */
export function countPicture({ left, right, low, high }: CountFrame): {
  width: number;
  height: number;
  x: number;
  y: number;
} {
  return { width: right - left, height: high - low, x: (left + right) / 2, y: (low + high) / 2 };
}

export type CountSide = "right" | "left";
/** The two sides of his wings: the dusky back, and the wine red inside of his cape. */
export type CountLining = "back" | "cape";

/** The name of the picture of a part of a wing. A torn one is of phase 3. */
export function countWingPicture(
  part: "arm" | "hand",
  lining: CountLining,
  torn: boolean,
  side: CountSide,
): PictureName {
  return `count-${part}-${lining}-${torn ? "torn" : "whole"}-${side}`;
}
