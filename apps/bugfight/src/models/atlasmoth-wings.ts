import { ATLAS_MOTH } from "../content/atlasmoth.ts";
import type { PictureName } from "./model.ts";

// The four wings of the Atlas Moth (`atlasmoth.ts`) are painted pictures (`render/atlasmoth-painter.ts`): one draw for
// each wing, also with all its bands, windows and scales. Here are their sizes in the units of the figure. A wing has its
// own frame: `along` goes from its root to its tip, `behind` goes to the back of the moth. The line from the root to the
// tip is the line of the sim (`ATLAS_MOTH.wings`): the hits of the sim and the picture agree.

/** The frame of a painted wing: its length on its line, and how far its picture goes in each direction. */
export type WingFrame = {
  /** From the root to the tip, in the units of the figure. */
  length: number;
  /** The picture goes from `from` to `to` along the line, and from `front` to `back` across it (behind is +). */
  from: number;
  to: number;
  front: number;
  back: number;
};

const { size, wings } = ATLAS_MOTH;

/** The fore wing: its tip is the snake head, on its line at `length`. Most of the wing is behind the line. */
export const FORE_FRAME: WingFrame = {
  length: wings.fore.length / size,
  from: -3,
  to: wings.fore.length / size + 4,
  front: -10,
  back: 69,
};

/** The hind wing: round, on both sides of its line. */
export const HIND_FRAME: WingFrame = {
  length: wings.hind.length / size,
  from: -3,
  to: wings.hind.length / size + 5,
  front: -37,
  back: 36,
};

/** The size of the picture of a wing, and the place of its middle in the frame of the wing. */
export function wingPicture(frame: WingFrame): {
  width: number;
  height: number;
  middleAlong: number;
  middleBehind: number;
} {
  return {
    width: frame.to - frame.from,
    height: frame.back - frame.front,
    middleAlong: (frame.from + frame.to) / 2,
    middleBehind: (frame.front + frame.back) / 2,
  };
}

/** The snake head that rears up from the tip of a fore wing: seen from above, its nose at the bottom of the picture. */
export const COBRA_PICTURE = { width: 26, height: 30 };

/** The pictures of a wing: whole, and torn in phase 3. The left wing is the mirror picture of the right wing. */
export const WING_PICTURES = {
  fore: {
    right: { whole: "atlas-fore-right", torn: "atlas-fore-torn-right" },
    left: { whole: "atlas-fore-left", torn: "atlas-fore-torn-left" },
  },
  hind: {
    right: { whole: "atlas-hind-right", torn: "atlas-hind-torn-right" },
    left: { whole: "atlas-hind-left", torn: "atlas-hind-torn-left" },
  },
} as const satisfies Record<
  "fore" | "hind",
  Record<"right" | "left", Record<"whole" | "torn", PictureName>>
>;
