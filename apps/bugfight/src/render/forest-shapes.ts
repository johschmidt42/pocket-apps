import { FIELD } from "../sim/field.ts";
import { away, between, FULL, type Point, type Tone } from "./paint-shapes.ts";
import { smoothPath, trailAlong, wrap, type Trail } from "./workers.ts";

/**
 * The math of the painted forest floor only: the flecks of sun, the fallen trunk, the mound of the wood ants and their
 * trails, the scales of a cone, and the colors. It has no canvas calls.
 * All lengths are in field units. x goes to the right and y goes down, as on a canvas.
 */

/** The floor and the things on it repeat after this length. */
export const FOREST_TILE = 3200;

/**
 * The colors of the needles of the pines on the floor: a dull red brown and gray brown, from dark to light. They are
 * darker than the figures and never golden: the pollen is golden.
 */
export const NEEDLE_TONES: Tone[] = [
  { hue: 22, saturation: 26, lightness: 17 },
  { hue: 26, saturation: 30, lightness: 23 },
  { hue: 30, saturation: 32, lightness: 29 },
  { hue: 34, saturation: 30, lightness: 35 },
];

/** The dark soil between the needles. */
export const SOIL: Tone = { hue: 22, saturation: 22, lightness: 13 };

/** The moss of the forest in the shade. */
export const FOREST_MOSS: Tone[] = [
  { hue: 96, saturation: 30, lightness: 22 },
  { hue: 104, saturation: 28, lightness: 18 },
];

/** The bark of the fallen trunk, the pale wood under it, and the rings at its cut end. */
export const BARK: Tone = { hue: 22, saturation: 22, lightness: 25 };
export const WOOD: Tone = { hue: 30, saturation: 16, lightness: 40 };

/** A pine cone, the leaves and berries of the bilberries, and the cap of a bolete. */
export const CONE: Tone = { hue: 22, saturation: 34, lightness: 26 };
export const BILBERRY_LEAF: Tone = { hue: 112, saturation: 30, lightness: 26 };
export const BERRY: Tone = { hue: 230, saturation: 26, lightness: 20 };
export const BOLETE: Tone = { hue: 26, saturation: 38, lightness: 30 };

/** The green plants on the floor: ferns, grass, wood sorrel, and the needles of young pines. */
export const FOREST_FERN: Tone = { hue: 100, saturation: 28, lightness: 26 };
export const FOREST_GRASS: Tone = { hue: 82, saturation: 26, lightness: 30 };
export const SORREL: Tone = { hue: 104, saturation: 34, lightness: 32 };
export const SEEDLING: Tone = { hue: 120, saturation: 28, lightness: 24 };

/**
 * The warm sun that comes through the roof of the leaves, always with a low opacity. Its saturation is low: a bright,
 * saturated yellow looks like pollen.
 */
export const SUN: Tone = { hue: 42, saturation: 40, lightness: 70 };

/** A fleck of sun on the floor: its middle and its size. */
export type Fleck = { center: Point; radius: number };

/**
 * The flecks of sun of the tile: groups of flecks of different sizes where the roof of the leaves has gaps, and parts
 * in deep shade between them. The groups are at their own places in the tile, not at even distances.
 */
export function sunFlecks(random: () => number, tile: number): Fleck[] {
  const flecks: Fleck[] = [];
  const groups = [0.08, 0.31, 0.47, 0.78].map((part) => part * tile + between(random, -80, 80));
  for (const y of groups) {
    const middle = { x: between(random, 380, FIELD.width - 380), y };
    const count = 4 + Math.floor(random() * 5);
    for (let index = 0; index < count; index++) {
      flecks.push({
        center: away(middle, random() * FULL, between(random, 0, 260)),
        radius: between(random, 30, 120),
      });
    }
  }
  return flecks;
}

/** The distance in y between two places in the tile, over the seam if that is shorter. */
function apartY(from: number, to: number, tile: number): number {
  return wrap(to - from + tile / 2, tile) - tile / 2;
}

/** How much sun falls on a place of the floor, from 0 (shade) to 1 (the middle of a fleck). Soft at the edges. */
export function sunAt(point: Point, flecks: Fleck[], tile: number): number {
  let sun = 0;
  for (const { center, radius } of flecks) {
    const distance = Math.hypot(point.x - center.x, apartY(center.y, point.y, tile)) / radius;
    const part = Math.min(Math.max(1 - distance, 0), 1);
    sun = Math.max(sun, part * part * (3 - 2 * part));
  }
  return sun;
}

/**
 * The fallen trunk: a pine that fell long ago, near the left edge, from its broken top end to its sawn end. It is
 * finite: it has two ends, and it lies inside the tile.
 */
export const LOG = { from: { x: 150, y: 760 }, to: { x: 540, y: 1440 }, radius: 58 };

/** The mound of the wood ants, near the right edge: a large dome of needles. */
export const MOUND = { center: { x: 1350, y: 2280 }, radius: 185 };

/** The distance of a place from the fallen trunk (from the line of its middle), in field units. */
export function fromLog(point: Point): number {
  const dx = LOG.to.x - LOG.from.x;
  const dy = LOG.to.y - LOG.from.y;
  const length = dx * dx + dy * dy;
  const part = Math.min(
    Math.max(((point.x - LOG.from.x) * dx + (point.y - LOG.from.y) * dy) / length, 0),
    1,
  );
  return Math.hypot(point.x - (LOG.from.x + dx * part), point.y - (LOG.from.y + dy * part));
}

/** True if a thing of the size `reach` at this place leaves the trunk and the mound free. */
export function leavesFree(point: Point, reach: number, tile: number): boolean {
  const mound = Math.hypot(point.x - MOUND.center.x, apartY(MOUND.center.y, point.y, tile));
  return fromLog(point) > LOG.radius + reach + 10 && mound > MOUND.radius + reach + 10;
}

/**
 * The trails of the wood ants. They come out of holes at the foot of the mound and walk to the aphids on the trees
 * outside the field, to the fallen trunk and across the floor. They carry needles and prey back to the mound. A wood
 * ant trail is busy: the ants walk close behind each other. The points can be out of the tile: the floor repeats.
 */
export function forestTrails(random: () => number): Trail[] {
  const { center, radius } = MOUND;
  const targets: { angle: number; end: Point }[] = [
    // Up the right edge, out of the field, to a tree.
    { angle: -1.4, end: { x: FIELD.width + 40, y: center.y - 760 } },
    // Down and out of the field at the right edge.
    { angle: 1.2, end: { x: FIELD.width + 40, y: center.y + 620 } },
    // Up to the left, across the floor, to the sawn end of the trunk.
    { angle: -2.35, end: { x: LOG.to.x + 50, y: LOG.to.y + 30 } },
  ];
  return targets.map(({ angle, end }) => {
    const hole = away(center, angle, radius * 0.95);
    const out = away(center, angle, radius + 40);
    const bend = between(random, -90, 90);
    const control = [
      hole,
      out,
      away({ x: (out.x + end.x) / 2, y: (out.y + end.y) / 2 }, angle + Math.PI / 2, bend),
      end,
    ];
    return trailAlong(smoothPath(control, 18), {
      gap: 7,
      ends: "turn",
      speed: between(random, 15, 19),
      opacity: 1,
      spacing: { least: 10, most: 24 },
      carriers: 0.45,
      load: "grain",
      carried: "back",
      walker: "ant",
      gait: null,
    });
  });
}

/**
 * The scales of a pine cone that lies on its side, along x from its base (-length/2) to its tip (length/2): rows of
 * scales that go around it, a little turned from row to row. Each scale has its middle and its size; the scales of
 * the middle of the cone are the largest. The list goes from the base to the tip.
 */
export function coneScales(
  length: number,
  wide: number,
  rows: number,
): { center: Point; size: number }[] {
  const scales: { center: Point; size: number }[] = [];
  for (let row = 0; row < rows; row++) {
    const part = (row + 0.5) / rows;
    const x = -length / 2 + part * length;
    const half = (wide / 2) * Math.sin(Math.PI * Math.min(part * 1.15, 1));
    const perRow = 3;
    for (let index = 0; index < perRow; index++) {
      const across = -1 + (2 * (index + 0.5 + (row % 2) * 0.5)) / perRow;
      scales.push({
        center: { x, y: across * half * 0.8 },
        size: Math.max(half * 0.55, 2),
      });
    }
  }
  return scales;
}

/**
 * The light on a dome at the place (`u`, `v`) of its outline (-1 to 1 from its middle, x to the right and y down),
 * from 0 (in the shade) to 1. The dome is a half ball; the light comes from the top left and from above, as the light
 * of the figures. Out of the outline, the light is 0.
 */
export function domeLight(u: number, v: number): number {
  const rest = 1 - u * u - v * v;
  if (rest < 0) return 0;
  const height = Math.sqrt(rest);
  const light = { x: -0.5, y: -0.6, z: 0.62 };
  const length = Math.hypot(light.x, light.y, light.z);
  return Math.max((u * light.x + v * light.y + height * light.z) / length, 0);
}

/**
 * The entrances of the mound: holes on its upper slopes, in units of its radius from its middle. The ants come out of
 * one and go into another.
 */
export const MOUND_HOLES = [
  { x: -0.35, y: -0.42 },
  { x: 0.2, y: -0.55 },
  { x: 0.48, y: -0.05 },
  { x: -0.55, y: 0.12 },
  { x: 0.05, y: 0.3 },
  { x: -0.12, y: -0.08 },
] as const satisfies readonly Point[];

/**
 * The ants on the mound: short trails over its surface from one entrance to another. They make the mound swarm, as a
 * mound of wood ants does in the sun.
 */
export function moundTrails(random: () => number): Trail[] {
  const { center, radius } = MOUND;
  const at = (hole: Point): Point => ({
    x: center.x + hole.x * radius,
    y: center.y + hole.y * radius,
  });
  const [one, two, three, four, five, six] = MOUND_HOLES;
  const pairs: [Point, Point][] = [
    [one, two],
    [two, three],
    [three, five],
    [four, six],
    [six, one],
    [five, four],
  ];
  return pairs.map(([from, to]) => {
    const start = at(from);
    const end = at(to);
    const middle = away(
      { x: (start.x + end.x) / 2, y: (start.y + end.y) / 2 },
      Math.atan2(end.y - start.y, end.x - start.x) + Math.PI / 2,
      between(random, -30, 30),
    );
    return trailAlong(smoothPath([start, middle, end], 12), {
      gap: 6,
      ends: "holes",
      speed: between(random, 13, 18),
      opacity: 1,
      spacing: { least: 8, most: 20 },
      carriers: 0.3,
      load: "grain",
      carried: "out",
      walker: "ant",
      gait: null,
    });
  });
}
