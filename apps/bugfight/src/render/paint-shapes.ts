import { FIELD } from "../sim/field.ts";

/**
 * The math of the painted backgrounds that all scenes use: places, outlines and colors. It has no canvas calls.
 * All lengths are in field units. x goes to the right and y goes down, as on a canvas.
 * The math of one scene only is in its own module, for example `garden-shapes.ts`.
 */

/** A full turn, as an angle. */
export const FULL = 2 * Math.PI;

/** A place in a layer of a scene. */
export type Point = { x: number; y: number };

/**
 * The outline of a blade of grass, of a leaf or of a petal. It starts at `left`, goes in a curve
 * to `tip` and comes back in a curve to `right`. `outer` and `inner` are the control points of the two curves.
 */
export type Blade = { left: Point; outer: Point; tip: Point; inner: Point; right: Point };

/** The outline of a broad leaf with a round shape. Each side is one curve with two control points. */
export type Leaf = {
  base: Point;
  outerNear: Point;
  outerFar: Point;
  tip: Point;
  innerFar: Point;
  innerNear: Point;
};

/** One blade of a tuft of grass, before it has an outline. */
export type Stalk = { base: Point; angle: number; length: number; width: number; bend: number };

/** A color of the painting as its three HSL values: the hue in degrees, the saturation and the lightness in percent. */
export type Tone = { hue: number; saturation: number; lightness: number };

/** True if a color looks like an enemy shot: pink, magenta or a light red that goes to pink. */
export function looksPink(tone: Tone): boolean {
  const { hue, saturation, lightness } = tone;
  const magenta = hue >= 285 && hue <= 345 && saturation > 20;
  const lightRed = (hue >= 345 || hue <= 8) && saturation > 35 && lightness > 55;
  return magenta || lightRed;
}

/** True if a color looks like a grain of pollen: a light gold or a bright yellow. */
export function looksGolden(tone: Tone): boolean {
  return tone.hue >= 36 && tone.hue <= 66 && tone.saturation > 45 && tone.lightness > 40;
}

/** A CSS color. `hue` is in degrees, the three other values are from 0 to 100, 100 and 1. */
export function hsl(hue: number, saturation: number, lightness: number, alpha = 1): string {
  return `hsla(${hue.toFixed(0)}, ${saturation.toFixed(0)}%, ${lightness.toFixed(1)}%, ${alpha.toFixed(2)})`;
}

/** A color of a tone, lighter or darker by `lighter` percent. */
export function toneColor(tone: Tone, lighter: number, alpha = 1): string {
  return hsl(tone.hue, tone.saturation, tone.lightness + lighter, alpha);
}

/** A random item of a list, or `fallback` if the list is empty. */
export function pick<Item>(random: () => number, list: Item[], fallback: Item): Item {
  return list[Math.floor(random() * list.length)] ?? fallback;
}

/** A random number from `low` to `high`. */
export function between(random: () => number, low: number, high: number): number {
  return low + random() * (high - low);
}

/** A round thing on the ground (a stone, the entrance of a nest): its middle and its radius. */
export type Spot = { center: Point; radius: number };

/** The distance between two places on a ground that repeats along y after `tile`. It takes the shorter way. */
export function tileDistance(point: Point, other: Point, tile: number): number {
  const dy = Math.abs(point.y - other.y) % tile;
  return Math.hypot(point.x - other.x, Math.min(dy, tile - dy));
}

/**
 * True if a thing of the size `reach` at `point` keeps each spot free: its middle is farther from the middle of each
 * spot than the radius of the spot and half of `reach`. Else a plant grows out of a stone, or hides a nest.
 */
export function clearOf(point: Point, reach: number, spots: Spot[], tile: number): boolean {
  return spots.every((spot) => tileDistance(point, spot.center, tile) >= spot.radius + reach / 2);
}

/** A row of stones along the flight: how many, where the row is, and how much each stone differs. */
export type StoneRow = {
  count: number;
  /** The middle of the row at the height `y`. */
  rowAt: (y: number) => number;
  /** The largest distance of a stone from the middle of the row, to each side. */
  jitter: number;
  /** The smallest and the largest radius of a stone. */
  least: number;
  most: number;
};

/** Flat stepping stones in a row along the flight, one after the other, at about even distances in the tile. */
export function stonesAlong(random: () => number, row: StoneRow, tile: number): Spot[] {
  return Array.from({ length: row.count }, (_, index) => {
    const y = ((index + 0.5 + between(random, -0.2, 0.2)) * tile) / row.count;
    return {
      center: { x: row.rowAt(y) + between(random, -row.jitter, row.jitter), y },
      radius: between(random, row.least, row.most),
    };
  });
}

/** The points of lines as spots of the radius `radius`: a thing that keeps them free keeps the lines free. */
export function lineSpots(lines: Point[][], radius: number): Spot[] {
  return lines.flat().map((center) => ({ center, radius }));
}

/**
 * A layer repeats in the direction of the flight after `tile` units. A shape that reaches over the top
 * or the bottom edge of the tile must show a second time at the other edge. Else the layer has a seam.
 * Returns the distances by which the painter must move the shape: always 0, and one tile up or down if necessary.
 * `y` is the center of the shape (from 0 to `tile`), `reach` is its largest distance from the center.
 */
export function wrapShifts(y: number, reach: number, tile: number): number[] {
  const shifts = [0];
  if (y - reach < 0) shifts.push(tile);
  if (y + reach > tile) shifts.push(-tile);
  return shifts;
}

/**
 * How much sun a place gets, from 0 (shade) to 1 (sun). The value changes slowly from place to place
 * and fits at the seam. The painter makes the ground and the plants in the sun lighter and warmer.
 */
export function lightAt(x: number, y: number, tile: number): number {
  const turn = (2 * Math.PI * y) / tile;
  const wave =
    Math.sin(x * 0.0041 + 1.7 + 1.3 * Math.sin(turn)) +
    Math.sin(2 * turn + x * 0.0027 + 0.6) +
    0.6 * Math.sin(3 * turn - x * 0.0063 + 2.9);
  return Math.min(Math.max(0.5 + wave / 4.4, 0), 1);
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
 * The direction of the brush at a place, as an angle. Near places have near directions, as if a wind
 * combed the grass. It fits at the seam.
 */
export function flowAt(x: number, y: number, tile: number): number {
  const turn = (2 * Math.PI * y) / tile;
  return 1.1 * Math.sin(2 * turn + x * 0.0042) + 0.8 * Math.sin(x * 0.0061 + 1 + turn);
}

/** A place at a distance from a center, in the direction of an angle. */
export function away(center: Point, angle: number, distance: number): Point {
  return { x: center.x + Math.cos(angle) * distance, y: center.y + Math.sin(angle) * distance };
}

/** A random place near a center, not farther than `reach` to each side. It stays in the tile. */
export function near(random: () => number, center: Point, reach: number, tile: number): Point {
  return {
    x: center.x + between(random, -reach, reach),
    y: (center.y + between(random, -reach, reach) + tile) % tile,
  };
}

/**
 * A copy of a spot, made smaller or larger around `center` by the factor `scale` and then moved by `by`.
 * The painter uses it for the shade and the light of a stone.
 */
export function moved(corners: Point[], center: Point, scale: number, by: Point): Point[] {
  return corners.map((corner) => ({
    x: center.x + (corner.x - center.x) * scale + by.x,
    y: center.y + (corner.y - center.y) * scale + by.y,
  }));
}

/**
 * The corners of a spot with an uneven edge around a center. The painter joins them with curves.
 * `wobble` is from 0 (a circle) to 1. `squash` makes the spot flat, `angle` turns it.
 */
export function blob(
  random: () => number,
  center: Point,
  radius: number,
  wobble: number,
  corners: number,
  squash = 1,
  angle = 0,
): Point[] {
  const cos = Math.cos(angle);
  const sin = Math.sin(angle);
  return Array.from({ length: corners }, (_, index) => {
    const around = (2 * Math.PI * index) / corners;
    const far = radius * (1 + wobble * (random() * 2 - 1));
    const x = Math.cos(around) * far;
    const y = Math.sin(around) * far * squash;
    return { x: center.x + x * cos - y * sin, y: center.y + x * sin + y * cos };
  });
}

/**
 * The outline of a blade that grows from `base` in the direction `angle`.
 * `baseWidth` is its width at the base and `width` its width in the middle. A petal or a leaf has
 * a narrow base and a wide middle. `bend` moves the middle to the side: the blade curves.
 */
export function blade(
  base: Point,
  angle: number,
  length: number,
  baseWidth: number,
  width: number,
  bend: number,
): Blade {
  const along = { x: Math.cos(angle), y: Math.sin(angle) };
  const side = { x: -along.y, y: along.x };
  const at = (forward: number, sideways: number): Point => ({
    x: base.x + along.x * forward + side.x * sideways,
    y: base.y + along.y * forward + side.y * sideways,
  });
  // A curve passes its control point at half of the distance. Thus the control points are twice as far out.
  const reach = width - baseWidth / 4;
  return {
    left: at(0, baseWidth / 2),
    outer: at(length / 2, 2 * bend + reach),
    tip: at(length, 0),
    inner: at(length / 2, 2 * bend - reach),
    right: at(0, -baseWidth / 2),
  };
}

/** `count` angles around a full circle, with about the same distance between them. `jitter` is from 0 to 1. */
export function fan(random: () => number, count: number, jitter: number): number[] {
  const step = (2 * Math.PI) / count;
  const start = random() * 2 * Math.PI;
  return Array.from(
    { length: count },
    (_, index) => start + step * (index + jitter * (random() - 0.5)),
  );
}

/**
 * The outline of a broad leaf that grows from `base` in the direction `angle`.
 * `width` is its width at the widest place, which is nearer to the base than to the tip.
 */
export function leaf(
  base: Point,
  angle: number,
  length: number,
  width: number,
  bend: number,
): Leaf {
  const along = { x: Math.cos(angle), y: Math.sin(angle) };
  const side = { x: -along.y, y: along.x };
  const at = (forward: number, sideways: number): Point => ({
    x: base.x + along.x * length * forward + side.x * sideways,
    y: base.y + along.y * length * forward + side.y * sideways,
  });
  return {
    base,
    outerNear: at(0.08, bend * 0.5 + width * 0.62),
    outerFar: at(0.72, bend + width * 0.7),
    tip: at(1, 0),
    innerFar: at(0.72, bend - width * 0.7),
    innerNear: at(0.08, bend * 0.5 - width * 0.62),
  };
}

/**
 * The blades of one tuft of grass, seen from above. Most blades lean in the direction `lean`,
 * as if a wind combed them. A blade at the side of the tuft is shorter and curves away from the middle.
 * `spread` is the largest angle between a blade and the direction of the tuft. Some blades do not obey.
 */
export function tuft(
  random: () => number,
  center: Point,
  lean: number,
  spread: number,
  count: number,
  length: number,
  width: number,
): Stalk[] {
  return Array.from({ length: count }, () => {
    const stray = random() < 0.15;
    // The sum of two random numbers: most blades are near the middle of the tuft.
    const off = stray ? (random() * 2 - 1) * Math.PI : (random() + random() - 1) * spread;
    const part = Math.min(Math.abs(off) / spread, 1);
    const own = length * between(random, 0.6, 1) * (1 - 0.35 * part);
    const far = random() * width;
    const around = random() * 2 * Math.PI;
    return {
      base: { x: center.x + Math.cos(around) * far, y: center.y + Math.sin(around) * far },
      angle: lean + off,
      length: own,
      width: width * between(random, 0.75, 1.1),
      bend: own * (0.2 * Math.sign(off) * part + between(random, -0.07, 0.07)),
    };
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
 * The outline of a heart-shaped leaf, as a sunflower or a moonflower has. The leaf grows from its stalk at `base` in the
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

/** The middle of a heart-shaped leaf: the place from which its edge is measured. See `heartLeaf` for the values. */
export function heartMiddle(base: Point, angle: number, length: number, bend: number): Point {
  return onLeaf(base, angle, length, bend)(LEAF_MIDDLE, 0);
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
 * The parts of the edge of a round leaf that face the sky at the top left, moved inward by the factor `scale`.
 * The painter draws a light line along them: the edge bends up a little, or the moon lights it.
 * `outline` comes from `lilyPad()` of the pond or from `heartLeaf()`: its first point is not on the round edge
 * (the end of the cut, the stalk), and the function leaves it out.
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
