// The frames of the painted wings of the Black Biker (`models/blackbiker.ts`), in units of the figure: the figure and its
// painter (`render/blackbiker-painter.ts`) read the same numbers. In the frame of a wing, `x` goes along it from its root,
// and `y` goes back, to the abdomen.

/** The area of the picture of a wing in its frame. */
export type BikerWingFrame = { from: number; to: number; front: number; back: number };

export const BIKER_FORE: BikerWingFrame = { from: -2, to: 48, front: -5, back: 16 };
export const BIKER_HIND: BikerWingFrame = { from: -2, to: 32, front: -4, back: 13 };

/** The size of the picture of a wing, and the place of its middle in the frame. */
export function bikerWingPicture({ from, to, front, back }: BikerWingFrame) {
  return {
    width: to - from,
    height: back - front,
    middleAlong: (from + to) / 2,
    middleBehind: (front + back) / 2,
  };
}

/** The painted skin of its body: the fur of its back with the harness, its lacquered abdomen, and its bald forehead. */
export const BIKER_BACK = { width: 38, height: 37 };
export const BIKER_TANK = { width: 34, height: 40 };
export const BIKER_FOREHEAD = { width: 21, height: 14 };

/** One half of the post of the fence, and a hole in it. In field units: the figure of the post has the size 1. */
export const POST_PICTURE = { half: 282, high: 150 };
export const HOLE_PICTURE = { width: 76, height: 76 };
