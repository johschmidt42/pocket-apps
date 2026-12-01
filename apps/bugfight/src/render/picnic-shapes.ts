import { away, between, FULL, type Point, type Tone } from "./paint-shapes.ts";

/**
 * The math of the painted picnic only: the edges of the blanket, its checks, its folds, a bunch of grapes, the
 * pieces of a knocked-over cup and the colors. It has no canvas calls.
 * All lengths are in field units. x goes to the right and y goes down, as on a canvas.
 */

/**
 * The colors of the blanket: a dull cream and a dull dark blue, as a gingham picnic blanket. The blanket is darker
 * than the figures: Seven is red, many enemies are red brown, the enemy shots are hot pink and the pollen is golden.
 * Thus the blanket is blue and cream, not red and white, and its cream is gray and dull.
 */
export const BLANKET_TONES = {
  cream: { hue: 40, saturation: 16, lightness: 40 },
  blue: { hue: 216, saturation: 34, lightness: 24 },
  hem: { hue: 218, saturation: 32, lightness: 17 },
} satisfies Record<string, Tone>;

/** The colors of the lawn around the blanket: the green of the garden, a little darker. */
export const LAWN_TONES: Tone[] = [
  { hue: 104, saturation: 34, lightness: 20 },
  { hue: 112, saturation: 30, lightness: 17 },
  { hue: 96, saturation: 30, lightness: 23 },
];

/** The colors of the food and of the things on the blanket. None is pink and none is golden. */
export const FOOD_TONES = {
  plate: { hue: 210, saturation: 8, lightness: 74 },
  bread: { hue: 30, saturation: 48, lightness: 54 },
  crumb: { hue: 32, saturation: 38, lightness: 52 },
  crust: { hue: 24, saturation: 50, lightness: 34 },
  lettuce: { hue: 100, saturation: 55, lightness: 40 },
  cheese: { hue: 42, saturation: 40, lightness: 64 },
  chocolate: { hue: 18, saturation: 38, lightness: 22 },
  cream: { hue: 36, saturation: 30, lightness: 80 },
  grape: { hue: 262, saturation: 30, lightness: 30 },
  apple: { hue: 86, saturation: 50, lightness: 42 },
  cup: { hue: 178, saturation: 32, lightness: 50 },
  juice: { hue: 30, saturation: 42, lightness: 44 },
  napkin: { hue: 204, saturation: 16, lightness: 72 },
  metal: { hue: 210, saturation: 6, lightness: 58 },
  wicker: { hue: 32, saturation: 38, lightness: 34 },
} satisfies Record<string, Tone>;

/**
 * The left or the right edge of the blanket at the height `y`, as x. The edge waves a little, as cloth on grass.
 * The waves repeat exactly after `tile`: the edge has no seam. `phase` makes each edge its own.
 */
export function blanketEdge(y: number, right: boolean, tile: number, phase: number): number {
  const base = right ? 1390 : 210;
  const turn = (FULL * y) / tile;
  const wave = 16 * Math.sin(2 * turn + phase) + 7 * Math.sin(5 * turn + 2 * phase);
  return base + (right ? -wave : wave);
}

/** The width of one stripe of the checks, and the distance from one stripe to the next. */
export const CHECK = 40;
export const CHECK_PERIOD = 80;

/**
 * The stripes of the checks across the blanket: the tops of the stripes from 0 to `tile`. The tile holds a whole
 * number of stripes, so that the checks have no seam.
 */
export function checkStripes(tile: number): number[] {
  const count = Math.round(tile / CHECK_PERIOD);
  return Array.from({ length: count }, (_, index) => (index * tile) / count);
}

/**
 * The light of the folds of the blanket at the height `y`, from -1 (in the shade of a fold) to 1 (on the top of a
 * fold). The folds are long and soft, and they repeat exactly after `tile`.
 */
export function foldLight(y: number, tile: number, phase: number): number {
  const turn = (FULL * y) / tile;
  return 0.65 * Math.sin(3 * turn + phase) + 0.35 * Math.sin(7 * turn + 1.7 * phase);
}

/** A small round piece (a grape, a crumb): its middle and its radius. */
export type Dot = { center: Point; radius: number };

/**
 * A bunch of grapes from above: `count` grapes around `center`, a long bunch in the direction `angle`. No grape
 * overlaps another one more than a little (from above, the grapes of a bunch hide each other a little), and the stem
 * is at the top end. A bunch that is full stops early: it can have fewer grapes.
 */
export function grapeBunch(
  random: () => number,
  center: Point,
  angle: number,
  count: number,
): Dot[] {
  const grapes: Dot[] = [];
  let tries = 0;
  while (grapes.length < count && tries < count * 40) {
    tries += 1;
    const along = between(random, -1, 1);
    // The bunch is wide at its top and narrow at its bottom.
    const wide = 26 * (1.1 - 0.45 * (along + 1));
    const place = away(
      away(center, angle, along * 40),
      angle + Math.PI / 2,
      between(random, -wide, wide),
    );
    const radius = between(random, 6.5, 8);
    const free = grapes.every(
      (grape) =>
        Math.hypot(grape.center.x - place.x, grape.center.y - place.y) > grape.radius + radius - 4,
    );
    if (free) grapes.push({ center: place, radius });
  }
  return grapes;
}

/**
 * The crumbs around a piece of food: `count` small pieces in a ring from `near` to `far` around `center`, with their
 * sizes.
 */
export function crumbsAround(
  random: () => number,
  center: Point,
  near: number,
  far: number,
  count: number,
): Dot[] {
  return Array.from({ length: count }, () => ({
    center: away(center, random() * FULL, between(random, near, far)),
    radius: between(random, 1.5, 4),
  }));
}
