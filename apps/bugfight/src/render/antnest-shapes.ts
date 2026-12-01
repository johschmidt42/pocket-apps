import { away, between, FULL, type Point, type Tone } from "./paint-shapes.ts";

/**
 * The math of the painted ant nest only: the plan of the side chambers and the tunnels, the line of the walls, the
 * C shape of a larva, the outline of a grain, a heap of small things, a root, and the colors of the earth, the brood
 * and the stores. It has no canvas calls.
 * All lengths are in field units. x goes to the right and y goes down, as on a canvas.
 */

/**
 * The colors of the floor of the chamber: a dark gray brown loam, packed by many feet. Many enemies are rust red or
 * golden brown (the flying ant is about 14, 61 %, 43 %): the loam is much darker and has much less color, so that they
 * stay easy to see. No loam color is pink (the enemy shots) or golden (the pollen).
 */
export const LOAM_TONES: Tone[] = [
  { hue: 28, saturation: 12, lightness: 21 },
  { hue: 32, saturation: 10, lightness: 23 },
  { hue: 24, saturation: 12, lightness: 20 },
  { hue: 36, saturation: 9, lightness: 22 },
  { hue: 30, saturation: 11, lightness: 19 },
];

/**
 * The colors of the sand and the light loam at the foot of the walls: lighter than the floor, but still darker and
 * duller than the brown enemies. They are at the edges of the field only.
 */
export const SAND_TONES: Tone[] = [
  { hue: 34, saturation: 20, lightness: 29 },
  { hue: 30, saturation: 18, lightness: 26 },
  { hue: 38, saturation: 16, lightness: 31 },
  { hue: 26, saturation: 17, lightness: 24 },
];

/**
 * The colors of the brood: the eggs, the larvae and the pupae. They are a dull cream, much darker and duller than the
 * seeds that Seven shoots (`#f3d39a`: about 38, 79 %, 78 %), so that no egg looks like one of his shots.
 */
export const BROOD_TONES: Tone[] = [
  { hue: 44, saturation: 18, lightness: 56 },
  { hue: 40, saturation: 20, lightness: 52 },
  { hue: 48, saturation: 14, lightness: 58 },
];

/**
 * The colors of the seeds and grains in the stores: dull browns and beiges, never golden: a golden grain looks like a
 * grain of pollen.
 */
export const SEED_TONES: Tone[] = [
  { hue: 30, saturation: 30, lightness: 30 },
  { hue: 34, saturation: 26, lightness: 36 },
  { hue: 24, saturation: 32, lightness: 24 },
  { hue: 38, saturation: 22, lightness: 38 },
  { hue: 20, saturation: 26, lightness: 20 },
];

/** What a side chamber holds. */
export type ChamberKind = "eggs" | "larvae" | "pupae" | "seeds";
const KINDS: ChamberKind[] = ["eggs", "seeds", "pupae", "larvae", "seeds", "pupae"];

/** A small side chamber in a wall: an oval hollow at the side of the field. */
export type Chamber = { center: Point; radiusX: number; radiusY: number; kind: ChamberKind };

/** A tunnel that leads away from the chamber at a side of the field: its middle on the wall and its width. */
export type Tunnel = { y: number; right: boolean; width: number };

/** The plan of the nest: the side chambers and the tunnels at the two sides. */
export type NestPlan = { chambers: Chamber[]; tunnels: Tunnel[] };

/**
 * The plan of the nest: `perSide` side chambers at each side, one in each equal part of the tile, and a tunnel in the
 * middle between each two chambers of a side. A chamber and a tunnel never touch, also at the seam of the tile. The
 * middle of the field stays free: it is the large chamber, the place of the fight.
 */
export function nestPlan(
  random: () => number,
  width: number,
  tile: number,
  perSide: number,
): NestPlan {
  const slot = tile / perSide;
  const chambers: Chamber[] = [];
  const tunnels: Tunnel[] = [];
  let kind = Math.floor(random() * KINDS.length);
  for (const right of [false, true]) {
    // The other side starts half a part later: the chambers of the two sides are not side by side.
    const offset = right ? slot / 2 : 0;
    const ys = Array.from(
      { length: perSide },
      (_, index) => (offset + (index + between(random, 0.4, 0.6)) * slot) % tile,
    );
    ys.sort((one, other) => one - other);
    for (const y of ys) {
      const inset = between(random, 225, 255);
      chambers.push({
        center: { x: right ? width - inset : inset, y },
        radiusX: between(random, 80, 100),
        radiusY: between(random, 0.18, 0.25) * slot,
        kind: KINDS[kind % KINDS.length] ?? "eggs",
      });
      kind += 1;
    }
    ys.forEach((y, index) => {
      const next = ys[index + 1] ?? (ys[0] ?? 0) + tile;
      tunnels.push({
        y: ((y + next) / 2) % tile,
        right,
        width: between(random, 0.2, 0.26) * slot,
      });
    });
  }
  return { chambers, tunnels };
}

/**
 * The distance of the foot of a wall from the edge of the field at the height `y`: it waves between about 180 and 240
 * field units. The wave closes after one tile: the wall has no seam. `phase` gives each wall its own wave.
 */
export function wallFoot(y: number, tile: number, phase: number): number {
  const turn = (FULL * y) / tile;
  return 210 + 20 * Math.sin(2 * turn + phase) + 9 * Math.sin(5 * turn + 2.3 * phase);
}

/** A part of a larva: a ring of its body. */
export type Segment = { center: Point; radius: number };

/**
 * A larva from above: a fat white grub, curled into a C. Its `count` rings lie on an arc around `center`. The rings in
 * the middle are the thickest, the head end is the thinnest. `size` is the radius of the arc, `angle` turns the C.
 */
export function larva(center: Point, angle: number, size: number, count: number): Segment[] {
  return Array.from({ length: count }, (_, index) => {
    const part = index / (count - 1);
    // The C has an opening of about 100 degrees.
    const around = angle + 0.9 + part * (FULL - 1.8);
    const thick = 0.5 + 0.5 * Math.sin(Math.PI * (0.15 + 0.75 * part));
    return { center: away(center, around, size), radius: size * 0.55 * thick };
  });
}

/**
 * The outline of a grain or a seed from above: a long oval with two pointed ends, in the direction `angle`. It has
 * `corners` points. No point is farther from `center` than half of `length`.
 */
export function grain(
  center: Point,
  angle: number,
  length: number,
  breadth: number,
  corners: number,
): Point[] {
  const cos = Math.cos(angle);
  const sin = Math.sin(angle);
  return Array.from({ length: corners }, (_, index) => {
    const around = (FULL * index) / corners;
    const along = (Math.cos(around) * length) / 2;
    // The sides are full in the middle and come to a point at the two ends.
    const side = ((Math.sin(around) * breadth) / 2) * Math.abs(Math.sin(around)) ** 0.3;
    return { x: center.x + along * cos - side * sin, y: center.y + along * sin + side * cos };
  });
}

/**
 * The places of `count` small things in a heap around `middle`: more of them near the middle, none farther than
 * `reach` (as an oval: `squash` makes it flat). The list is sorted from the top down: the painter paints a thing lower
 * in the picture in front of the things above it.
 */
export function heap(
  random: () => number,
  middle: Point,
  reach: number,
  squash: number,
  count: number,
): Point[] {
  const places = Array.from({ length: count }, () => {
    const around = random() * FULL;
    const far = reach * random() ** 0.7;
    return { x: middle.x + Math.cos(around) * far, y: middle.y + Math.sin(around) * far * squash };
  });
  return places.sort((one, other) => one.y - other.y);
}

/** A root: its points and the width at each point. */
export type Root = { points: Point[]; widths: number[] };

/**
 * A root that grows out of a wall: a line that starts at `start`, goes about in the direction `angle` and wanders a
 * little to the sides. It is `thick` wide at the wall and gets thinner to its tip. Returns `steps + 1` points.
 */
export function root(
  random: () => number,
  start: Point,
  angle: number,
  length: number,
  thick: number,
  steps: number,
): Root {
  const points = [start];
  const widths = [thick];
  let place = start;
  let heading = angle;
  for (let step = 1; step <= steps; step++) {
    heading += between(random, -0.35, 0.35);
    place = away(place, heading, length / steps);
    points.push(place);
    widths.push(thick * (1 - 0.85 * (step / steps)));
  }
  return { points, widths };
}
