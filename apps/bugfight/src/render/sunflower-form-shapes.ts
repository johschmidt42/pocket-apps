import { waveAt, type Wave } from "./forest-form-shapes.ts";
import { away, between, FULL, type Point, type Spot } from "./paint-shapes.ts";
import { GOLDEN_ANGLE } from "./sunflower-shapes.ts";
import { strapLeaf } from "./greenhouse-form-shapes.ts";

/**
 * The math of the forms of the sunflower field only: the petals of a large head, the plants of a straight row, the waves
 * that the wind presses into the wheat, the winding of a bale of straw and the ragged edge of old cloth. It has no canvas
 * calls. All lengths are in field units. x goes to the right and y goes down, as on a canvas.
 */

/** One petal: its outline from its base to its tip and back, its base, its tip and its direction. */
export type Petal = { outline: Point[]; base: Point; tip: Point; angle: number };

/** How the petals of one ring of a head stand. All lengths are in field units. */
export type PetalRing = {
  count: number;
  /** The distance of the base and of the tip from the middle of the head. */
  from: number;
  to: number;
  wide: number;
  /** The direction of the wind in which the petals bend, and how strong: 0 for calm air, 1 for a storm. */
  wind: { angle: number; force: number };
};

/**
 * A ring of petals around (0, 0), in a random order: thus no petal of the ring is always on top. In the wind, a petal
 * turns to the side that the wind blows to. A petal that the wind blows from behind is longer, one against it is shorter.
 */
export function petalRing(random: () => number, ring: PetalRing): Petal[] {
  const { count, from, to, wide, wind } = ring;
  const start = random() * FULL;
  const petals = Array.from({ length: count }, (_, index): Petal => {
    const root = start + ((index + between(random, -0.22, 0.22)) / count) * FULL;
    const off = Math.sin(wind.angle - root) * wind.force;
    const angle = root + off * 0.85;
    const base = away({ x: 0, y: 0 }, root, from);
    const along = 1 + 0.28 * wind.force * Math.cos(wind.angle - root);
    const length = (to - from) * between(random, 0.86, 1.05) * along;
    const outline = strapLeaf(base, angle, length, wide * between(random, 0.85, 1.1), 0.42, 7);
    return { outline, base, tip: away(base, angle, length), angle };
  });
  // Each third petal is on top: with the neighbors in order, a ring looks like the blades of a fan.
  return [0, 1, 2].flatMap((third) => petals.filter((_, index) => index % 3 === third));
}

/** Plants in straight rows along the flight: at each x of `rows` one plant after each `step`, nearly in line. */
export function straightRows(
  random: () => number,
  rows: number[],
  step: number,
  tile: number,
  radius: [number, number],
): Spot[] {
  const count = Math.round(tile / step);
  return rows.flatMap((x, row) =>
    Array.from({ length: count }, (_, index) => ({
      center: {
        x: x + between(random, -9, 9),
        y: ((index + 0.25 + (row % 2) * 0.5 + between(random, -0.08, 0.08)) * tile) / count,
      },
      radius: between(random, ...radius),
    })),
  );
}

/** The bends of the crests of the wind in the wheat across the field, and how the crests swing along the flight. */
const CRESTS = 9;

/**
 * How the wind presses the wheat at a place, from 0 (the stalks stand up in the trough) to 1 (they lie flat, and their
 * pale sides shine). The crests lie across the wind, which blows down the tile. The value fits at the seam.
 */
export function pressedAt(place: Point, tile: number): number {
  const turn = (FULL * place.y) / tile;
  const bend =
    1.5 * Math.sin(place.x * 0.0052 + 1.1 + Math.sin(turn)) +
    0.7 * Math.sin(place.x * 0.0131 + 2 * turn + 0.4);
  const crest = 0.5 + 0.5 * Math.sin(CRESTS * turn + bend);
  // Sharp at the front of a crest, long and soft behind it, and weaker at some places.
  const gust = 0.68 + 0.32 * Math.sin(place.x * 0.0071 - 2 * turn + 2.2);
  return crest ** 1.7 * gust;
}

/** The direction in which the wheat lies at a place: about down the tile, with a slow swing to the sides. */
export function leanAt(place: Point, tile: number): number {
  const turn = (FULL * place.y) / tile;
  return (
    Math.PI / 2 +
    0.24 * Math.sin(place.x * 0.0046 + 2 * turn) +
    0.12 * Math.sin(5 * turn - place.x * 0.009)
  );
}

/** The line of straw on the flat end of a round bale: a spiral from its middle to its edge, a little uneven. */
export function baleSpiral(random: () => number, radius: number, turns: number): Point[] {
  const steps = Math.round(turns * 22);
  return Array.from({ length: steps + 1 }, (_, step) => {
    const part = step / steps;
    const far = radius * part * (1 + between(random, -0.018, 0.018));
    return away({ x: 0, y: 0 }, part * turns * FULL, far);
  });
}

/**
 * The ragged end of a piece of old cloth: from `from` to `to`, with `rags` strips that hang out by up to `long`, each with
 * a cut beside it. The strips point to the left side of the way.
 */
export function raggedEdge(
  random: () => number,
  from: Point,
  to: Point,
  rags: number,
  long: number,
): Point[] {
  const way = Math.atan2(to.y - from.y, to.x - from.x);
  const full = Math.hypot(to.x - from.x, to.y - from.y);
  const side = way - Math.PI / 2;
  const points = [from];
  for (let rag = 0; rag < rags; rag++) {
    const foot = (part: number) => away(from, way, ((rag + part) / rags) * full);
    const out = long * between(random, 0.35, 1);
    points.push(
      away(foot(between(random, 0.12, 0.3)), side, out),
      away(foot(between(random, 0.5, 0.72)), side, out * between(random, 0.7, 1.05)),
      away(foot(between(random, 0.84, 0.96)), side, -long * between(random, 0, 0.22)),
    );
  }
  return [...points, to];
}

/** The places of `count` things around a center, at the golden angle: spread evenly, with no rows. */
export function spreadAround(center: Point, count: number, from: number, to: number): Point[] {
  return Array.from({ length: count }, (_, index) => {
    const part = Math.sqrt((index + 0.5) / count);
    return away(center, index * GOLDEN_ANGLE, from + (to - from) * part);
  });
}

/** The two tracks of a machine along the flight: the middle of each one at the height `y` of the tile. */
export function trackLines(middle: number, gap: number, tile: number, waves: Wave[]): Point[][] {
  return [-1, 1].map((side) =>
    Array.from({ length: 81 }, (_, step) => {
      const y = (tile * step) / 80;
      return { x: middle + (side * gap) / 2 + waveAt(y, tile, waves), y };
    }),
  );
}
