// The frames of the painted parts of the Fog Crow (`models/fogcrow.ts`), in units of the figure (4 field units): the figure
// and its painter (`render/fogcrow-painter.ts`) read the same numbers. Each picture has its joint at (`jointX`, `jointY`)
// from its middle. The head of the figure points to -y. A left part is the mirror picture of the right one.

export type CrowFrame = { width: number; height: number; jointX: number; jointY: number };

export const CROW_FRAMES = {
  /** The tail: its joint is at its front end. */
  tail: { width: 72, height: 96, jointX: 0, jointY: -42 },
  /** A folded wing, with its joint at the shoulder. */
  wing: { width: 72, height: 136, jointX: -14, jointY: -46 },
  /** The inner half of an open wing, and its outer half with the long single feathers. */
  arm: { width: 84, height: 92, jointX: -34, jointY: -18 },
  hand: { width: 132, height: 128, jointX: -56, jointY: -16 },
  /** Her gray back with her neck. */
  back: { width: 88, height: 124, jointX: 0, jointY: 8 },
  /** The ruffled, bare place at her neck. */
  bare: { width: 50, height: 42, jointX: 0, jointY: 0 },
  /** Her head from above, with her beak, and her head from the side (without her beak). The joint is its middle. */
  top: { width: 58, height: 84, jointX: 0, jointY: 17 },
  side: { width: 62, height: 62, jointX: 0, jointY: 0 },
  /** Her iris, and the feathered lid that hangs over it: the joint is the middle of the eye. */
  iris: { width: 16, height: 16, jointX: 0, jointY: 0 },
  lid: { width: 36, height: 40, jointX: 4, jointY: 0 },
  /** The upper and the lower half of her beak from the side: the joint is at the corner of her mouth. */
  upper: { width: 26, height: 44, jointX: 0, jointY: 18 },
  lower: { width: 24, height: 38, jointX: 0, jointY: 15 },
  /** Her shiny things: all have the same frame. */
  thing: { width: 26, height: 26, jointX: 0, jointY: 0 },
} satisfies Record<string, CrowFrame>;
