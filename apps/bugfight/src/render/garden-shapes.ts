import { FIELD } from "../sim/field.ts";

/**
 * The math of the painted garden only: the path. It has no canvas calls.
 * All lengths are in field units. x goes to the right and y goes down, as on a canvas.
 * The math that all scenes use is in `paint-shapes.ts`.
 */

/**
 * The middle of the garden path at the height `y`. The path swings to the left and to the right
 * of the middle of the field and fits at the seam.
 */
export function pathCenter(y: number, tile: number): number {
  const turn = (2 * Math.PI * y) / tile;
  return FIELD.width / 2 + 330 * Math.sin(turn + 1.3) + 110 * Math.sin(2 * turn + 4.1);
}
