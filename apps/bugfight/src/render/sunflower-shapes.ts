import { away, between, type Point } from "./paint-shapes.ts";

/**
 * The math of the painted sunflower field only: the seeds of a head, the furrows of the earth, the cracks
 * and the rows of the plants. It has no canvas calls. The heart-shaped leaves are in `paint-shapes.ts`.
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
