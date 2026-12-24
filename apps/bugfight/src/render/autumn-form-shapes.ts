import { mapleLeaf, oakLeaf } from "./autumn-shapes.ts";
import { away, between, FULL, heartLeaf, leafVeins, type Point } from "./paint-shapes.ts";

/**
 * The math of the forms of the autumn garden only: the outlines of the fallen leaves with the half that lies in the
 * shade, a leaf of ivy, a leaf of a horse chestnut, a ribbed pumpkin, a pear, a bitten fruit and
 * the heap of leaves. It has no canvas calls. All lengths are in field units. x goes to the right and y goes down, as on a
 * canvas.
 */

const ORIGIN: Point = { x: 0, y: 0 };

/** One blade of a leaf: its outline, its veins, and the half that faces away from the light. */
export type LeafBlade = { outline: Point[]; veins: Point[][]; shaded: Point[] };

/** The kinds of leaves that lie in the garden: `hand` is the leaf of a horse chestnut, `long` the leaf of an apple tree. */
export type FallenKind = "maple" | "oak" | "long" | "heart" | "hand" | "ivy";

/** The direction to the light: the top left. */
const LIGHT: Point = { x: -0.6, y: -0.8 };

/**
 * The half of an outline that faces away from the light, with the middle line of the leaf as its straight edge. The leaf
 * points in the direction `angle`, and its middle line goes through `on`.
 */
export function shadedHalf(outline: Point[], on: Point, angle: number): Point[] {
  const side = { x: -Math.sin(angle), y: Math.cos(angle) };
  const dark = side.x * LIGHT.x + side.y * LIGHT.y > 0 ? -1 : 1;
  const across = (point: Point) => (point.x - on.x) * side.x + (point.y - on.y) * side.y;
  // A point of the lit half moves onto the middle line: thus the outline stays closed, and in its order.
  return outline.map((point) => {
    const off = across(point);
    return off * dark >= 0 ? point : { x: point.x - side.x * off, y: point.y - side.y * off };
  });
}

/** Turns a point around (0, 0). */
export function turned(point: Point, angle: number): Point {
  const [cos, sin] = [Math.cos(angle), Math.sin(angle)];
  return { x: point.x * cos - point.y * sin, y: point.x * sin + point.y * cos };
}

/**
 * The outline of a simple leaf from `base` in the direction `angle`: widest at the part `widest` of its length, pointed at
 * its tip, with small teeth at its edge (`wobble`). First one side to the tip, then the other side back.
 */
export function simpleLeaf(
  random: () => number,
  base: Point,
  angle: number,
  length: number,
  width: number,
  widest: number,
  wobble = 0.03,
): Point[] {
  const steps = 14;
  const power = Math.log(0.5) / Math.log(widest);
  const bend = length * between(random, -0.08, 0.08);
  const edge = (sign: number) =>
    Array.from({ length: steps }, (_, step) => {
      const part = (step + 0.5) / steps;
      const half = (width / 2) * Math.sin(Math.PI * part ** power) ** 0.85;
      const out =
        sign * half * (1 + between(random, -wobble, wobble)) + bend * Math.sin(Math.PI * part);
      return away(away(base, angle, part * length), angle + Math.PI / 2, out);
    });
  return [base, ...edge(1), away(base, angle, length), ...edge(-1).reverse()];
}

/** The veins of a simple leaf: the middle one, and `pairs` pairs at its sides. */
function simpleVeins(base: Point, angle: number, length: number, width: number, pairs: number) {
  const veins = [[base, away(base, angle, length * 0.96)]];
  for (let pair = 0; pair < pairs; pair++) {
    const from = away(base, angle, length * (0.12 + (0.66 * pair) / pairs));
    for (const sign of [-1, 1]) {
      veins.push([
        from,
        away(from, angle + sign * 0.75, width * 0.44 * (1 - 0.45 * (pair / pairs))),
      ]);
    }
  }
  return veins;
}

/** The right half of a leaf of ivy: three pointed lobes on a broad heart. Its tip is at (0, 1), its stalk at (0, -0.42). */
const IVY_HALF: Point[] = [
  { x: 0, y: 1 },
  { x: 0.17, y: 0.6 },
  { x: 0.31, y: 0.36 },
  { x: 0.58, y: 0.36 },
  { x: 0.92, y: 0.3 },
  { x: 0.74, y: 0.02 },
  { x: 0.7, y: -0.26 },
  { x: 0.52, y: -0.56 },
  { x: 0.24, y: -0.6 },
  { x: 0.07, y: -0.46 },
];

/** The outline of a leaf of ivy around (0, 0), with its five pale veins. `size` is the distance to its tip. */
export function ivyLeaf(random: () => number, angle: number, size: number): LeafBlade {
  const at = ({ x, y }: Point) => turned({ x: y * size, y: x * size }, angle);
  const left = [...IVY_HALF].reverse().map(({ x, y }) => ({ x: -x, y }));
  const outline = [...IVY_HALF, { x: 0, y: -0.42 }, ...left.slice(0, -1)].map(({ x, y }, index) =>
    at({
      x: x + (index === 0 ? 0 : between(random, -0.03, 0.03)),
      y: y + (index === 0 ? 0 : between(random, -0.03, 0.03)),
    }),
  );
  const foot = at({ x: 0, y: -0.42 });
  const veins = [
    { x: 0, y: 0.86 },
    { x: 0.74, y: 0.26 },
    { x: -0.74, y: 0.26 },
    { x: 0.46, y: -0.4 },
    { x: -0.46, y: -0.4 },
  ].map((tip) => [foot, at(tip)]);
  return { outline, veins, shaded: shadedHalf(outline, ORIGIN, angle) };
}

/**
 * The blades of a fallen leaf around (0, 0), in the order to paint them. `size` is the largest distance of its edge from its
 * middle. All kinds but `hand` have one blade. A leaf of a horse chestnut has seven, as the fingers of a hand: the longest
 * one is in the middle, and it lies on top.
 */
export function fallenLeaf(
  random: () => number,
  kind: FallenKind,
  angle: number,
  size: number,
): LeafBlade[] {
  switch (kind) {
    case "maple": {
      const { outline, veins } = mapleLeaf(random, ORIGIN, angle, size);
      return [{ outline, veins, shaded: shadedHalf(outline, ORIGIN, angle) }];
    }
    case "oak": {
      const width = 2 * size * between(random, 0.48, 0.58);
      const base = away(ORIGIN, angle + Math.PI, size);
      const { outline, veins } = oakLeaf(base, angle, 2 * size, width, 4, 30);
      return [{ outline, veins, shaded: shadedHalf(outline, ORIGIN, angle) }];
    }
    case "long": {
      const base = away(ORIGIN, angle + Math.PI, size);
      const width = 2 * size * between(random, 0.46, 0.56);
      const outline = simpleLeaf(random, base, angle, 2 * size, width, 0.45);
      const veins = simpleVeins(base, angle, 2 * size, width, 5);
      return [{ outline, veins, shaded: shadedHalf(outline, ORIGIN, angle) }];
    }
    case "heart": {
      const base = away(ORIGIN, angle + Math.PI, size * 0.72);
      const width = 1.72 * size * between(random, 0.9, 1);
      const outline = heartLeaf(random, base, angle, 1.72 * size, width, 0, 30, 0.06);
      const { middle, sides } = leafVeins(base, angle, 1.72 * size, width, 0, 4);
      return [{ outline, veins: [middle, ...sides], shaded: shadedHalf(outline, ORIGIN, angle) }];
    }
    case "ivy":
      return [ivyLeaf(random, angle, size)];
    case "hand": {
      const foot = away(ORIGIN, angle + Math.PI, size * 0.42);
      const fingers = [-3, 3, -2, 2, -1, 1, 0].filter((finger) => finger === 0 || random() > 0.06);
      return fingers.map((finger) => {
        const turn = angle + finger * 0.5 + between(random, -0.07, 0.07);
        const length = size * 1.42 * (1 - 0.13 * Math.abs(finger)) * between(random, 0.93, 1.03);
        const width = length * between(random, 0.33, 0.4);
        const outline = simpleLeaf(random, foot, turn, length, width, 0.66, 0.05);
        return {
          outline,
          veins: simpleVeins(foot, turn, length, width, 7),
          shaded: shadedHalf(outline, foot, turn),
        };
      });
    }
  }
}

/**
 * The ribs of a pumpkin around (0, 0), in the order to paint them: each is a soft petal from the stem to the edge, the ones
 * at the side of the shade first. `angle` is the middle of the rib.
 */
export type PumpkinRib = { outline: Point[]; angle: number; reach: number };
export function pumpkinRibs(random: () => number, radius: number, count: number): PumpkinRib[] {
  const start = random() * FULL;
  const ribs = Array.from({ length: count }, (_, rib): PumpkinRib => {
    const angle = start + ((rib + between(random, -0.12, 0.12)) / count) * FULL;
    const reach = radius * between(random, 0.94, 1.03);
    const half = (Math.PI / count) * 1.2;
    const outline = Array.from({ length: 17 }, (__, step) => {
      const across = (step / 16) * 2 - 1;
      // A rib is round at its edge and gets narrow to the stem.
      return away(
        ORIGIN,
        angle + across * half,
        reach * (1 - 0.17 * across ** 4 - 0.05 * across ** 2),
      );
    });
    return { outline: [ORIGIN, ...outline], angle, reach };
  });
  const lit = (angle: number) => Math.cos(angle) * LIGHT.x + Math.sin(angle) * LIGHT.y;
  return ribs.sort((one, other) => lit(one.angle) - lit(other.angle));
}

/** The outline of a pear around (0, 0): its broad round end at the left, its narrow neck to the right. */
export function pearOutline(radius: number): Point[] {
  return Array.from({ length: 36 }, (_, step) => {
    const turn = (step / 36) * FULL;
    const along = Math.cos(turn);
    const neck = Math.max(along, 0);
    return {
      x: radius * (along * (along > 0 ? 1.42 : 0.92) - 0.22),
      y: radius * Math.sin(turn) * (0.92 - 0.36 * neck ** 0.8),
    };
  });
}

/** The outline of a bite in a fruit: a row of small round cuts of teeth, deep in the direction `angle` from the edge. */
export function biteOutline(
  random: () => number,
  radius: number,
  angle: number,
  size: number,
): Point[] {
  const middle = away(ORIGIN, angle, radius * 1.02);
  return Array.from({ length: 28 }, (_, step) => {
    const turn = (step / 28) * FULL;
    const tooth = 1 - 0.13 * Math.abs(Math.sin(turn * 3.5));
    return away(middle, turn, size * tooth * (1 + between(random, -0.03, 0.03)));
  });
}

/** Where a leaf lies on the round heap of leaves: from its middle 0 to its foot 1, and how much it is in the light. */
export function heapAt(
  place: Point,
  middle: Point,
  radius: number,
): { part: number; light: number } {
  const x = (place.x - middle.x) / radius;
  const y = (place.y - middle.y) / radius;
  const part = Math.hypot(x, y);
  // The slope of a soft dome: flat at its top and steep before its foot.
  const slope = Math.sin(Math.min(part, 1) * Math.PI * 0.5) ** 1.6;
  const facing = part === 0 ? 0 : (x * LIGHT.x + y * LIGHT.y) / part;
  return { part, light: 0.5 + 0.5 * facing * slope };
}
