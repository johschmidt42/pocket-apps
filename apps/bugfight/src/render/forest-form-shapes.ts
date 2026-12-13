import type { Root } from "./antnest-shapes.ts";
import { away, between, FULL, tileDistance, type Point } from "./paint-shapes.ts";
import { smoothPath } from "./workers.ts";

/**
 * The math of the forms of the forest (chapter 2 of the campaign, `FOREST_FORMS`): curves that repeat with the tile,
 * places with room between them, bent branches and roots, gnawed leaves, cut pieces of leaves, fairy rings, the year
 * rings and the cracks of a cut trunk, and the edge of the sap. It has no canvas calls.
 * All lengths are in field units. x goes to the right and y goes down, as on a canvas.
 */

/** One wave of a curve that repeats with the tile: `turns` (a whole number) waves in a tile, `reach` to each side. */
export type Wave = { turns: number; reach: number; phase: number };

/** The value of a curve at the height `y`: the sum of its waves. It fits at the seam of the tile. */
export function waveAt(y: number, tile: number, waves: Wave[]): number {
  return waves.reduce(
    (sum, { turns, reach, phase }) => sum + reach * Math.sin((FULL * turns * y) / tile + phase),
    0,
  );
}

/** How to look for places: how many, how far apart at least, where, and which places are free. */
export type PlaceSearch = {
  count: number;
  apart: number;
  where: (random: () => number) => Point;
  free?: (place: Point) => boolean;
};

/**
 * Up to `count` places, each at least `apart` from the others, also over the seam. A place that does not fit is left
 * out: the things of a form never lie on each other in a heap by chance.
 */
export function placesApart(random: () => number, tile: number, search: PlaceSearch): Point[] {
  const { count, apart, where, free } = search;
  const places: Point[] = [];
  for (let tries = 0; places.length < count && tries < count * 25; tries++) {
    const place = where(random);
    if (free !== undefined && !free(place)) continue;
    if (places.every((other) => tileDistance(place, other, tile) >= apart)) places.push(place);
  }
  return places;
}

/**
 * A bent branch or root through `points`: a soft curve, `thick` wide at its start and `thin` wide at its end. Knots
 * (`gnarl`, from 0 to 1) make its width uneven, as old wood is.
 */
export function branch(
  random: () => number,
  points: Point[],
  thick: number,
  thin: number,
  gnarl: number,
): Root {
  const curve = smoothPath(points, 7);
  const last = Math.max(curve.length - 1, 1);
  const phase = random() * FULL;
  return {
    points: curve,
    widths: curve.map((_, index) => {
      const part = index / last;
      const knot = Math.sin(index * 0.9 + phase) * 0.5 + Math.sin(index * 0.37 + 2 * phase) * 0.5;
      return (thick + (thin - thick) * part) * (1 + gnarl * 0.3 * knot);
    }),
  };
}

/**
 * The points of a winding way from `start` in the direction `angle`: `parts` parts, each turned by at most `bend`
 * from the part before, but it keeps its direction as a whole.
 */
export function winding(
  random: () => number,
  start: Point,
  angle: number,
  length: number,
  parts: number,
  bend: number,
): Point[] {
  const points = [start];
  let place = start;
  for (let part = 0; part < parts; part++) {
    place = away(place, angle + between(random, -bend, bend), length / parts);
    points.push(place);
  }
  return points;
}

/**
 * The line along a branch at `across` of its half width (-1: its one edge, 1: its other edge). A ridge of the bark
 * follows it, with small waves of the size `wobble` (a part of the half width).
 */
export function along(one: Root, across: number, random: () => number, wobble: number): Point[] {
  return one.points.map((point, index) => {
    const before = one.points[Math.max(index - 1, 0)] ?? point;
    const after = one.points[Math.min(index + 1, one.points.length - 1)] ?? point;
    const heading = Math.atan2(after.y - before.y, after.x - before.x);
    const half = (one.widths[index] ?? 1) / 2;
    return away(
      point,
      heading + Math.PI / 2,
      half * (across + between(random, -wobble, wobble)) * 0.98,
    );
  });
}

/** The outline of a gnawed leaf has this many parts at each side: its point of this index is its tip. */
export const BITTEN_STEPS = 34;

/**
 * The outline of a leaf that ants gnawed: a long leaf from `base` in the direction `angle`, with `bites` half-round cuts
 * in its edge. A bite is a half circle into the leaf: the cut of a leafcutter ant, which turns around its hind legs.
 */
export function bittenLeaf(
  random: () => number,
  base: Point,
  angle: number,
  length: number,
  width: number,
  bites: number,
): Point[] {
  const steps = BITTEN_STEPS;
  const ahead = { x: Math.cos(angle), y: Math.sin(angle) };
  const side = { x: -ahead.y, y: ahead.x };
  /** The half width of the leaf at a part of its length: narrow at its stalk, pointed at its tip. */
  const half = (part: number) =>
    (width / 2) * Math.sin(Math.PI * Math.min(part, 1) ** 0.8) ** 0.75 * (1 - 0.12 * part);
  const at = (part: number, out: number): Point => ({
    x: base.x + ahead.x * part * length + side.x * out,
    y: base.y + ahead.y * part * length + side.y * out,
  });
  const cuts = Array.from({ length: bites }, (_, index) => ({
    side: index % 2 === 0 ? 1 : -1,
    middle: (index + between(random, 0.8, 1.3)) / (bites + 1.1),
    half: between(random, 0.08, 0.13),
  }));
  const edge = (sign: number) =>
    Array.from({ length: steps + 1 }, (_, step) => {
      const part = step / steps;
      const cut = cuts.find((one) => one.side === sign && Math.abs(part - one.middle) < one.half);
      const full = half(part);
      if (cut === undefined) return at(part, sign * full);
      const across = (part - cut.middle) / cut.half;
      const deep = Math.sqrt(Math.max(1 - across * across, 0)) * cut.half * length * 0.95;
      return at(part, sign * Math.max(full - deep, full * 0.16));
    });
  return [...edge(1), ...edge(-1).reverse().slice(1, -1)];
}

/**
 * The outline of a piece that an ant cut out of a leaf, around (0, 0): a round edge (the edge of the leaf) and a cut
 * edge that bends in a little.
 */
export function cutPiece(random: () => number, size: number): Point[] {
  const wide = size * between(random, 0.85, 1.1);
  const round = Array.from({ length: 11 }, (_, step) => {
    const turn = Math.PI + (Math.PI * step) / 10;
    const far = 1 + between(random, -0.05, 0.05);
    return { x: Math.cos(turn) * wide * far, y: Math.sin(turn) * size * 0.85 * far + size * 0.3 };
  });
  return [
    ...round,
    { x: wide * 0.45, y: size * between(random, 0.3, 0.44) },
    { x: -wide * 0.4, y: size * between(random, 0.24, 0.4) },
  ];
}

/** A cap in a fairy ring: its place and its size (1: the largest of the ring). */
export type RingCap = { center: Point; size: number };

/**
 * The places of the mushrooms of a fairy ring around `center`: about evenly on a ring that is not a perfect circle,
 * with a gap, and some small ones next to the large ones.
 */
export function fairyRing(
  random: () => number,
  center: Point,
  radius: number,
  count: number,
): RingCap[] {
  const gap = random() * FULL;
  const open = 0.5;
  const phase = random() * FULL;
  const caps: RingCap[] = [];
  for (let index = 0; index < count; index++) {
    const turn = gap + open + ((FULL - 2 * open) * (index + between(random, -0.5, 0.5))) / count;
    const far = radius * (1 + 0.09 * Math.sin(2 * turn + phase) + between(random, -0.09, 0.09));
    const at = away(center, turn, far);
    caps.push({ center: at, size: between(random, 0.5, 1) });
    for (let small = Math.floor(random() * 3); small > 0; small--) {
      caps.push({
        center: away(at, random() * FULL, radius * between(random, 0.1, 0.2)),
        size: between(random, 0.25, 0.5),
      });
    }
  }
  return caps;
}

/**
 * How far the edge of a cut trunk is from its middle in the direction `angle`, as a part of its radius: an old oak is
 * not round. Its trunk has flares where the roots begin.
 */
export function trunkEdge(angle: number): number {
  return (
    1 +
    0.035 * Math.sin(3 * angle + 0.9) +
    0.025 * Math.sin(5 * angle + 2.4) +
    0.018 * Math.sin(8 * angle + 0.3)
  );
}

/**
 * One year ring of a cut trunk around (0, 0), as a closed line of `corners` points. `radius` is its mean radius, `most`
 * the radius of the trunk: the outer rings follow the edge of the trunk (`trunkEdge`), the inner ones are round. The
 * heart of the tree is not in the middle (`heart`): the rings lie closer together at one side.
 */
export function yearRing(radius: number, most: number, heart: Point, corners: number): Point[] {
  const part = radius / most;
  return Array.from({ length: corners }, (_, index) => {
    const angle = (FULL * index) / corners;
    const uneven = 1 + (trunkEdge(angle) - 1) * part;
    return {
      x: heart.x * (1 - part) + Math.cos(angle) * radius * uneven,
      y: heart.y * (1 - part) + Math.sin(angle) * radius * uneven,
    };
  });
}

/**
 * A crack in a cut trunk, as a closed outline: it runs from near the heart out to the edge, opens to the edge and bends
 * a little. `wide` is its width at its outer end.
 */
export function crack(
  random: () => number,
  from: Point,
  angle: number,
  length: number,
  wide: number,
): Point[] {
  // A soft bent way with many small corners: wood splits along its fibers.
  const way = smoothPath(winding(random, from, angle, length, 5, 0.2), 8);
  const last = Math.max(way.length - 1, 1);
  const left: Point[] = [];
  const right: Point[] = [];
  way.forEach((place, step) => {
    const half = (wide / 2) * (step / last) ** 0.8;
    const jag = () => between(random, 0.6, 1.25);
    left.push(away(place, angle + Math.PI / 2, half * jag()));
    right.push(away(place, angle - Math.PI / 2, half * jag()));
  });
  return [...left, ...right.reverse()];
}

/** A tongue of the sap: its middle (x), its half width, and how far down it runs. */
export type SapTongue = { x: number; half: number; down: number };

/**
 * The lower edge of a flow of sap from `left` to `right` at the height `top`: a soft line that runs down in round
 * tongues. The painter closes the outline over the top.
 */
export function sapEdge(left: number, right: number, top: number, tongues: SapTongue[]): Point[] {
  const steps = 72;
  return Array.from({ length: steps + 1 }, (_, step) => {
    const part = step / steps;
    const x = left + (right - left) * part;
    // Thin at its two ends, and one round tongue next to the other: each point takes the longest one.
    const body = Math.sin(Math.PI * part) ** 0.5;
    const down = tongues.reduce((most, tongue) => {
      const off = (x - tongue.x) / tongue.half;
      return Math.max(most, tongue.down * Math.sqrt(Math.max(1 - Math.abs(off) ** 2.6, 0)));
    }, 0);
    return { x, y: top + body * 40 + down };
  });
}

/** A soft lump of the ground, for example a cushion of moss: its middle and its radius. */
export type Lump = { center: Point; radius: number };

/**
 * The light on a lumpy ground at a place, from 0 (the shade between the lumps) to 1 (the side of a lump that faces the
 * light at the top left). Each place belongs to the lump that is highest there. It fits at the seam of the tile.
 */
export function lumpLight(place: Point, lumps: Lump[], tile: number): number {
  let highest = 0;
  let light = 0.12;
  for (const { center, radius } of lumps) {
    const x = (place.x - center.x) / radius;
    if (Math.abs(x) >= 1) continue;
    const far = (((place.y - center.y) % tile) + tile) % tile;
    const y = (far > tile / 2 ? far - tile : far) / radius;
    const height = 1 - x * x - y * y;
    if (height <= highest) continue;
    highest = height;
    light = 0.2 + 0.5 * Math.sqrt(height) - 0.3 * (x + y);
  }
  return Math.min(Math.max(light, 0), 1);
}

/** The outline of a leaflet with teeth at its edge, as a bramble has: `teeth` teeth at each side, each points to the tip. */
export function toothedLeaf(
  base: Point,
  angle: number,
  length: number,
  width: number,
  teeth: number,
): Point[] {
  const at = (part: number, out: number): Point =>
    away(away(base, angle, part * length), angle + Math.PI / 2, out);
  const half = (part: number) => (width / 2) * Math.sin(Math.PI * part ** 0.72);
  const edge = (side: number) =>
    Array.from({ length: teeth * 2 }, (_, index) => {
      const part = (index + 1) / (teeth * 2 + 1);
      // Each second point is the notch behind a tooth.
      return at(part, side * half(part) * (index % 2 === 0 ? 1.06 : 0.84));
    });
  return [base, ...edge(1), at(1, 0), ...edge(-1).reverse()];
}

/** A thorn on a stem: the middle of its foot, its tip, and the half width of its foot along the stem. */
export type Thorn = { foot: Point; tip: Point; along: number; half: number };

/** The thorns along a stem, by turns at its two sides. Each one leans back, to the start of the stem. */
export function thornsOf(random: () => number, stem: Root, step: number, size: number): Thorn[] {
  const thorns: Thorn[] = [];
  for (let index = step; index < stem.points.length - 1; index += step) {
    const point = stem.points[index];
    const before = stem.points[index - 1];
    if (point === undefined || before === undefined) continue;
    const heading = Math.atan2(point.y - before.y, point.x - before.x);
    const side = thorns.length % 2 === 0 ? 1 : -1;
    const foot = away(point, heading + (side * Math.PI) / 2, (stem.widths[index] ?? 2) * 0.4);
    const long = size * between(random, 0.7, 1.2);
    thorns.push({
      foot,
      tip: away(foot, heading + side * between(random, 1.75, 2.15), long),
      along: heading,
      half: long * 0.28,
    });
  }
  return thorns;
}
