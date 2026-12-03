import { FIELD } from "../sim/field.ts";
import { away, between, type Point, type Spot } from "./paint-shapes.ts";
import { smoothPath, trailAlong, wrap, type Trail } from "./workers.ts";

/**
 * The math of the painted sunflower field only: the seeds of a head, the furrows of the earth, the cracks,
 * the rows of the plants, and the nest of the ants and their trails. It has no canvas calls. The heart-shaped leaves
 * are in `paint-shapes.ts`.
 * All lengths are in field units. x goes to the right and y goes down, as on a canvas.
 */

/** The earth repeats after this length. */
export const FIELD_TILE = 1600;

/** The distance between two furrows of the earth, and the place of the first furrow, left of the field. */
export const FURROW_GAP = 124;
export const FIRST_FURROW = -90;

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

/** A head of a sunflower in the layer of the heads: its middle, its radius, and its kind. */
export type Head = { center: Point; radius: number; kind: "bloom" | "old" | "young" };

/**
 * The heads of the sunflowers: one row of large plants at each side (one head of each row is old), and young plants
 * with a small head nearer to the middle. The painter and the bumblebees need the same heads: they come from the
 * random numbers `random` (a fixed seed).
 */
export function sunflowerHeads(random: () => number, tile: number): Head[] {
  const heads: Head[] = [];
  for (const x of [140, FIELD.width - 140]) {
    rowPlaces(random, x, 60, 5, tile).forEach((center, index) => {
      const old = index % 4 === 2;
      heads.push({
        center,
        radius: old ? between(random, 115, 135) : between(random, 125, 165),
        kind: old ? "old" : "bloom",
      });
    });
  }
  for (const x of [420, FIELD.width - 420]) {
    for (const center of rowPlaces(random, x, 70, 3, tile)) {
      heads.push({ center, radius: between(random, 46, 62), kind: "young" });
    }
  }
  return heads;
}

/**
 * The band in the middle of the field where no leaf and no head passes over the earth: from the leaves of the young
 * plants at the left to the leaves of the young plants at the right. The ants walk only in it. The plants move faster
 * than the earth (they are nearer to the camera), and the ants are in front of the plants: an ant out of this band
 * would walk over a leaf.
 */
export const OPEN_BAND = { left: 640, right: 960 };

/** The place of a furrow at the height `y`: the furrow with the number `index`, counted from the first furrow. */
function inFurrow(index: number, y: number): Point {
  return { x: FIRST_FURROW + index * FURROW_GAP + furrowShift(y, FIELD_TILE), y };
}

/**
 * The nest of the ants, in the furrow in the middle of the band, and the line of its trail: up the furrow from one
 * entrance to a second entrance, far apart. The furrow swings 48 units to each side: the furrows at the sides of the
 * band would leave it.
 */
const NESTS: { furrow: number; from: number; to: number }[] = [{ furrow: 7, from: 1380, to: 460 }];

/** The entrances of the nests of the ants: the start and the end of each trail, in the tile. */
export const FIELD_NEST_HOLES: Spot[] = NESTS.flatMap(({ furrow, from, to }) =>
  [from, to].map((y) => ({ center: inFurrow(furrow, wrap(y, FIELD_TILE)), radius: 20 })),
);

/** The lines of the trails of the ants, along the bottom of a furrow, where the earth is soft. */
export const FIELD_TRAIL_LINES: Point[][] = NESTS.map(({ furrow, from, to }) =>
  smoothPath(
    Array.from({ length: 7 }, (_, index) => inFurrow(furrow, from + ((to - from) * index) / 6)),
    16,
  ),
);

/**
 * The trails of the ants in the sunflower field: they walk from one entrance to the other in a furrow, some with a
 * crumb. They are a little faint, as the ants on the trail across the middle of the forest: the middle of the field
 * stays calm for the fight.
 */
export function fieldTrails(random: () => number): Trail[] {
  return FIELD_TRAIL_LINES.map((line) =>
    trailAlong(line, {
      gap: 7,
      ends: "holes",
      speed: between(random, 13, 17),
      opacity: 0.85,
      spacing: { least: 16, most: 46 },
      carriers: 0.3,
      load: "grain",
      carried: "out",
      walker: "ant",
      gait: null,
    }),
  );
}
