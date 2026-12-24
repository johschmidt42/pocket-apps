import { FIELD } from "../sim/field.ts";
import { waveAt, type Wave } from "./forest-form-shapes.ts";
import { away, between, FULL, type Point, type Tone } from "./paint-shapes.ts";
import { cloudsOf } from "./water-patterns.ts";

/**
 * The math of the forms of the cave (chapter 8 of the campaign, `CAVE_FORMS`): the relief of a rocky ground with its
 * light, the rock walls, the outlines of crystals, of sheets of silk and of dripstones. It has no canvas calls.
 * All lengths are in field units. x goes to the right and y goes down, as on a canvas.
 */

type Random = () => number;

/** Soft noise from 0 to 1 that repeats after 1 in both directions. */
export type Noise = (u: number, v: number) => number;

/** The numbers of a noise in one direction: a power of two, thus the place in the list is cheap to find. */
const NOISE_SIZE = 256;

/**
 * Noise in several sizes that is cheap to read: it computes a square of numbers one time and then only mixes them. A
 * relief reads it some million times.
 */
export function noiseField(random: Random, across: number, down: number, octaves: number): Noise {
  const clouds = cloudsOf(random, across, down, octaves);
  const values = new Float32Array(NOISE_SIZE * NOISE_SIZE);
  for (let row = 0; row < NOISE_SIZE; row++) {
    for (let column = 0; column < NOISE_SIZE; column++) {
      values[row * NOISE_SIZE + column] = clouds(column / NOISE_SIZE, row / NOISE_SIZE);
    }
  }
  const mask = NOISE_SIZE - 1;
  const at = (column: number, row: number) =>
    values[(row & mask) * NOISE_SIZE + (column & mask)] ?? 0;
  // Mixes the three nearest numbers of a row with a soft curve. A straight mix has a crease at each number, and the light
  // on a relief would show the creases as a grid.
  const inRow = (column: number, row: number, right: number) =>
    at(column - 1, row) * 0.5 * (0.5 - right) ** 2 +
    at(column, row) * (0.75 - right * right) +
    at(column + 1, row) * 0.5 * (0.5 + right) ** 2;
  return (u, v) => {
    const x = u * NOISE_SIZE;
    const y = v * NOISE_SIZE;
    const column = Math.round(x);
    const row = Math.round(y);
    const right = x - column;
    const below = y - row;
    return (
      inRow(column, row - 1, right) * 0.5 * (0.5 - below) ** 2 +
      inRow(column, row, right) * (0.75 - below * below) +
      inRow(column, row + 1, right) * 0.5 * (0.5 + below) ** 2
    );
  };
}

/** A number from 0 (at `from`) to 1 (at `to`) that starts and ends soft. `from` can be larger than `to`. */
export function smoothBetween(from: number, to: number, value: number): number {
  const part = Math.min(Math.max((value - from) / (to - from), 0), 1);
  return part * part * (3 - 2 * part);
}

/** A color as red, green and blue from 0 to 255. */
export type Rgb = [red: number, green: number, blue: number];

/** The color of a tone as red, green and blue. */
export function rgbOf({ hue, saturation, lightness }: Tone): Rgb {
  const light = Math.min(Math.max(lightness / 100, 0), 1);
  const strong = (saturation / 100) * Math.min(light, 1 - light);
  const part = (shift: number) => {
    const at = (shift + (((hue % 360) + 360) % 360) / 30) % 12;
    return 255 * (light - strong * Math.max(-1, Math.min(at - 3, 9 - at, 1)));
  };
  return [part(0), part(8), part(4)];
}

/** The steps of a ramp: so many colors from the dark side of a stone to its lit side. */
const RAMP = 64;

/** The colors of a material from its dark side to its lit side, as a list of red, green and blue. */
export function rampOf(tones: Tone[]): Float32Array {
  const stops = tones.map(rgbOf);
  const ramp = new Float32Array(RAMP * 3);
  for (let step = 0; step < RAMP; step++) {
    const at = (step / (RAMP - 1)) * Math.max(stops.length - 1, 0);
    const low = stops[Math.floor(at)] ?? [0, 0, 0];
    const high = stops[Math.min(Math.floor(at) + 1, stops.length - 1)] ?? low;
    const mix = at - Math.floor(at);
    for (const channel of [0, 1, 2] as const) {
      ramp[step * 3 + channel] = low[channel] * (1 - mix) + high[channel] * mix;
    }
  }
  return ramp;
}

/** What a relief needs for a place: how high the ground is, its material, and how much more light falls on it. */
export type Relief = {
  /** The size of the picture in pixels, and the size of the ground that it shows. */
  pixels: { wide: number; high: number };
  tile: number;
  /** The height of the ground in field units. It must fit at the seam of the tile. */
  height: (x: number, y: number) => number;
  /** The colors of each material, from its dark side to its lit side. */
  ramps: Tone[][];
  /** Which material a place has: 0 is the first ramp. 0.5 is a mix of the first and the second one. */
  material?: (x: number, y: number, height: number) => number;
  /** Where a flat place is on its ramp (0 to 1), and how strongly a slope changes that. */
  flat: number;
  steep: number;
  /** Optional. More light (or less: a negative number) at a place, in parts of the ramp. */
  light?: (x: number, y: number, height: number) => number;
  /** Optional. How much the relief covers a place: 0 is clear, 1 hides all below. Without it, it covers all. */
  cover?: (x: number, y: number) => number;
};

/**
 * Paints a relief as pixels (red, green, blue, alpha): the light comes from the top left. A slope that faces it is
 * lighter, a slope that faces away is darker.
 */
export function reliefPixels(look: Relief): Uint8ClampedArray<ArrayBuffer> {
  const { wide, high } = look.pixels;
  const stepX = FIELD.width / wide;
  const stepY = look.tile / high;
  // One more column and one more row: the slope at the last pixel needs its neighbor.
  const row = wide + 1;
  const heights = new Float32Array(row * (high + 1));
  for (let y = 0; y <= high; y++) {
    for (let x = 0; x <= wide; x++) {
      heights[y * row + x] = look.height(x * stepX, (y % high) * stepY);
    }
  }
  const ramps = look.ramps.map(rampOf);
  const pixels = new Uint8ClampedArray(wide * high * 4);
  const last = ramps.length - 1;
  for (let y = 0; y < high; y++) {
    for (let x = 0; x < wide; x++) {
      const index = y * row + x;
      const height = heights[index] ?? 0;
      const slopeX = ((heights[index + 1] ?? 0) - height) / stepX;
      const slopeY = ((heights[index + row] ?? 0) - height) / stepY;
      const facing = (0.6 * slopeX + 0.8 * slopeY) * look.steep;
      const fieldX = x * stepX;
      const fieldY = y * stepY;
      const shade =
        look.flat +
        (0.62 * facing) / (1 + Math.abs(facing)) +
        (look.light?.(fieldX, fieldY, height) ?? 0);
      const place = Math.round(Math.min(Math.max(shade, 0), 1) * (RAMP - 1)) * 3;
      const material = Math.min(Math.max(look.material?.(fieldX, fieldY, height) ?? 0, 0), last);
      const low = ramps[Math.floor(material)];
      const up = ramps[Math.min(Math.floor(material) + 1, last)];
      const mix = material - Math.floor(material);
      const at = (y * wide + x) * 4;
      for (let channel = 0; channel < 3; channel++) {
        pixels[at + channel] =
          (low?.[place + channel] ?? 0) * (1 - mix) + (up?.[place + channel] ?? 0) * mix;
      }
      pixels[at + 3] = 255 * (look.cover?.(fieldX, fieldY) ?? 1);
    }
  }
  return pixels;
}

/** The rock walls of a form at the two sides: how far they come into the field, and their bends. */
export type Walls = { inset: number; left: Wave[]; right: Wave[] };

/** How far the wall of one side comes into the field at the height `y`. */
export function wallInset(walls: Walls, y: number, tile: number, right: boolean): number {
  return walls.inset + waveAt(y, tile, right ? walls.right : walls.left);
}

/**
 * How far a place is in the rock of the nearer wall, in field units: more than 0 in the wall, less than 0 on the floor.
 * The function keeps the last row: a relief asks for one row after the other.
 */
export function wallDepth(walls: Walls, tile: number): (x: number, y: number) => number {
  let row = Number.NaN;
  let left = 0;
  let right = 0;
  return (x, y) => {
    if (y !== row) {
      row = y;
      left = wallInset(walls, y, tile, false);
      right = wallInset(walls, y, tile, true);
    }
    return Math.max(left - x, right - (FIELD.width - x));
  };
}

/** A cell of a broken ground: the place of its heart, and how it leans (the slope in x and in y). */
type Facet = { x: number; y: number; leanX: number; leanY: number; lift: number };

/**
 * A ground of flat, broken faces, as a floor of rock crystal: each cell is a flat face that leans in its own direction.
 * `size` is about the size of a cell, `lean` its steepest slope.
 */
export function facetField(
  random: Random,
  tile: number,
  size: number,
  lean: number,
): (x: number, y: number) => number {
  const across = Math.ceil(FIELD.width / size) + 2;
  const down = Math.max(Math.round(tile / size), 1);
  const high = tile / down;
  const facets = Array.from({ length: across * down }, (_, index): Facet => {
    const turn = random() * FULL;
    const steep = lean * Math.sqrt(random());
    return {
      x: ((index % across) - 0.5 + between(random, -0.42, 0.42)) * size,
      y: (Math.floor(index / across) + 0.5 + between(random, -0.42, 0.42)) * high,
      leanX: Math.cos(turn) * steep,
      leanY: Math.sin(turn) * steep,
      lift: random() * lean * size * 0.4,
    };
  });
  return (x, y) => {
    const column = Math.floor(x / size) + 1;
    const line = Math.floor(y / high);
    let nearest = Number.POSITIVE_INFINITY;
    let height = 0;
    for (let row = line - 1; row <= line + 1; row++) {
      // The rows go around the seam of the tile.
      const over = Math.floor(row / down);
      for (let cell = Math.max(column - 1, 0); cell <= Math.min(column + 1, across - 1); cell++) {
        const facet = facets[(row - over * down) * across + cell];
        if (facet === undefined) continue;
        const dx = x - facet.x;
        const dy = y - facet.y - over * tile;
        const far = dx * dx + dy * dy;
        if (far >= nearest) continue;
        nearest = far;
        height = facet.lift + dx * facet.leanX + dy * facet.leanY;
      }
    }
    return height;
  };
}

/** The faces of a crystal that lies in its cluster: its three long faces, and the faces of its tip. */
export type Crystal = { faces: Point[][]; tips: Point[][]; tip: Point; outline: Point[] };

/**
 * A crystal from above that leans out of its cluster: a prism from `base` in the direction `angle`, with three long
 * faces that show, and a pointed tip of three faces. `lean` (0 to 1) moves the ridges to one side.
 */
export function crystalOf(
  base: Point,
  angle: number,
  length: number,
  width: number,
  lean: number,
): Crystal {
  const at = (along: number, across: number): Point =>
    away(away(base, angle, along), angle + Math.PI / 2, across);
  const half = width / 2;
  // The edges of the faces across the prism: the two outer edges and the two ridges between them.
  const edges = [-half, -half * (0.42 - 0.3 * lean), half * (0.36 + 0.3 * lean), half];
  const shoulders = [0.8, 0.74, 0.78, 0.84].map((part) => part * length);
  const tip = at(length, half * 0.3 * (lean - 0.5));
  const feet = edges.map((across) => at(0, across * 0.62));
  const tops = edges.map((across, index) => at(shoulders[index] ?? length, across));
  const pairs = [0, 1, 2].map((index) => [index, index + 1] as const);
  const corner = (list: Point[], index: number) => list[index] ?? base;
  return {
    faces: pairs.map(([one, two]) => [
      corner(feet, one),
      corner(tops, one),
      corner(tops, two),
      corner(feet, two),
    ]),
    tips: pairs.map(([one, two]) => [corner(tops, one), tip, corner(tops, two)]),
    tip,
    outline: [corner(feet, 0), corner(tops, 0), tip, corner(tops, 3), corner(feet, 3)],
  };
}

/**
 * The outline of a sheet of silk that hangs between its anchors: between two anchors, its edge bends in to the middle, as
 * a cloth that is pulled at its corners. `sag` is from 0 (straight edges) to 1. The first point of each `steps` points is
 * an anchor.
 */
export function sheetOutline(anchors: Point[], sag: number, steps: number): Point[] {
  const middle = middleOf(anchors);
  return anchors.flatMap((from, index) => {
    const to = anchors[(index + 1) % anchors.length] ?? from;
    return Array.from({ length: steps }, (_, step) => {
      const part = step / steps;
      const pull = sag * 4 * part * (1 - part);
      const x = from.x + (to.x - from.x) * part;
      const y = from.y + (to.y - from.y) * part;
      return { x: x + (middle.x - x) * pull, y: y + (middle.y - y) * pull };
    });
  });
}

/** The middle of some points. */
export function middleOf(points: Point[]): Point {
  const count = Math.max(points.length, 1);
  return {
    x: points.reduce((sum, { x }) => sum + x, 0) / count,
    y: points.reduce((sum, { y }) => sum + y, 0) / count,
  };
}

/** The anchors of a sheet of silk around a center: `count` places at uneven distances around it. */
export function anchorsAround(random: Random, center: Point, reach: Point, count: number): Point[] {
  const start = random() * FULL;
  return Array.from({ length: count }, (_, index) => {
    const turn = start + ((index + between(random, -0.3, 0.3)) / count) * FULL;
    const far = between(random, 0.82, 1.08);
    return {
      x: center.x + Math.cos(turn) * reach.x * far,
      y: center.y + Math.sin(turn) * reach.y * far,
    };
  });
}

/** The rings of a dripstone from above, from its edge to its top: each one with its radius and its middle. */
export type Ring = { radius: number; center: Point };

/**
 * The rings of growth of a dripstone that stands on the ground, seen straight from above: each is a little smaller than
 * the one before, down to a broad flat top. The top is not in the middle of the foot (`off`).
 */
export function dripstoneRings(random: Random, radius: number, count: number): Ring[] {
  const lean = random() * FULL;
  const off = radius * between(random, 0.04, 0.14);
  return Array.from({ length: count }, (_, index) => {
    const part = index / count;
    return {
      radius: radius * (1 - 0.52 * part ** 1.2) * (1 + between(random, -0.025, 0.025)),
      center: away({ x: 0, y: 0 }, lean, off * part),
    };
  });
}

/** Turns a direction of the ground into the units of a thing that is turned by `angle`: for example the way to the light. */
export function turnedBack(way: Point, angle: number): Point {
  const cos = Math.cos(-angle);
  const sin = Math.sin(-angle);
  return { x: way.x * cos - way.y * sin, y: way.x * sin + way.y * cos };
}
