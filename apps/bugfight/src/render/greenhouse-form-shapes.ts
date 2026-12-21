import { away, between, FULL, type Point } from "./paint-shapes.ts";

/**
 * The math of the forms of the greenhouse only: the ribbed body of a cactus, the leaves of a rosette (an agave, a sundew,
 * the giant bromeliad), the long leaves of the palms and the banana plants, and the mouth of a pitcher plant. It has no
 * canvas calls. All lengths are in field units, around the middle of the thing at (0, 0). x goes to the right and y goes
 * down, as on a canvas.
 */

/**
 * The outline of a round cactus from above: `ribs` round lobes around its middle, `depth` (0 to 1) deep between them.
 * Each rib has `steps` points. The first point is the top of the first rib, in the direction `turn`.
 */
export function ribbedOutline(
  radius: number,
  ribs: number,
  depth: number,
  turn: number,
  steps = 6,
): Point[] {
  return Array.from({ length: ribs * steps }, (_, index) => {
    const part = index / steps;
    const angle = turn + (part / ribs) * FULL;
    // 1 on the top of a rib, 0 in the groove between two ribs.
    const top = (1 + Math.cos(part * FULL)) / 2;
    return away({ x: 0, y: 0 }, angle, radius * (1 - depth * (1 - top) ** 1.6));
  });
}

/** The ridges of the ribs of a cactus: the direction of each rib from its middle. */
export function ribAngles(ribs: number, turn: number): number[] {
  return Array.from({ length: ribs }, (_, rib) => turn + (rib / ribs) * FULL);
}

/** One leaf of a rosette: its direction, its length and its width at the base. */
export type RosetteLeaf = { angle: number; length: number; width: number };

/**
 * The leaves of a rosette from above, in the order to paint them: the outer, lower leaves first, then the inner leaves on
 * top. There are `rings` rings of `count` leaves. The inner leaves are shorter and stand between the leaves of the ring
 * under them. `length` and `width` are the size of an outer leaf.
 */
export function rosetteLeaves(
  random: () => number,
  count: number,
  rings: number,
  length: number,
  width: number,
): RosetteLeaf[] {
  const start = random() * FULL;
  return Array.from({ length: rings }, (_, ring) =>
    Array.from({ length: count }, (_, leaf) => {
      const shrink = 1 - (ring / Math.max(rings, 1)) * 0.55;
      return {
        angle: start + ((leaf + (ring % 2) * 0.5 + between(random, -0.15, 0.15)) / count) * FULL,
        length: length * shrink * between(random, 0.88, 1.06),
        width: width * (1 - ring * 0.12) * between(random, 0.9, 1.08),
      };
    }),
  ).flat();
}

/**
 * The outline of a long pointed leaf from `base` in the direction `angle`: widest at `widest` (a part of its length),
 * pointed at its tip, as wide as `base width` at its base. Returns `2 * steps + 1` points: one side to the tip, the
 * other side back.
 */
export function strapLeaf(
  base: Point,
  angle: number,
  length: number,
  width: number,
  widest: number,
  steps = 8,
): Point[] {
  const half = (part: number) => {
    const grow = part < widest ? 0.55 + 0.45 * Math.sin((part / widest) * (Math.PI / 2)) : 1;
    const taper =
      part < widest ? 1 : Math.cos(((part - widest) / (1 - widest)) * (Math.PI / 2)) ** 0.8;
    return (width / 2) * grow * taper;
  };
  const side = (sign: number) =>
    Array.from({ length: steps }, (_, step) => {
      const part = step / steps;
      return away(away(base, angle, length * part), angle + (sign * Math.PI) / 2, half(part));
    });
  return [...side(1), away(base, angle, length), ...side(-1).reverse()];
}

/** A leaf of a banana plant: its outline with the tears along its edges, and its middle rib. */
export type TornLeaf = { outline: Point[]; rib: Point[]; tears: Point[][] };

/**
 * A long leaf of a banana plant from above: from `base` in the direction `angle`, widest in its middle, with a round tip.
 * The wind tore it at `tears` places: each tear is a narrow cut from the edge to the rib, along the side veins.
 */
export function bananaLeaf(
  random: () => number,
  base: Point,
  angle: number,
  length: number,
  width: number,
  tears: number,
): TornLeaf {
  const rib = Array.from({ length: 9 }, (_, step) =>
    away(base, angle + 0.06 * Math.sin(step), (length * step) / 8),
  );
  const outline = strapLeaf(base, angle, length, width, 0.45, 12).map((point, index, all) => {
    // A round tip: the last points before and after the tip come in a little.
    const fromTip = Math.abs(index - (all.length - 1) / 2);
    return fromTip < 2 ? away(point, angle + Math.PI, length * 0.03) : point;
  });
  const cuts = Array.from({ length: tears }, () => {
    const part = between(random, 0.2, 0.85);
    const sign = random() < 0.5 ? -1 : 1;
    const foot = away(base, angle, length * part);
    // The side veins go to the edge at an angle: the cut follows them.
    const vein = angle + sign * 1.2;
    const reach = (width / 2) * Math.sin(Math.PI * part) ** 0.6;
    return [away(foot, vein, reach * between(random, 0.15, 0.35)), away(foot, vein, reach * 1.15)];
  });
  return { outline, rib, tears: cuts };
}

/** A frond of a palm: its stalk, and the long narrow leaflets at its two sides. */
export type Frond = { stalk: Point[]; leaflets: { base: Point; tip: Point; width: number }[] };

/**
 * A feather frond of a palm from above: a stalk from `base` in the direction `angle` that curves by `bend`, with `pairs`
 * pairs of long narrow leaflets. The leaflets are longest in the middle of the frond, and they point a little forward.
 */
export function palmFrond(
  random: () => number,
  base: Point,
  angle: number,
  length: number,
  pairs: number,
  bend: number,
): Frond {
  const along = (part: number) =>
    away(away(base, angle, length * part), angle + Math.PI / 2, bend * part * part);
  const heading = (part: number) => angle + (2 * bend * part) / length;
  const stalk = Array.from({ length: 9 }, (_, step) => along(step / 8));
  const leaflets = Array.from({ length: pairs }, (_, pair) => {
    const part = 0.12 + (0.86 * pair) / pairs;
    const long =
      length * 0.42 * Math.sin(Math.PI * (0.15 + 0.8 * part)) * between(random, 0.9, 1.08);
    return [-1, 1].map((sign) => {
      const foot = along(part);
      return {
        base: foot,
        tip: away(foot, heading(part) + sign * between(random, 0.75, 1), long),
        width: long * 0.12,
      };
    });
  }).flat();
  return { stalk, leaflets };
}

/**
 * The mouth of a pitcher plant from above, at (0, 0) and open to the direction `angle`: the rim of the opening (an oval,
 * a little narrower at its back), and the hood that stands up over its back part.
 */
export function pitcherMouth(radius: number, angle: number): { rim: Point[]; hood: Point[] } {
  const rim = Array.from({ length: 24 }, (_, step) => {
    const around = (step / 24) * FULL;
    const back = Math.cos(around) < 0 ? 0.86 : 1;
    return away({ x: 0, y: 0 }, angle + around, radius * back * (1 - 0.12 * Math.sin(around) ** 2));
  });
  const hood = Array.from({ length: 16 }, (_, step) => {
    const around = Math.PI * 0.55 + (step / 15) * Math.PI * 0.9;
    const wave = 1 + 0.08 * Math.sin(step * 2.1);
    return away(
      { x: -radius * 0.55 * Math.cos(angle), y: -radius * 0.55 * Math.sin(angle) },
      angle + around,
      radius * 0.95 * wave,
    );
  });
  return { rim, hood };
}

/**
 * The places of `count` things in a ring: at the distance `radius` from (0, 0), from the angle `start`, with a little
 * jitter. For the flowers on the crown of a cactus, the traps of a fly trap, the tentacles of a sundew.
 */
export function ringPlaces(
  random: () => number,
  count: number,
  radius: number,
  start: number,
  jitter: number,
): Point[] {
  return Array.from({ length: count }, (_, index) =>
    away(
      { x: 0, y: 0 },
      start + ((index + between(random, -jitter, jitter)) / count) * FULL,
      radius,
    ),
  );
}
