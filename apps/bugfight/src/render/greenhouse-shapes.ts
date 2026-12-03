import { FIELD } from "../sim/field.ts";
import { away, between, type Point, type Tone } from "./paint-shapes.ts";
import { trailAlong, type Trail } from "./workers.ts";

/**
 * The math of the painted greenhouse only: the path of boards and its joints, the trails of the ants, the leaf of a
 * tomato plant, a chili pod, the cells of a seed tray, the drops on a pane of glass, and the colors of the clay pots
 * and of the leaves. It has no canvas calls.
 * All lengths are in field units. x goes to the right and y goes down, as on a canvas.
 */

/** The floor, the benches and the plants repeat after this length. */
export const GREENHOUSE_TILE = 1600;

/** The path of boards in the middle of the floor. */
export const PATH = { left: 500, right: 1100 };
/** The width of the dark edge board at each side of the path. */
export const EDGE = 18;
/** The number of boards side by side in the path. */
export const LANES = 5;

/** The x of the dark gap between the board `index` and the board `index + 1` of the path, counted from the left. */
export function boardGap(index: number): number {
  const inner = { left: PATH.left + EDGE, right: PATH.right - EDGE };
  return inner.left + ((index + 1) * (inner.right - inner.left)) / LANES;
}

/**
 * The band in the middle of the path that no leaf of a tomato plant reaches. The leaves are nearer to the camera than
 * the boards and move faster. The ants walk in front of the leaves: an ant out of this band would walk over a leaf.
 */
export const OPEN_BAND = { left: 680, right: 920 };

/**
 * The trails of the ants on the path. Each trail goes along a gap between two boards in `OPEN_BAND`. The ants come out
 * of the gap at one end of their trail and walk on the edges of the two boards. At the other end, they go back into
 * the gap.
 */
export function greenhouseTrails(random: () => number): Trail[] {
  return [
    { board: 1, from: 1500, to: 860 },
    { board: 2, from: 640, to: 80 },
  ].map(({ board, from, to }) =>
    trailAlong(
      [
        { x: boardGap(board), y: from },
        { x: boardGap(board), y: to },
      ],
      {
        gap: 16,
        ends: "holes",
        speed: between(random, 13, 17),
        opacity: 0.9,
        spacing: { least: 18, most: 50 },
        carriers: 0.3,
        load: "grain",
        carried: "out",
        walker: "ant",
        gait: null,
      },
    ),
  );
}

/**
 * The colors of the clay pots: a warm terracotta, a little dusty. Many enemies are red brown (the flying ant is about
 * 14, 61 %, 43 %, the fire ant 13, 100 %, 55 %, the leafcutter ant 31, 63 %, 47 %): the pots have less color and are
 * darker, so that an ant in front of a pot stays easy to see. The enemy shots are hot pink and the pollen is golden:
 * no pot has these colors.
 */
export const TERRACOTTA_TONES: Tone[] = [
  { hue: 16, saturation: 40, lightness: 33 },
  { hue: 19, saturation: 42, lightness: 36 },
  { hue: 14, saturation: 36, lightness: 30 },
  { hue: 22, saturation: 38, lightness: 34 },
  { hue: 18, saturation: 32, lightness: 31 },
];

/**
 * The colors of the leaves of the plants: a deep, humid green, a little blue. The green leaves that the leafcutter ants
 * drop are a light yellow green (about 97, 46 %, 42 %), and the caterpillars are a bright yellow green: the leaves of
 * the greenhouse are much darker, so that a falling leaf and a caterpillar stay easy to see on them.
 */
export const LEAF_GREENS: Tone[] = [
  { hue: 136, saturation: 30, lightness: 19 },
  { hue: 128, saturation: 28, lightness: 21 },
  { hue: 144, saturation: 30, lightness: 17 },
  { hue: 122, saturation: 26, lightness: 20 },
  { hue: 150, saturation: 24, lightness: 21 },
];

/**
 * The colors of the ripe fruits: a true red and an orange red, never pink. They are matte and darker than the enemy
 * shots. Most fruits in the greenhouse are still green: only some are ripe.
 */
export const RIPE_TONES: Tone[] = [
  { hue: 3, saturation: 70, lightness: 34 },
  { hue: 7, saturation: 72, lightness: 37 },
  { hue: 14, saturation: 70, lightness: 36 },
];

/**
 * The places of the joints of the boards in one lane of the path: one board ends and the next board starts. A board
 * is from `shortest` to `longest` long, before the boards are made to fill the tile exactly. The first joint is at a
 * random place: the lanes have their joints at different places, and no joint goes across the full path at the seam.
 * Returns the joints from the smallest to the largest y, all from 0 to `tile`. The board between the last joint and
 * the first joint goes over the seam. The painter also uses the joints for other things in a row along the flight: the
 * gaps between the benches and the places of the tomato plants.
 */
export function laneJoints(
  random: () => number,
  tile: number,
  shortest: number,
  longest: number,
): number[] {
  const count = Math.max(Math.round((2 * tile) / (shortest + longest)), 1);
  const lengths = Array.from({ length: count }, () => between(random, shortest, longest));
  const scale = tile / lengths.reduce((sum, length) => sum + length, 0);
  const start = random() * tile;
  let at = start;
  const joints = lengths.map((length) => {
    const joint = at % tile;
    at += length * scale;
    return joint;
  });
  return joints.sort((one, other) => one - other);
}

/** The leaf of a tomato plant: the stalk in the middle, and the small leaves that grow from it. */
/**
 * The middles of the tomato plants in the two beds: a row along each wall, 385 to 410 field units from it. The painter
 * and the bumblebees need the same plants: they come from the random numbers `random` (a fixed seed).
 */
export function tomatoPlants(random: () => number, tile: number): Point[] {
  return [false, true].flatMap((right) =>
    laneJoints(random, tile, 250, 330).map((y) => {
      const inside = between(random, 385, 410);
      return { x: right ? FIELD.width - inside : inside, y };
    }),
  );
}

export type CompoundLeaf = { stalk: Point[]; leaflets: Point[][] };

/**
 * The outline of one small leaf of a tomato plant: a pointed oval with a toothed edge. It grows from `base` in the
 * direction `angle`. The outline starts at the base, goes along one side to the tip and back along the other side.
 * `teeth` is the number of teeth at each side. `depth` is how deep the cuts between the teeth are, as a part of the
 * width: 0 gives a smooth edge, as a chili leaf has. The point in the middle of the list is the tip.
 */
export function leaflet(
  random: () => number,
  base: Point,
  angle: number,
  length: number,
  width: number,
  teeth: number,
  depth = 0.18,
): Point[] {
  const along = { x: Math.cos(angle), y: Math.sin(angle) };
  const side = { x: -along.y, y: along.x };
  const at = (forward: number, sideways: number): Point => ({
    x: base.x + along.x * forward * length + side.x * sideways,
    y: base.y + along.y * forward * length + side.y * sideways,
  });
  const steps = 2 * teeth;
  const half = (part: number, step: number): number => {
    // Widest a little before the middle, pointed at the tip. Each second point is the point of a tooth.
    const body = Math.sin(Math.PI * part ** 0.85) ** 0.9;
    const tooth = step % 2 === 1 ? 1 : 1 - depth;
    return (width / 2) * body * tooth * between(random, 0.94, 1);
  };
  const left: Point[] = [];
  const right: Point[] = [];
  for (let step = 1; step < steps; step++) {
    const part = step / steps;
    left.push(at(part, half(part, step)));
    right.push(at(part, -half(part, step)));
  }
  return [at(0, 0), ...left, at(1, 0), ...right.reverse()];
}

/**
 * The leaf of a tomato plant, seen from above: a stalk that grows from `base` in the direction `angle` and curves a
 * little (`bend`), with `pairs` pairs of small leaves along it and one small leaf at its end. The small leaves get
 * smaller to the end of the stalk.
 */
export function tomatoLeaf(
  random: () => number,
  base: Point,
  angle: number,
  length: number,
  pairs: number,
  bend: number,
): CompoundLeaf {
  // The stalk moves to the side by `bend` times the square of the part of its length: it curves.
  const onStalk = (part: number): Point =>
    away(away(base, angle, length * part), angle + Math.PI / 2, bend * part * part);
  const heading = (part: number): number => angle + (2 * bend * part) / length;
  const stalk = Array.from({ length: 7 }, (_, index) => onStalk(index / 6));
  const leaflets: Point[][] = [];
  for (let pair = 0; pair < pairs; pair++) {
    const part = 0.3 + (0.6 * pair) / Math.max(pairs, 1);
    const size = length * (0.42 - 0.12 * (pair / Math.max(pairs, 1)));
    for (const sign of [-1, 1]) {
      leaflets.push(
        leaflet(
          random,
          onStalk(part),
          heading(part) + sign * between(random, 0.75, 1.15),
          size * between(random, 0.85, 1.05),
          size * 0.55,
          4,
        ),
      );
    }
  }
  const end = onStalk(1);
  leaflets.push(leaflet(random, end, heading(1), length * 0.36, length * 0.21, 4));
  return { stalk, leaflets };
}

/**
 * The outline of a chili pod from above: a long, narrow pod that hangs from its green cap at `base`, goes in the
 * direction `angle`, curves a little (`curl`) and ends in a point. It is widest near the cap. The outline has
 * `2 * steps` points: the first side from the cap to the point, then the other side back.
 */
export function chiliPod(
  base: Point,
  angle: number,
  length: number,
  width: number,
  curl: number,
  steps: number,
): Point[] {
  const spine = Array.from({ length: steps + 1 }, (_, index) => {
    const part = index / steps;
    const heading = angle + curl * part;
    return { part, heading };
  });
  const middle: Point[] = [];
  let place = base;
  for (const { part, heading } of spine) {
    if (part > 0) place = away(place, heading, length / steps);
    middle.push(place);
  }
  const sides = spine.map(({ part, heading }, index) => {
    const half = (width / 2) * (1 - part) ** 0.7 * Math.min(1, 0.6 + 2 * part);
    const center = middle[index] ?? base;
    return {
      left: away(center, heading + Math.PI / 2, half),
      right: away(center, heading - Math.PI / 2, half),
    };
  });
  return [...sides.map((side) => side.left), ...sides.map((side) => side.right).reverse()];
}

/** A box: its left and top edge and its size. */
export type Box = { left: number; top: number; width: number; height: number };

/**
 * The cells of a seed tray from above: `columns` times `rows` square cells in the box of the tray, with a wall of
 * `wall` between them and at the edge. Returns the cells row after row.
 */
export function trayCells(tray: Box, columns: number, rows: number, wall: number): Box[] {
  const width = (tray.width - wall * (columns + 1)) / columns;
  const height = (tray.height - wall * (rows + 1)) / rows;
  return Array.from({ length: rows * columns }, (_, index) => {
    const column = index % columns;
    const row = Math.floor(index / columns);
    return {
      left: tray.left + wall + column * (width + wall),
      top: tray.top + wall + row * (height + wall),
      width,
      height,
    };
  });
}

/** A drop of water on the glass. */
export type Drop = { center: Point; radius: number };

/**
 * The drops on a pane of glass, as the warm, wet air leaves them under the roof: many small drops and some larger
 * ones. Each drop stays inside the pane. Two drops do not overlap: a place too near to a drop before it is not used.
 * Thus a pane can get fewer drops than `count`.
 */
export function paneDrops(
  random: () => number,
  pane: Box,
  count: number,
  smallest: number,
  largest: number,
): Drop[] {
  const drops: Drop[] = [];
  for (let tries = 0; tries < count * 3 && drops.length < count; tries++) {
    // Most drops are small: the square of a random number is near 0 more often.
    const radius = smallest + (largest - smallest) * random() ** 2;
    const center = {
      x: pane.left + radius + random() * (pane.width - 2 * radius),
      y: pane.top + radius + random() * (pane.height - 2 * radius),
    };
    const free = drops.every(
      (drop) =>
        Math.hypot(drop.center.x - center.x, drop.center.y - center.y) > drop.radius + radius + 1,
    );
    if (free) drops.push({ center, radius });
  }
  return drops;
}

/**
 * The track of a drop that ran down the glass: it starts at `start` and goes about in the direction `angle`, with
 * small turns. A drop that runs takes the small drops with it: the track is clear glass. Returns `steps + 1` points.
 */
export function dropTrack(
  random: () => number,
  start: Point,
  angle: number,
  length: number,
  steps: number,
): Point[] {
  const points = [start];
  let place = start;
  for (let step = 0; step < steps; step++) {
    place = away(place, angle + between(random, -0.18, 0.18), length / steps);
    points.push(place);
  }
  return points;
}
