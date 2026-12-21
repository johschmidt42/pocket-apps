import type { Direction } from "../game/gamepad.ts";

/** A box on the screen, in pixels (y down). */
export type Box = { left: number; top: number; width: number; height: number };

/** The part of a box along one axis: from `start` to `end`. */
type Span = { start: number; end: number };

/** The gap between two spans on one axis: 0 if they overlap. */
const gapOf = (one: Span, other: Span) => Math.max(other.start - one.end, one.start - other.end, 0);

/**
 * The box that is next from `from` in the direction. It measures the gaps between the edges of the boxes, not between
 * their middles: a large box (the main button, a board) does not take the focus from a small one that is nearer. The
 * gap to the side counts more (`SIDE_WEIGHT`): a box straight in the direction comes before a nearer box at the side. A box that lies
 * fully past the edge of `from` comes first; only if there is none, a box whose middle is past the middle of `from`
 * (a box beside it, a little in the direction). -1 if there is none in that direction.
 */
export function nextBox(from: Box, boxes: Box[], direction: Direction): number {
  const vertical = direction === "up" || direction === "down";
  const sign = direction === "down" || direction === "right" ? 1 : -1;
  const along = (box: Box): Span =>
    vertical
      ? { start: box.top, end: box.top + box.height }
      : { start: box.left, end: box.left + box.width };
  const across = (box: Box): Span =>
    vertical
      ? { start: box.left, end: box.left + box.width }
      : { start: box.top, end: box.top + box.height };
  const middle = ({ start, end }: Span) => (start + end) / 2;
  const start = along(from);
  // Past the edge of `from`: the whole box lies in the direction (a few pixels of overlap are allowed).
  const isPast = (span: Span) =>
    sign > 0 ? span.start >= start.end - EDGE_PIXELS : span.end <= start.start + EDGE_PIXELS;
  const ahead = boxes.flatMap((box, index) => {
    const span = along(box);
    // Only boxes in the direction, not the box itself.
    if ((middle(span) - middle(start)) * sign <= 1) return [];
    const forward = gapOf(start, span);
    const side = gapOf(across(from), across(box));
    // Of two boxes with the same gaps, the one whose middle is nearer: first to the side, then in the direction. (A box
    // in a grid touches its neighbors, and a box with the focus grows: down from it, three boxes overlap it.)
    const near =
      Math.abs(middle(across(box)) - middle(across(from))) * 0.01 +
      Math.abs(middle(span) - middle(start)) * 0.001;
    return [{ index, past: isPast(span), score: forward + side * SIDE_WEIGHT + near }];
  });
  const past = ahead.filter((one) => one.past);
  const choice = (past.length > 0 ? past : ahead).toSorted((one, other) => one.score - other.score);
  return choice[0]?.index ?? -1;
}

/** A box may overlap `from` by this much and still lie past its edge. */
const EDGE_PIXELS = 4;

/** The gap to the side counts this many times as much as the gap in the direction. */
const SIDE_WEIGHT = 4;
