// The frames of the painted pictures of the Drillmaster (`models/drillmaster.ts`), in units of the figure: the figure and
// its painter (`render/drillmaster-painter.ts`) read the same numbers. In the frame of a wing, `x` goes along it from its
// root, and `y` goes back, to the tail.

/** The area of the picture of a wing in its frame. */
export type DrillWingFrame = { from: number; to: number; front: number; back: number };

export const DRILL_FORE: DrillWingFrame = { from: -2, to: 45, front: -5, back: 12 };
export const DRILL_HIND: DrillWingFrame = { from: -2, to: 31, front: -4, back: 10 };

/** The size of the picture of a wing, and the place of its middle in the frame. */
export function drillWingPicture({ from, to, front, back }: DrillWingFrame) {
  return {
    width: to - from,
    height: back - front,
    middleAlong: (from + to) / 2,
    middleBehind: (front + back) / 2,
  };
}

/** The painted skin of his body: his furry back with the dust, his long tube with its bands, and his helmet of nutshell. */
export const DRILL_BACK = { width: 27, height: 26 };
export const DRILL_TUBE = { width: 22, height: 37 };
export const DRILL_HELMET = { width: 21, height: 16 };
