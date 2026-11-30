import { away, between, type Point } from "./paint-shapes.ts";

/**
 * The math of the painted sunflower field only: the seeds of a head, the heart-shaped leaves, the furrows
 * of the earth, the cracks and the rows of the plants. It has no canvas calls.
 * All lengths are in field units. x goes to the right and y goes down, as on a canvas.
 */

/** The angle between two seeds that follow each other: the golden angle, about 137.5 degrees. */
export const GOLDEN_ANGLE = Math.PI * (3 - Math.sqrt(5));

/** One seed of a head. `part` is its distance from the center, from 0 (the center) to 1 (the edge of the disc). */
export type Seed = { center: Point; angle: number; part: number };

/**
 * The seeds of a sunflower head, as the plant puts them: each seed is one golden angle after the seed before,
 * and a little farther out. This gives the two sets of spirals of a real head. Each ring of the disc
 * holds the same number of seeds per area. `turn` turns the full head.
 */
export function seedSpiral(center: Point, radius: number, count: number, turn = 0): Seed[] {
  return Array.from({ length: count }, (_, index) => {
    const part = Math.sqrt((index + 0.5) / count);
    const angle = turn + index * GOLDEN_ANGLE;
    return { center: away(center, angle, radius * part), angle, part };
  });
}

/** The middle of a leaf, as a part of its length from the base. The edge is measured from this place. */
const LEAF_MIDDLE = 0.36;

/**
 * The distance of the edge of a heart-shaped leaf from its middle, as a part of the length of the leaf.
 * `around` is the angle from the direction of the tip. `half` is half of the width, as a part of the length.
 * The leaf is a circle with three changes: a tip, two round parts at the sides of the stalk, and a cut
 * between them that ends at the stalk.
 */
function edgeAt(around: number, half: number): number {
  const fromStalk = Math.PI - Math.abs(around);
  const round = half * (1 + 0.4 * Math.exp(-(((fromStalk - 0.62) / 0.42) ** 2)));
  const cut = Math.exp(-((fromStalk / 0.3) ** 2));
  const tip = Math.max(Math.cos(around), 0) * (1 - Math.abs(Math.sin(around))) ** 3;
  return round - (round - LEAF_MIDDLE) * cut + (1 - LEAF_MIDDLE - half) * tip;
}

/**
 * Gives the place of a point of a leaf in the layer. `forward` and `sideways` are parts of the length.
 * `bend` moves the tip to the side: the leaf curves.
 */
function onLeaf(
  base: Point,
  angle: number,
  length: number,
  bend: number,
): (forward: number, sideways: number) => Point {
  const along = { x: Math.cos(angle), y: Math.sin(angle) };
  const side = { x: -along.y, y: along.x };
  return (forward, sideways) => {
    const off = sideways * length + bend * forward * forward;
    return {
      x: base.x + along.x * forward * length + side.x * off,
      y: base.y + along.y * forward * length + side.y * off,
    };
  };
}

/**
 * The outline of a heart-shaped leaf, as a sunflower has. The leaf grows from its stalk at `base` in the
 * direction `angle`. The first point is `base`, at the end of the cut. The point in the middle of the list
 * is the tip. `corners` is an even number. The edge waves a little (`wobble` from 0 to 1), but not at the
 * stalk and not at the tip.
 */
export function heartLeaf(
  random: () => number,
  base: Point,
  angle: number,
  length: number,
  width: number,
  bend: number,
  corners: number,
  wobble = 0.04,
): Point[] {
  const at = onLeaf(base, angle, length, bend);
  const half = width / (2 * length);
  return Array.from({ length: corners }, (_, index) => {
    const around = -Math.PI + (2 * Math.PI * index) / corners;
    const wave = 1 + wobble * (random() * 2 - 1) * Math.abs(Math.sin(around));
    const far = edgeAt(around, half) * wave;
    return at(LEAF_MIDDLE + far * Math.cos(around), far * Math.sin(around));
  });
}

/** The veins of a leaf: the vein in the middle, and the veins that go from it to the two sides. */
export type Veins = { middle: Point[]; sides: Point[][] };

/**
 * The veins of a heart-shaped leaf. The vein in the middle goes from the stalk to near the tip.
 * From it go `pairs` pairs of side veins (2 or more). The first pair goes back into the round parts at the
 * sides of the stalk. Each next pair starts farther along the middle and points more to the tip.
 * A side vein has three points and stops before the edge.
 */
export function leafVeins(
  base: Point,
  angle: number,
  length: number,
  width: number,
  bend: number,
  pairs: number,
): Veins {
  const at = onLeaf(base, angle, length, bend);
  const half = width / (2 * length);
  const sides: Point[][] = [];
  for (let pair = 0; pair < pairs; pair++) {
    const part = pair / (pairs - 1);
    const start = 0.03 + 0.57 * part;
    const around = 2.3 - 1.85 * part;
    const far = 0.8 * edgeAt(around, half);
    const end = { forward: LEAF_MIDDLE + far * Math.cos(around), sideways: far * Math.sin(around) };
    for (const sign of [-1, 1]) {
      sides.push([
        at(start, 0),
        at(start + (end.forward - start) * 0.4, sign * end.sideways * 0.55),
        at(end.forward, sign * end.sideways),
      ]);
    }
  }
  return { middle: Array.from({ length: 7 }, (_, index) => at((0.95 * index) / 6, 0)), sides };
}

/**
 * The waves that bend a furrow to the side. `turns` is the number of waves in one tile; thus each furrow
 * closes after one tile and has no seam.
 */
const FURROW_WAVES = [
  { size: 34, turns: 1, phase: 0.7 },
  { size: 14, turns: 3, phase: 2.1 },
];

/**
 * How far the furrows of the field are to the right of a straight line, at the height `y`.
 * All furrows have the same gentle curve, and the curve fits at the seam.
 */
export function furrowShift(y: number, tile: number): number {
  const turn = (2 * Math.PI * y) / tile;
  return FURROW_WAVES.reduce(
    (sum, wave) => sum + wave.size * Math.sin(wave.turns * turn + wave.phase),
    0,
  );
}

/** The direction of the furrows at the height `y`, as an angle. A furrow goes down the field, with a gentle curve. */
export function furrowAngle(y: number, tile: number): number {
  const turn = (2 * Math.PI * y) / tile;
  const slope =
    ((2 * Math.PI) / tile) *
    FURROW_WAVES.reduce(
      (sum, wave) => sum + wave.size * wave.turns * Math.cos(wave.turns * turn + wave.phase),
      0,
    );
  return Math.atan2(1, slope);
}

/**
 * A crack in dry earth: a line with sharp corners that starts at `start` and goes about in the direction `angle`.
 * Returns `steps + 1` points.
 */
export function crack(
  random: () => number,
  start: Point,
  angle: number,
  length: number,
  steps: number,
): Point[] {
  const points = [start];
  let place = start;
  for (let step = 0; step < steps; step++) {
    place = away(place, angle + between(random, -0.8, 0.8), length / steps);
    points.push(place);
  }
  return points;
}

/**
 * The places of the plants of one row of the field. The row goes down the field near `x`.
 * The plants have about the same distance from each other. Large heads can touch or cover a part of the next head, as in a real field.
 * `spread` is the largest distance of a plant from the line of the row.
 */
export function rowPlaces(
  random: () => number,
  x: number,
  spread: number,
  count: number,
  tile: number,
): Point[] {
  return Array.from({ length: count }, (_, index) => ({
    x: x + between(random, -spread, spread),
    y: ((index + between(random, 0.38, 0.62)) * tile) / count,
  }));
}
