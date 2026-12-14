import { clamp } from "./curves.ts";
import type { Point } from "./enemy-helpers.ts";
import { TOP, turnsAt } from "./formation-shapes.ts";

/**
 * Three shapes of a block for the pond (chapter 4, 2026-12-14): "lily", "fish" and "paperboat". As in
 * `formation-shapes.ts`, each function gives the place of the member number `slot` of `count` members, with the middle of
 * the block at x = 0. `room` is the least distance of two members (`roomOf()`): each shape keeps it at each time.
 */

/** A little more than one room: the sums of a place have rounding. */
const LOOSE = 1.01;

// The lily pads.

/**
 * "lily": the round leaf of a water lily, with its notch: arcs around a middle, with a gap as a piece of a cake. A large
 * block has a small leaf at each side of the large one. The leaves rock on the water: they turn to and fro by `rock`
 * radians in `rockSeconds`. The notch of the large leaf points down at Seven.
 * - `notch`: the angle of the gap. At one room from the middle, two members keep the room across it.
 * - `sizes`: the arcs of the large leaf and of the two small ones, the smallest leaves first.
 */
export const LILY = {
  notch: 1.25,
  rock: 0.55,
  rockSeconds: 7,
  sizes: [
    { large: 1, small: 0 },
    { large: 2, small: 0 },
    { large: 2, small: 1 },
    { large: 3, small: 1 },
    { large: 3, small: 2 },
  ],
};

/** The most members on the arc number `arc` of a leaf (1 is the inner one): from edge to edge of the notch. */
const onArc = (arc: number): number =>
  Math.floor((2 * Math.PI - LILY.notch) / (2 * Math.asin(LOOSE / (2 * arc)))) + 1;

/** The most members on a leaf with `arcs` arcs. */
function onLeaf(arcs: number): number {
  let sum = 0;
  for (let arc = 1; arc <= arcs; arc++) sum += onArc(arc);
  return sum;
}

/** The place of a member on its leaf, in rooms from the middle of the leaf: its distance and its angle from the notch. */
type OnLeaf = { radius: number; angle: number };

/** The members of a leaf with `arcs` arcs: the outer arcs are the fullest ones, in the ratio of their room. */
function leafPlaces(members: number, arcs: number): OnLeaf[] {
  const places: OnLeaf[] = [];
  let left = members;
  for (let arc = arcs; arc >= 1; arc--) {
    const inner = onLeaf(arc - 1);
    const own = clamp(
      Math.round((left * onArc(arc)) / (onArc(arc) + inner)),
      left - inner,
      Math.min(onArc(arc), left),
    );
    left -= own;
    const wide = 2 * Math.PI - LILY.notch;
    for (let index = 0; index < own; index++) {
      const part = own === 1 ? 0.5 : index / (own - 1);
      places.push({ radius: arc * LOOSE, angle: LILY.notch / 2 + part * wide });
    }
  }
  return places;
}

/** A leaf of the formation: its middle in rooms, the direction of its notch, and the way in which it rocks first. */
type Leaf = { x: number; down: number; notch: number; way: 1 | -1 };
const LILIES = new Map<number, { leaf: Leaf; on: OnLeaf }[]>();

/** The plan of the leaves for a number of members: the leaf of each member and its place on it. */
function liliesOf(count: number): { leaf: Leaf; on: OnLeaf }[] {
  const known = LILIES.get(count);
  if (known !== undefined) return known;
  const roomIn = ({ large, small }: { large: number; small: number }) =>
    onLeaf(large) + 2 * onLeaf(small);
  const size = LILY.sizes.find((one) => roomIn(one) >= count) ?? { large: 3, small: 3 };
  const { large, small } = size;
  // The two small leaves are equally full, and as full as the large one.
  const onSmall = Math.round((count * onLeaf(small)) / roomIn(size));
  const apart = (large + small) * LOOSE + 1;
  const down = -Math.PI / 2;
  const leaves: { leaf: Leaf; members: number; arcs: number }[] = [
    { leaf: { x: 0, down: large, notch: down, way: 1 }, members: count - 2 * onSmall, arcs: large },
    { leaf: { x: -apart, down: small, notch: -0.5, way: -1 }, members: onSmall, arcs: small },
    {
      leaf: { x: apart, down: 2 * large - small, notch: Math.PI + 0.5, way: -1 },
      members: onSmall,
      arcs: small,
    },
  ];
  const plan = leaves.flatMap(({ leaf, members, arcs }) =>
    leafPlaces(members, arcs).map((on) => ({ leaf, on })),
  );
  LILIES.set(count, plan);
  return plan;
}

export function lilyPlace(slot: number, count: number, room: number, tick: number): Point {
  const member = liliesOf(count)[slot];
  if (member === undefined) return { x: 0, y: TOP };
  const { leaf, on } = member;
  const rock = leaf.way * LILY.rock * Math.sin(2 * Math.PI * turnsAt(tick, LILY.rockSeconds));
  const angle = leaf.notch + rock + on.angle;
  return {
    x: (leaf.x + Math.cos(angle) * on.radius) * room,
    y: TOP + (Math.sin(angle) * on.radius - leaf.down * LOOSE) * room,
  };
}

// The fish.

/**
 * "fish": a fish that swims to the right: columns from its tail fin to its mouth. Its body swings: each column goes up and
 * down a little later than the one in front of it, and the tail swings the most (`swing` rooms in `swingSeconds`; `bend`
 * is the angle of the wave from the mouth to the tail). A column moves as a whole, and two columns are a room apart.
 * - `long`: the number of the columns is this many times the root of the number of the members.
 * - `waist`: the part of its length at which the tail fin begins.
 */
export const FISH = {
  long: 1.75,
  least: 5,
  most: 14,
  waist: 0.27,
  swing: 1.15,
  swingSeconds: 2.4,
  bend: 2.5,
};

/** How high the fish is at a part of its length, from its tail (0) to its mouth (1), as a part of its highest column. */
function fishHeight(part: number): number {
  const { waist } = FISH;
  if (part < waist) return 0.16 + 0.62 * (1 - part / waist);
  return 0.16 + 0.84 * Math.sin(Math.PI * ((part - waist) / (1.08 - waist)) ** 0.95);
}

const FISHES = new Map<number, number[]>();

/** The members in each column of a fish of `count` members, from the tail to the mouth. */
export function fishColumns(count: number): number[] {
  const known = FISHES.get(count);
  if (known !== undefined) return known;
  const { long, least, most } = FISH;
  const columns = Math.min(clamp(Math.round(long * Math.sqrt(count)), least, most), count);
  const heights = Array.from({ length: columns }, (_, index) =>
    fishHeight(columns === 1 ? 0.6 : index / (columns - 1)),
  );
  const all = heights.reduce((sum, height) => sum + height, 0);
  const wanted = heights.map((height) => (height / all) * count);
  const plan = wanted.map((members) => Math.max(Math.floor(members), 1));
  // The members that are left go one by one to the column that misses the most; too many leave the fullest column.
  const missing = (index: number) => (wanted[index] ?? 0) - (plan[index] ?? 0);
  for (let sum = plan.reduce((a, b) => a + b, 0); sum !== count; sum += sum < count ? 1 : -1) {
    const way = sum < count ? 1 : -1;
    let best = 0;
    for (let index = 1; index < columns; index++)
      if (way * missing(index) > way * missing(best) && (way > 0 || (plan[index] ?? 0) > 1))
        best = index;
    plan[best] = (plan[best] ?? 0) + way;
  }
  FISHES.set(count, plan);
  return plan;
}

export function fishPlace(slot: number, count: number, room: number, tick: number): Point {
  const columns = fishColumns(count);
  const highest = Math.max(...columns);
  let first = 0;
  let column = 0;
  while (slot >= first + (columns[column] ?? count)) {
    first += columns[column] ?? count;
    column += 1;
  }
  const members = columns[column] ?? 1;
  // 1 at the tail, 0 at the mouth.
  const back = columns.length === 1 ? 0 : 1 - column / (columns.length - 1);
  const wave = Math.sin(
    2 * Math.PI * turnsAt(tick, FISH.swingSeconds) - back * FISH.bend + FISH.bend,
  );
  const swing = FISH.swing * (0.12 + 0.88 * back * back) * wave;
  // The tail swings higher than the body.
  const middle = Math.max((highest - 1) / 2, ((columns[0] ?? 1) - 1) / 2 + FISH.swing);
  return {
    x: (column - (columns.length - 1) / 2) * LOOSE * room,
    y: TOP - (middle + (slot - first - (members - 1) / 2) * LOOSE) * room + swing * room,
  };
}

// The paper boat.

/**
 * "paperboat": a boat of folded paper, as children let it swim on a pond: a pointed sail over a wide hull that gets
 * narrower to its bottom. Each row is half a place to the side of the row over it, and `down` rooms lower: a member is a
 * room from its neighbors at a slant. The boat rocks on the waves: it tilts by `tilt` radians in `seconds`, and it bobs
 * by `bob` rooms. The hull has at most `rows` rows with at most `widest` members.
 */
export const PAPER_BOAT = { down: 0.875, tilt: 0.17, seconds: 3.8, bob: 0.22, rows: 4, widest: 17 };

/** The boats that the game planned, by their number of members. `high`: the height of the top of the sail, in rooms. */
const BOATS = new Map<number, Boat>();
type Boat = { places: Point[]; high: number };

/** A boat of `count` members: its places, in rooms from the middle of the top row of the hull. */
export function boatOf(count: number): Boat {
  const known = BOATS.get(count);
  if (known !== undefined) return known;
  // The sail has `sail` rows (1, 2, 3 …), the hull `rows` rows with `wide` members in its top row. Two rows in a row have
  // an even and an odd number of members: so each one is half a place to the side of the one over it.
  let best = { sail: 1, wide: 2, rows: 1, cost: Infinity };
  for (let sail = 1; sail <= 5; sail++) {
    for (let wide = sail + 1; wide <= PAPER_BOAT.widest; wide += 2) {
      for (let rows = 1; rows <= PAPER_BOAT.rows; rows++) {
        const spare = (sail * (sail + 1)) / 2 + rows * wide - (rows * (rows - 1)) / 2 - count;
        if (spare < 0 || spare > wide - rows) continue;
        // A fair boat: the hull is more than two times as wide as the sail, and half as high.
        const cost =
          spare + 0.9 * Math.abs(wide - 2.2 * sail - 1) + 1.1 * Math.abs(rows - 0.65 * sail);
        if (cost < best.cost) best = { sail, wide, rows, cost };
      }
    }
  }
  const places: Point[] = [];
  const addRow = (members: number, y: number) => {
    for (let index = 0; index < members; index++)
      places.push({ x: (index - (members - 1) / 2) * LOOSE, y });
  };
  for (let row = 0; row < best.sail; row++)
    addRow(row + 1, (best.sail - row) * PAPER_BOAT.down * LOOSE);
  for (let row = 0; row < best.rows; row++) addRow(best.wide - row, -row * PAPER_BOAT.down * LOOSE);
  // Too many places: the bottom row loses its ends, in turns.
  const bottom = best.wide - best.rows + 1;
  const last = places.splice(-bottom);
  while (places.length + last.length > count) {
    if ((places.length + last.length - count) % 2 === 0) last.shift();
    else last.pop();
  }
  places.push(...last);
  const boat = { places, high: Math.max(...places.map((place) => place.y)) };
  BOATS.set(count, boat);
  return boat;
}

export function paperBoatPlace(slot: number, count: number, room: number, tick: number): Point {
  const { places, high } = boatOf(count);
  const { x, y } = places[slot] ?? { x: 0, y: 0 };
  const wave = 2 * Math.PI * turnsAt(tick, PAPER_BOAT.seconds);
  const tilt = PAPER_BOAT.tilt * Math.sin(wave);
  const bob = PAPER_BOAT.bob * Math.sin(wave * 2 + 0.6);
  return {
    x: (x * Math.cos(tilt) - y * Math.sin(tilt)) * room,
    y: TOP + (x * Math.sin(tilt) + y * Math.cos(tilt) + bob - PAPER_BOAT.bob - high) * room,
  };
}
