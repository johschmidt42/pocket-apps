/** The length of the stem between a card and its description bubble. */
export const STEM_LENGTH = 14;

/** The stem and a margin to the window edge (8 px). */
const STEM_AND_MARGIN = STEM_LENGTH + 8;

/** The widths of the description bubble, from wide to narrow. */
export const BUBBLE_WIDTHS = [320, 240, 200] as const;

export type BubbleWidth = (typeof BUBBLE_WIDTHS)[number];

/**
 * The outer side of a card: the side away from the trunk. `top` and `bottom` are the sides of the
 * cards of a horizontal timeline.
 */
export const OUTWARDS = ["left", "right", "top", "bottom"] as const;

export type Outward = (typeof OUTWARDS)[number];

export type BubblePlace = { side: Outward; width: BubbleWidth };

/**
 * Where the description bubble of a card goes, and how wide it is. It goes to the outer side of
 * the card (away from the trunk). At the left or the right, it gets the widest width that fits
 * there. If not even the narrowest width fits, it goes above the card with the widest width.
 * Above or below a card, the bubble always has the widest width.
 *
 * The bubble must fit completely: else Radix flips it to the inner side, over the trunk.
 */
export function bubblePlace(
  card: { left: number; right: number },
  windowWidth: number,
  outward: Outward,
): BubblePlace {
  if (outward === "top" || outward === "bottom") return { side: outward, width: 320 };
  const space = (outward === "left" ? card.left : windowWidth - card.right) - STEM_AND_MARGIN;
  const width = BUBBLE_WIDTHS.find((each) => each <= space);
  return width ? { side: outward, width } : { side: "top", width: 320 };
}
