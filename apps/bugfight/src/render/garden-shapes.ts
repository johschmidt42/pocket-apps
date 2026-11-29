import { FIELD } from "../sim/field.ts";

/**
 * The math of the painted garden: places, outlines and colors. It has no canvas calls.
 * All lengths are in field units. x goes to the right and y goes down, as on a canvas.
 */

/** A place in a layer of the garden. */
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

/** A CSS color. `hue` is in degrees, the three other values are from 0 to 100, 100 and 1. */
export function hsl(hue: number, saturation: number, lightness: number, alpha = 1): string {
  return `hsla(${hue.toFixed(0)}, ${saturation.toFixed(0)}%, ${lightness.toFixed(1)}%, ${alpha.toFixed(2)})`;
}

/** A random number from `low` to `high`. */
export function between(random: () => number, low: number, high: number): number {
  return low + random() * (high - low);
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
 * The middle of the garden path at the height `y`. The path swings to the left and to the right
 * of the middle of the field and fits at the seam.
 */
export function pathCenter(y: number, tile: number): number {
  const turn = (2 * Math.PI * y) / tile;
  return FIELD.width / 2 + 330 * Math.sin(turn + 1.3) + 110 * Math.sin(2 * turn + 4.1);
}

/**
 * How much sun a place gets, from 0 (shade) to 1 (sun). The value changes slowly from place to place
 * and fits at the seam. The painter makes plants in the sun lighter and warmer.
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
