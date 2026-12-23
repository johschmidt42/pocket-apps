import type { PictureName } from "./model.ts";

// The wings of the Diva (`diva.ts`) are painted pictures (`render/diva-painter.ts`): one draw for each wing, with all its
// gold veins. Here are their sizes in the units of the figure. A wing has its own frame: `x` goes from its root along its
// front edge to its tip, `y` goes to the back.

/** The frame of a painted wing: how far its picture goes in each direction. */
export type DivaWingFrame = { from: number; to: number; front: number; back: number };

export const DIVA_WINGS = {
  fore: { from: -2, to: 68, front: -7, back: 25 },
  hind: { from: -2, to: 40, front: -6, back: 22 },
} satisfies Record<"fore" | "hind", DivaWingFrame>;

/** The size of the picture of a wing, and its middle in the frame of the wing. */
export function divaWingPicture(kind: "fore" | "hind"): {
  width: number;
  height: number;
  middleX: number;
  middleY: number;
} {
  const { from, to, front, back } = DIVA_WINGS[kind];
  return {
    width: to - from,
    height: back - front,
    middleX: (from + to) / 2,
    middleY: (front + back) / 2,
  };
}

/** The pictures: with gold veins, and the fresh pale green ones after her moult. */
export const DIVA_WING_PICTURES = {
  fore: {
    right: { dark: "diva-fore-right", pale: "diva-fore-pale-right" },
    left: { dark: "diva-fore-left", pale: "diva-fore-pale-left" },
  },
  hind: {
    right: { dark: "diva-hind-right", pale: "diva-hind-pale-right" },
    left: { dark: "diva-hind-left", pale: "diva-hind-pale-left" },
  },
} as const satisfies Record<
  "fore" | "hind",
  Record<"right" | "left", Record<"dark" | "pale", PictureName>>
>;
