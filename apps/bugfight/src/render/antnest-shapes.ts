import { away, between, FULL, type Point, type Tone } from "./paint-shapes.ts";
import { smoothPath, trailAlong, wrap, type Load, type Trail } from "./workers.ts";

/**
 * The math of the painted ant nest only: the plan of the side chambers and the tunnels, the line of the walls, the
 * outline of the mouth of a tunnel, the trails of the workers, the C shape of a larva, the outline of a grain, a heap
 * of small things, a root, and the colors of the earth, the brood, the stores and the fungus. It has no canvas calls.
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
 * The colors of the patches on the floor: dry sand (lighter and warmer), damp loam (darker) and a cool gray loam. They
 * give the floor some change, and each of them is still much darker and duller than the brown enemies.
 */
export const PATCH_TONES: Tone[] = [
  { hue: 36, saturation: 14, lightness: 26 },
  { hue: 24, saturation: 14, lightness: 14 },
  { hue: 44, saturation: 6, lightness: 20 },
  { hue: 32, saturation: 13, lightness: 25 },
  { hue: 20, saturation: 12, lightness: 15 },
  { hue: 50, saturation: 5, lightness: 21 },
];

/**
 * The colors of the fungus that the ants grow in one side chamber: a dull pale gray, much darker and grayer than the
 * seeds that Seven shoots, and not white.
 */
export const FUNGUS_TONES: Tone[] = [
  { hue: 42, saturation: 8, lightness: 46 },
  { hue: 36, saturation: 6, lightness: 42 },
  { hue: 48, saturation: 7, lightness: 50 },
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
export type ChamberKind = "eggs" | "larvae" | "pupae" | "seeds" | "fungus";
const KINDS: ChamberKind[] = ["eggs", "seeds", "pupae", "larvae", "fungus", "seeds", "pupae"];

/** A small side chamber in a wall: an oval hollow at the side of the field. */
export type Chamber = { center: Point; radiusX: number; radiusY: number; kind: ChamberKind };

/** A tunnel that leads away from the chamber at a side of the field: its middle on the wall and its width. */
export type Tunnel = { y: number; right: boolean; width: number };

/** The plan of the nest: the side chambers and the tunnels at the two sides. */
export type NestPlan = { chambers: Chamber[]; tunnels: Tunnel[] };

/**
 * The plan of the nest: `perSide` side chambers at each side, one in each equal part of the tile, and a tunnel in the
 * middle between each two chambers of a side. A chamber and a tunnel never touch, also at the seam of the tile. The
 * middle of the field stays free: it is the large chamber, the place of the fight. `foot` gives the distance of the
 * foot of a wall from the edge of the field at a height: a chamber lies a little in front of it.
 */
export function nestPlan(
  random: () => number,
  width: number,
  tile: number,
  perSide: number,
  kinds: ChamberKind[] = KINDS,
  foot: (y: number, right: boolean) => number = () => 210,
): NestPlan {
  const slot = tile / perSide;
  const chambers: Chamber[] = [];
  const tunnels: Tunnel[] = [];
  let kind = Math.floor(random() * kinds.length);
  for (const right of [false, true]) {
    // The other side starts half a part later: the chambers of the two sides are not side by side.
    const offset = right ? slot / 2 : 0;
    const ys = Array.from(
      { length: perSide },
      (_, index) => (offset + (index + between(random, 0.4, 0.6)) * slot) % tile,
    );
    ys.sort((one, other) => one - other);
    for (const y of ys) {
      const inset = foot(y, right) + between(random, 15, 45);
      chambers.push({
        center: { x: right ? width - inset : inset, y },
        radiusX: between(random, 80, 100),
        // With few chambers, the parts are long: a chamber does not get longer than with four at each side.
        radiusY: between(random, 0.18, 0.25) * Math.min(slot, tile / 4),
        kind: kinds[kind % kinds.length] ?? "eggs",
      });
      kind += 1;
    }
    ys.forEach((y, index) => {
      const next = ys[index + 1] ?? (ys[0] ?? 0) + tile;
      tunnels.push({
        y: ((y + next) / 2) % tile,
        right,
        width: between(random, 0.2, 0.26) * Math.min(slot, tile / 4),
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

/**
 * The mouth of a tunnel, seen from above: an arch that opens to the floor and reaches into the wall. Its base is on the
 * floor, `base` field units from the edge of the field. It is `half` field units high to each side of the middle of the
 * tunnel and reaches `depth` field units into the wall. Returns `corners + 1` points of the arch in field coordinates,
 * from the top end of the base, around the arch, to its bottom end.
 */
export function tunnelMouth(
  tunnel: Tunnel,
  base: number,
  width: number,
  half: number,
  depth: number,
  corners: number,
): Point[] {
  return Array.from({ length: corners + 1 }, (_, index) => {
    const around = -Math.PI / 2 + (Math.PI * index) / corners;
    const inset = base - Math.cos(around) * depth;
    return { x: tunnel.right ? width - inset : inset, y: tunnel.y + Math.sin(around) * half };
  });
}

/** The distance of the foot of a wall from the edge of the field at the height `y`, at the left or the right side. */
export type FootAt = (y: number, right: boolean) => number;

/** How far the trails start in a tunnel, behind the foot of the wall, in field units: in the dark of its mouth. */
export const TRAIL_START = 30;

/** The load that the workers carry to a side chamber of this kind. */
function loadFor(kind: ChamberKind): Load | null {
  switch (kind) {
    case "seeds":
      return "grain";
    case "eggs":
    case "larvae":
    case "pupae":
      return "brood";
    case "fungus":
      return null;
  }
}

/** The height of the nearest chamber of a side above (`-1`) or below (`1`) a height, as a distance along the flight. */
function nearestChamber(
  plan: NestPlan,
  y: number,
  right: boolean,
  width: number,
  tile: number,
  direction: number,
): { chamber: Chamber; apart: number } | null {
  let best: { chamber: Chamber; apart: number } | null = null;
  for (const chamber of plan.chambers) {
    if (chamber.center.x > width / 2 !== right) continue;
    const apart = wrap(chamber.center.y - y + tile / 2, tile) - tile / 2;
    if (Math.sign(apart) !== direction) continue;
    if (best === null || Math.abs(apart) < Math.abs(best.apart)) best = { chamber, apart };
  }
  return best;
}

/**
 * The trails of the workers in the nest. From each tunnel, one trail goes along the wall to the side chamber above it,
 * and one to the side chamber below it: the workers carry grains to the stores and brood to the brood chambers. One
 * trail with few, dim workers crosses the middle of the floor from a tunnel at the left to a tunnel at the right.
 * Each trail starts in the dark of the mouth of a tunnel. The points can be out of the tile: the floor repeats.
 */
export function nestTrails(
  random: () => number,
  plan: NestPlan,
  width: number,
  tile: number,
  foot: FootAt,
): Trail[] {
  const trails: Trail[] = [];
  const toPoint = (inset: number, y: number, right: boolean): Point => ({
    x: right ? width - inset : inset,
    y,
  });
  for (const tunnel of plan.tunnels) {
    const { right, y } = tunnel;
    const wall = foot(y, right);
    for (const direction of [-1, 1]) {
      const near = nearestChamber(plan, y, right, width, tile, direction);
      if (near === null) continue;
      const { chamber, apart } = near;
      const inset = right ? width - chamber.center.x : chamber.center.x;
      const end = y + apart;
      const control = [
        toPoint(wall - TRAIL_START, y, right),
        toPoint(wall + 24, y + direction * 4, right),
        toPoint(wall + between(random, 55, 80), y + apart * between(random, 0.25, 0.4), right),
        toPoint(inset + chamber.radiusX * 0.95, end - direction * chamber.radiusY * 0.6, right),
        toPoint(inset + chamber.radiusX * 0.55, end - direction * chamber.radiusY * 0.15, right),
      ];
      trails.push(
        trailAlong(smoothPath(control, 12), {
          gap: 7,
          ends: "turn",
          speed: between(random, 12, 16),
          opacity: 1,
          spacing: { least: 11, most: 30 },
          carriers: 0.4,
          load: loadFor(chamber.kind),
          carried: "out",
          walker: "ant",
          gait: null,
        }),
      );
    }
  }
  // The trail across the middle: from the second tunnel at the left to the tunnel at the right that is nearest to it.
  const left = plan.tunnels.filter((tunnel) => !tunnel.right)[1];
  const rights = plan.tunnels.filter((tunnel) => tunnel.right);
  if (left !== undefined && rights.length > 0) {
    const apartOf = (tunnel: Tunnel) => wrap(tunnel.y - left.y + tile / 2, tile) - tile / 2;
    const other = rights.reduce((best, tunnel) =>
      Math.abs(apartOf(tunnel)) < Math.abs(apartOf(best)) ? tunnel : best,
    );
    const apart = apartOf(other);
    const control = [
      toPoint(foot(left.y, false) - TRAIL_START, left.y, false),
      toPoint(foot(left.y, false) + 30, left.y, false),
      toPoint(width * 0.35, left.y + apart * 0.2 + between(random, -40, 40), false),
      toPoint(width * 0.65, left.y + apart * 0.8 + between(random, -40, 40), false),
      toPoint(foot(other.y, true) + 30, left.y + apart, true),
      toPoint(foot(other.y, true) - TRAIL_START, left.y + apart, true),
    ];
    trails.push(
      trailAlong(smoothPath(control, 16), {
        gap: 9,
        ends: "holes",
        speed: 15,
        opacity: 0.45,
        spacing: { least: 150, most: 320 },
        carriers: 0,
        load: null,
        carried: "out",
        walker: "ant",
        gait: null,
      }),
    );
  }
  return trails;
}
