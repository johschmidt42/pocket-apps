import { FIELD } from "../sim/field.ts";
import { away, between, type Point } from "./paint-shapes.ts";

/**
 * The math of the painted pond only: the depth of the water, the lily pads, the duckweed, the algae,
 * the light on the bottom and the ripples. It has no canvas calls.
 * All lengths are in field units. x goes to the right and y goes down, as on a canvas.
 */

/** One small round leaf of duckweed. */
export type Frond = { center: Point; radius: number; angle: number };

/** One ring of a ripple. A ring farther out is fainter. */
export type Ring = { radius: number; alpha: number };

/**
 * How deep the water is at a place, from 0 (shallow) to 1 (deep). The value changes slowly from place to place
 * and fits at the seam. The water is deeper in the middle of the field and shallower at the edges.
 */
export function depthAt(x: number, y: number, tile: number): number {
  const turn = (2 * Math.PI * y) / tile;
  const middle = 1 - Math.abs(x / FIELD.width - 0.5) * 2;
  const wave =
    Math.sin(x * 0.0035 + 0.8 + 1.4 * Math.sin(turn)) + 0.7 * Math.sin(2 * turn - x * 0.0052 + 2.2);
  return Math.min(Math.max(0.25 + 0.45 * middle + wave / 6, 0), 1);
}

/**
 * A place at the left or the right side of the field, mostly. With the chance `sides` (from 0 to 1),
 * the place is in the outer quarter of one side. Else it is anywhere. The middle stays calm for the fight.
 */
export function sideX(random: () => number, sides: number): number {
  if (random() >= sides) return random() * FIELD.width;
  const band = between(random, 0, FIELD.width / 4);
  return random() < 0.5 ? band : FIELD.width - band;
}

/**
 * The outline of a lily pad: a round leaf with a narrow cut (the notch) from its edge to its middle.
 * `notch` is the direction of the cut. The edge has `corners` points and waves a little (`wobble` from 0 to 1).
 * The first point is the inner end of the cut, near the middle of the pad.
 */
export function lilyPad(
  random: () => number,
  center: Point,
  radius: number,
  notch: number,
  corners: number,
  wobble = 0.03,
): Point[] {
  /** Half of the angle of the cut at the edge. */
  const gap = 0.16;
  const edge = Array.from({ length: corners + 1 }, (_, index) => {
    const angle = notch + gap + ((2 * Math.PI - 2 * gap) * index) / corners;
    return away(center, angle, radius * (1 + wobble * (random() * 2 - 1)));
  });
  return [away(center, notch, radius * 0.06), ...edge];
}

/**
 * The parts of the edge of a pad that face the sky at the top left, moved inward by the factor `scale`.
 * The painter draws a light line along them: the edge bends up a little. `outline` comes from `lilyPad()`.
 * The cut can split the lit half into two parts. Thus the result is a list of lines.
 */
export function litRim(outline: Point[], center: Point, scale: number): Point[][] {
  const lines: Point[][] = [];
  let line: Point[] = [];
  for (const point of outline.slice(1)) {
    const lit = point.x - center.x + (point.y - center.y) < 0;
    if (lit) {
      line.push({
        x: center.x + (point.x - center.x) * scale,
        y: center.y + (point.y - center.y) * scale,
      });
    } else if (line.length > 0) {
      lines.push(line);
      line = [];
    }
  }
  if (line.length > 0) lines.push(line);
  return lines;
}

/**
 * The veins of a lily pad: straight lines from near its middle to near its edge, spread around the pad.
 * No vein lies in the cut. Each vein is a list of two points.
 */
export function padVeins(center: Point, radius: number, notch: number, count: number): Point[][] {
  return Array.from({ length: count }, (_, index) => {
    const angle = notch + (2 * Math.PI * (index + 0.5)) / count;
    return [away(center, angle, radius * 0.12), away(center, angle, radius * 0.86)];
  });
}

/**
 * The small round leaves of a drift of duckweed around a center. Most leaves are near the center.
 * Some places stay in the tile, the painter repeats them at the seam.
 */
export function drift(
  random: () => number,
  center: Point,
  reach: number,
  count: number,
  tile: number,
): Frond[] {
  return Array.from({ length: count }, () => {
    // The product of two random numbers is mostly small: the drift is dense at its center.
    const far = reach * Math.sqrt(random() * random());
    const place = away(center, random() * 2 * Math.PI, far);
    return {
      center: { x: place.x, y: (place.y + tile) % tile },
      radius: between(random, 3.2, 6.4),
      angle: random() * Math.PI,
    };
  });
}

/**
 * A thread of algae: a line that starts at `start`, goes in the direction `angle` and waves to the sides.
 * `wave` is the largest distance from the straight line. Returns `steps + 1` points.
 */
export function thread(
  random: () => number,
  start: Point,
  angle: number,
  length: number,
  steps: number,
  wave: number,
): Point[] {
  const phase = random() * 2 * Math.PI;
  const turns = between(random, 1, 2.5);
  const side = angle + Math.PI / 2;
  return Array.from({ length: steps + 1 }, (_, index) => {
    const part = index / steps;
    const on = away(start, angle, length * part);
    return away(on, side, wave * Math.sin(phase + part * turns * 2 * Math.PI));
  });
}

/**
 * The centers of the cells of the light on the bottom of the pond (caustics): a grid of `columns` by `rows`
 * cells over one tile, each center moved at random by up to `jitter` (from 0 to 0.5) of a cell.
 * The rows fill the tile exactly. Thus the pattern fits at the seam.
 */
export function causticCells(
  random: () => number,
  columns: number,
  rows: number,
  tile: number,
  jitter: number,
): Point[] {
  const wide = FIELD.width / columns;
  const high = tile / rows;
  return Array.from({ length: columns * rows }, (_, index) => {
    const column = index % columns;
    const row = Math.floor(index / columns);
    return {
      x: (column + 0.5 + jitter * (random() * 2 - 1)) * wide,
      y: (row + 0.5 + jitter * (random() * 2 - 1)) * high,
    };
  });
}

/** The rings of a ripple: `count` rings from `inner` outward, each `gap` farther. The outer rings are fainter. */
export function ripple(inner: number, gap: number, count: number): Ring[] {
  return Array.from({ length: count }, (_, index) => ({
    radius: inner + gap * index,
    alpha: 1 - index / count,
  }));
}
