import { away, between, type Point } from "./paint-shapes.ts";

/**
 * The math of the painted autumn garden only: the outlines of a maple leaf, of an oak leaf and of the spines of a
 * chestnut husk, and the colors of the fallen leaves. It has no canvas calls.
 * All lengths are in field units. x goes to the right and y goes down, as on a canvas.
 */

/** A color of the painting as its three HSL values: the hue in degrees, the saturation and the lightness in percent. */
export type Tone = { hue: number; saturation: number; lightness: number };

/**
 * The colors of the fallen leaves: dark red, rust, a dull orange, brown and an olive brown that was green. They are
 * matte and darker than the figures. The enemy shots are hot pink and the pollen is golden: no leaf has a pink or a
 * golden color. Many enemies are red brown (the flying ant is about 14, 61 %, 43 %): the leaves are darker and have
 * less color, so that an ant on a leaf stays easy to see.
 */
export const LEAF_TONES: Tone[] = [
  { hue: 4, saturation: 44, lightness: 25 },
  { hue: 10, saturation: 48, lightness: 28 },
  { hue: 18, saturation: 50, lightness: 30 },
  { hue: 24, saturation: 52, lightness: 32 },
  { hue: 28, saturation: 36, lightness: 24 },
  { hue: 34, saturation: 30, lightness: 22 },
  { hue: 50, saturation: 24, lightness: 22 },
];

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

/**
 * The right half of a maple leaf, from the tip of the main lobe to the stalk. x goes to the right side of the leaf,
 * y goes to its tip. The middle of the leaf is at (0, 0), and the tip of the main lobe is at (0, 1).
 * The half has three lobes with a tooth at each side: the main lobe, a side lobe and a short low lobe.
 */
const MAPLE_HALF: Point[] = [
  { x: 0, y: 1 },
  { x: 0.11, y: 0.76 },
  { x: 0.24, y: 0.8 },
  { x: 0.19, y: 0.55 },
  { x: 0.13, y: 0.34 },
  { x: 0.36, y: 0.42 },
  { x: 0.5, y: 0.58 },
  { x: 0.56, y: 0.44 },
  { x: 0.86, y: 0.5 },
  { x: 0.66, y: 0.28 },
  { x: 0.74, y: 0.18 },
  { x: 0.52, y: 0.12 },
  { x: 0.3, y: 0.02 },
  { x: 0.5, y: -0.1 },
  { x: 0.6, y: -0.3 },
  { x: 0.38, y: -0.24 },
  { x: 0.2, y: -0.2 },
  { x: 0.08, y: -0.14 },
];

/** The place of the stalk of a maple leaf, in the units of `MAPLE_HALF`. */
const MAPLE_STALK: Point = { x: 0, y: -0.08 };

/** The tips of the five lobes of a maple leaf, in the units of `MAPLE_HALF`: the veins go to them. */
const MAPLE_TIPS: Point[] = [
  { x: 0, y: 1 },
  { x: 0.86, y: 0.5 },
  { x: -0.86, y: 0.5 },
  { x: 0.6, y: -0.3 },
  { x: -0.6, y: -0.3 },
];

/** The outline of a leaf with its veins: the veins go from the middle to the tips of the lobes. */
export type LobedLeaf = { outline: Point[]; middle: Point; veins: Point[][] };

/**
 * The outline of a maple leaf, seen from above: five pointed lobes with teeth, and the stalk between the two low
 * lobes. The middle of the leaf is at `middle`. The main lobe points in the direction `angle`. `length` is the
 * distance from the middle to the tip of the main lobe. Each point moves a little at random (`wobble`, a part of
 * the length), so that no two leaves are the same. The tip of the main lobe does not move.
 */
export function mapleLeaf(
  random: () => number,
  middle: Point,
  angle: number,
  length: number,
  wobble = 0.03,
): LobedLeaf {
  const along = { x: Math.cos(angle), y: Math.sin(angle) };
  const side = { x: -along.y, y: along.x };
  const at = (point: Point): Point => ({
    x: middle.x + (along.x * point.y + side.x * point.x) * length,
    y: middle.y + (along.y * point.y + side.y * point.x) * length,
  });
  const left = [...MAPLE_HALF].reverse().map((point) => ({ x: -point.x, y: point.y }));
  const template = [...MAPLE_HALF, MAPLE_STALK, ...left.slice(0, -1)];
  const outline = template.map((point, index) =>
    at({
      x: point.x + (index === 0 ? 0 : between(random, -wobble, wobble)),
      y: point.y + (index === 0 ? 0 : between(random, -wobble, wobble)),
    }),
  );
  const veins = MAPLE_TIPS.map((tip) => [middle, at({ x: tip.x * 0.8, y: tip.y * 0.8 })]);
  // The stalk is a vein too: it goes from the middle out between the two low lobes.
  veins.push([middle, at({ x: 0, y: -0.4 })]);
  return { outline, middle, veins };
}

/**
 * The outline of an oak leaf, seen from above: a long leaf with round lobes at the two sides. It grows from its
 * stalk at `base` in the direction `angle`. `width` is its largest width. `lobes` is the number of lobes at each
 * side. Each side has `steps` points. The outline starts and ends at the base: the left side, then the right side.
 */
export function oakLeaf(
  base: Point,
  angle: number,
  length: number,
  width: number,
  lobes: number,
  steps: number,
): LobedLeaf {
  const along = { x: Math.cos(angle), y: Math.sin(angle) };
  const side = { x: -along.y, y: along.x };
  const at = (forward: number, sideways: number): Point => ({
    x: base.x + along.x * forward * length + side.x * sideways,
    y: base.y + along.y * forward * length + side.y * sideways,
  });
  const half = (part: number): number => {
    // Narrow at the stalk, widest after the middle, round at the tip.
    const body = Math.sin(Math.PI * part) ** 0.7 * (0.75 + 0.25 * part);
    // Round lobes with cuts between them.
    const lobe = 0.62 + 0.38 * Math.abs(Math.sin(lobes * Math.PI * part));
    return (width / 2) * body * lobe;
  };
  const parts = Array.from({ length: steps }, (_, index) => index / (steps - 1));
  const left = parts.map((part) => at(part, half(part)));
  const right = [...parts].reverse().map((part) => at(part, -half(part)));
  const veins = Array.from({ length: lobes }, (_, index) => (index + 0.5) / lobes).flatMap(
    (part) => [
      [at(part * 0.85, 0), at(part, half(part) * 0.8)],
      [at(part * 0.85, 0), at(part, -half(part) * 0.8)],
    ],
  );
  veins.unshift([at(0, 0), at(0.96, 0)]);
  return { outline: [...left, ...right], middle: at(0.5, 0), veins };
}

/**
 * A twig: a line with gentle bends that starts at `start` and goes about in the direction `angle`. Each part turns a
 * little from the part before. Returns `steps + 1` points.
 */
export function twig(
  random: () => number,
  start: Point,
  angle: number,
  length: number,
  steps: number,
): Point[] {
  const points = [start];
  let place = start;
  let heading = angle;
  for (let step = 0; step < steps; step++) {
    heading += between(random, -0.3, 0.3);
    place = away(place, heading, length / steps);
    points.push(place);
  }
  return points;
}

/**
 * The spines of a chestnut husk: short lines that point out from its edge. Each spine starts at `radius` from the
 * center and ends at `radius + length`, in a random direction near the direction away from the center.
 */
export function huskSpines(
  random: () => number,
  center: Point,
  radius: number,
  length: number,
  count: number,
): Point[][] {
  return Array.from({ length: count }, (_, index) => {
    const around = (2 * Math.PI * (index + random() * 0.6)) / count;
    const start = away(center, around, radius * between(random, 0.75, 1));
    return [
      start,
      away(start, around + between(random, -0.5, 0.5), length * between(random, 0.6, 1)),
    ];
  });
}
