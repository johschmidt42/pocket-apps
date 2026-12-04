import { FIELD } from "../sim/field.ts";
import { away, between, sideX, type Point, type Spot, type Tone } from "./paint-shapes.ts";
import { loneWalkers, STRIDER_LOOK, type Trail } from "./workers.ts";

/**
 * The math of the painted pond only: the depth of the water, the lily pads, the duckweed and the algae.
 * It has no canvas calls.
 * All lengths are in field units. x goes to the right and y goes down, as on a canvas.
 */

/** One small round leaf of duckweed. */
export type Frond = { center: Point; radius: number; angle: number };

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
 * The colors of a water strider: a gray brown that is lighter than the dark water (else it does not show), and the
 * dull light on its top. It is not red, not black, and much smaller and thinner than each enemy.
 */
export const STRIDER_TONE: Tone = { hue: 30, saturation: 14, lightness: 30 };
export const STRIDER_SHINE: Tone = { hue: 34, saturation: 12, lightness: 52 };

/** Where the things on the surface of the pond float: the drifts of duckweed and the groups of lily pads. */
export type SurfacePlan = {
  /** A drift of duckweed: its middle, and its reach as its radius. */
  weeds: Spot[];
  /** A group of lily pads: its middle, and the farthest reach of a pad from it as its radius. */
  groups: Spot[];
};

/** The places of the drifts of duckweed and of the groups of lily pads, most of them at the sides of the field. */
export function surfacePlan(random: () => number, tile: number): SurfacePlan {
  const weeds = Array.from({ length: 11 }, () => ({
    center: { x: sideX(random, 0.6), y: random() * tile },
    radius: between(random, 50, 120),
  }));
  // A pad is at most 110 units from the middle of its group, and at most 76 units large.
  const groups = Array.from({ length: 14 }, () => ({
    center: { x: sideX(random, 0.8), y: random() * tile },
    radius: 110 + 76,
  }));
  return { weeds, groups };
}

/**
 * The water striders of the pond. Each one rows alone on its own loop on the open water: the loops keep the drifts of
 * duckweed and the groups of lily pads free, because a water strider lives on open water.
 */
export function pondStriders(random: () => number, plan: SurfacePlan, tile: number): Trail[] {
  return loneWalkers(
    random,
    {
      tile,
      count: 6,
      left: 220,
      right: FIELD.width - 220,
      keepFree: [...plan.weeds, ...plan.groups],
    },
    STRIDER_LOOK,
  );
}
