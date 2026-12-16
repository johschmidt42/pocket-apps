import type { Direction } from "../game/gamepad.ts";

/** A box on the screen, in pixels (y down). */
export type Box = { left: number; top: number; width: number; height: number };

/**
 * The box that is next from `from` in the direction: the near ones first, and a box straight in the direction before a
 * box at the side. -1 if there is none in that direction.
 */
export function nextBox(from: Box, boxes: Box[], direction: Direction): number {
  const middle = (box: Box) => ({ x: box.left + box.width / 2, y: box.top + box.height / 2 });
  const start = middle(from);
  const along = {
    up: { x: 0, y: -1 },
    down: { x: 0, y: 1 },
    left: { x: -1, y: 0 },
    right: { x: 1, y: 0 },
  }[direction];
  let best = -1;
  let bestScore = Infinity;
  boxes.forEach((box, index) => {
    const at = middle(box);
    const dx = at.x - start.x;
    const dy = at.y - start.y;
    const forward = dx * along.x + dy * along.y;
    // Only boxes in the direction, not the box itself.
    if (forward <= 1) return;
    const side = Math.abs(dx * along.y - dy * along.x);
    const score = forward + side * 2;
    if (score < bestScore) {
      bestScore = score;
      best = index;
    }
  });
  return best;
}
