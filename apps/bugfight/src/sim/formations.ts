import { isOneOf } from "@pocket-apps/core/one-of";
import {
  roomOf,
  TURNING_FORMATIONS,
  WATER_ENTRIES,
  type AntGroup,
  type BlockEntry,
  type BlockFormation,
  type BlockKind,
} from "../content/enemies.ts";
import { clamp, smooth } from "./curves.ts";
import { setState, ticksOf, type Point } from "./enemy-helpers.ts";
import type { SimEvent } from "./events.ts";
import { acrossOf, depthOf, FIELD, fieldOf, SIDE_FIELD, TICK_SECONDS } from "./field.ts";
import {
  chevronPlace,
  DAISY,
  daisyPlace,
  hourglassPlace,
  WINDMILL,
  windmillPlace,
} from "./formation-shapes.ts";
import {
  FISH,
  fishPlace,
  LILY,
  lilyPlace,
  PAPER_BOAT,
  paperBoatPlace,
} from "./formation-pond-shapes.ts";
import { ownsEntry, placeInMotion, turnedPoint, type Extent } from "./motions.ts";
import { alongPath, pathLength, samplePath, type SampledPath } from "./paths.ts";
import {
  inWhirlpool,
  offPath,
  SKIPPING,
  skippingPoint,
  stoneGap,
  stoneSide,
  SURFACE,
  surfaceDepth,
  TOUCHES,
  WHIRLPOOL,
  whirlpoolPoint,
} from "./pond-ways.ts";
import type { Enemy, GameState, Side } from "./state.ts";

/**
 * The formations and the ways in of a block: the kinds of `BLOCK_KINDS`. A block has `columns × rows` places. Its
 * group says the shape of the places (`formation`), the way of each enemy to its place (`entry`), in how many flights
 * the block comes (`flights`) and how the block moves at its places (`motion`, see `motions.ts`). All are pure
 * functions of the group, the kind, the place in the block and the time since the start of the wave.
 */

/**
 * The time of the motion of a block: the ticks since the start of the wave, or the clock of the march, which runs
 * faster with fewer members (`tickMarch()`).
 */
export function motionTick(state: GameState, block: AntGroup): number {
  return block.motion === "march" ? state.round.marchTicks : state.tick - state.round.startTick;
}

/**
 * A member of a block: its kind, its column and row in the block, the side from which it comes, and its time in its
 * state.
 */
export type InBlock = {
  kind: BlockKind;
  column: number;
  row: number;
  side: Side;
  stateTicks: number;
  /** Its place at a feast on the ground (`sim/chestnut-feasts.ts`), in place of its place in the block. */
  feastAt?: Point;
};

/**
 * The numbers of each way in:
 * - `time`: its time, as a part of `entrySeconds`.
 * - `evenSpeed`: true if the member goes at one speed. Then the members of a flight stay on one line. Else the
 *   member is fast at first and slow at the end.
 * - `gap`: the time between the starts of two members, as a part of `entryGapSeconds`. In the chain of the way
 *   "snake", the members need more room.
 */
const ENTRY: Record<BlockEntry, { time: number; evenSpeed: boolean; gap: number }> = {
  corners: { time: 1, evenSpeed: false, gap: 1 },
  snake: { time: 1.7, evenSpeed: true, gap: 1.4 },
  rain: { time: 0.8, evenSpeed: false, gap: 1 },
  loop: { time: 1.6, evenSpeed: true, gap: 1 },
  swoop: { time: 3.2, evenSpeed: true, gap: 1.2 },
  spiral: { time: 3.4, evenSpeed: true, gap: 1.2 },
  zigzag: { time: 3.8, evenSpeed: true, gap: 1.2 },
  rise: { time: 1.5, evenSpeed: true, gap: 1 },
  sides: { time: 1.3, evenSpeed: false, gap: 1 },
  fountain: { time: 1.4, evenSpeed: true, gap: 1 },
  helix: { time: 2.9, evenSpeed: true, gap: 1.2 },
  heart: { time: 3.2, evenSpeed: true, gap: 1.2 },
  eight: { time: 4, evenSpeed: true, gap: 1.2 },
  pincer: { time: 2.8, evenSpeed: true, gap: 1.2 },
  burst: { time: 2.6, evenSpeed: true, gap: 0 },
  cascade: { time: 2.9, evenSpeed: true, gap: 1.2 },
  carousel: { time: 4.2, evenSpeed: true, gap: 0 },
  braid: { time: 3.2, evenSpeed: true, gap: 1.2 },
  curls: { time: 3.3, evenSpeed: true, gap: 1.2 },
  surface: { time: 1.35, evenSpeed: true, gap: 1 },
  whirlpool: { time: 3.4, evenSpeed: true, gap: 1.2 },
  skipping: { time: 1.75, evenSpeed: true, gap: 1 },
};

/** The long ways in: each member follows one long path through the field, and takes its place only at its end. */
type PathEntry = Extract<
  BlockEntry,
  | "swoop"
  | "spiral"
  | "zigzag"
  | "helix"
  | "heart"
  | "eight"
  | "pincer"
  | "cascade"
  | "braid"
  | "curls"
>;

/**
 * The height of the low passes of the ways "swoop", "zigzag", "loop" and "pincer": along the bottom edge. There, an ant on its way
 * touches Seven even at the lowest place that he can reach. (The user's wish, 2026-12-08: before, Seven was safe from
 * all ways in at the bottom edge.)
 */
export const BOTTOM_PASS = -410;

/** The ways in that go low into the field, near Seven: the long ways, the loop and the rise from the bottom edge. */
export const LOW_WAYS = [
  "swoop",
  "spiral",
  "zigzag",
  "loop",
  "rise",
  "helix",
  "heart",
  "eight",
  "pincer",
  "cascade",
  "carousel",
  "braid",
  "curls",
  "whirlpool",
  "skipping",
] as const satisfies BlockEntry[];

/** The way "braid": its middle line, how far a string goes up and down from it, the length of one wave, and the factor of
 * the gap between two members. */
const BRAID = { middle: -190, high: 92, wave: 540, loose: 1.3 };

/** One string of the braid from the left edge to the right: the two strings are opposite waves. */
function braidString(side: Side): Point[] {
  return Array.from({ length: 24 }, (_, step) => {
    const x = -920 + step * 60;
    return {
      x,
      y: BRAID.middle + side * BRAID.high * Math.sin((2 * Math.PI * (x - 460)) / BRAID.wave),
    };
  });
}

/** The way "curls": the number of the curls, their radius, the way from one to the next, and their middle line. */
const CURLS = { loops: 3, steps: 16, radius: 145, apart: 370, from: -700, middle: -75 };

/** A point on the curls at an angle: 0 is the top before the first curl. The curls hang down. */
function onCurl(angle: number): Point {
  return {
    x: CURLS.from + (CURLS.apart * angle) / (2 * Math.PI) + CURLS.radius * Math.sin(angle),
    y: CURLS.middle + CURLS.radius * Math.cos(angle),
  };
}

/** The middle of the spiral of the way "spiral". */
const SPIRAL_MIDDLE: Point = { x: 0, y: -30 };

/**
 * The paths of the long ways in, for a member from the left side (a member from the right flies the mirror picture),
 * and the part of the way at which the member leaves the path for its place (the user's wish, 2026-12-07: the ants fly
 * complex paths first and take their places very late).
 * - "swoop": from the top corner down to the bottom edge, along it past Seven, in a wide curve up again, and to the
 *   middle.
 * - "spiral": from over the middle, around the middle of the field in a spiral that gets smaller, up to the middle.
 * - "zigzag": across the field and back, lower each time, the last time along the bottom edge, then up through the
 *   middle.
 * - "helix" (with "heart", "eight" and "pincer" new on 2026-12-12; the user missed variety in the ways in): the two
 *   sides come down the middle as two strands that wind around each other, then each one bends out and up.
 * - "heart": the two sides draw a heart: from the notch at the top over the round top of their half, down to the tip
 *   near Seven, and up through its middle.
 * - "eight": the two sides fly a large lying eight through the field, in opposite ways.
 * - "pincer": the two sides come down along the side edges as the jaws of an ant, close along the bottom edge and turn
 *   up in front of the middle. A gap stays between them: there, Seven is safe.
 * - "cascade" (with "braid", "curls" and "carousel" new on 2026-12-13): the two sides flow down wide stairs to the
 *   middle, as water over steps, and rise in two columns side by side.
 * - "braid": both halves come from the left, as two strings that weave through each other across the field. At the
 *   right, the string of the right half bends up to its places; the other one turns back over the braid to the left.
 *   `right` is the path of the right half: it is not a mirror picture.
 * - "curls": a flight comes from one side and draws three curls that hang down, as the cord of an old telephone.
 */
const PATH_POINTS: Record<PathEntry, { points: Point[]; right?: Point[]; leave: number }> = {
  swoop: {
    points: [
      { x: -920, y: 300 },
      { x: -620, y: 80 },
      { x: -430, y: -290 },
      { x: -150, y: BOTTOM_PASS },
      { x: 200, y: BOTTOM_PASS },
      { x: 500, y: -270 },
      { x: 590, y: -40 },
      { x: 560, y: 160 },
      { x: 300, y: 260 },
      { x: 0, y: 220 },
    ],
    leave: 0.86,
  },
  spiral: {
    points: [
      { x: -60, y: 560 },
      ...Array.from({ length: 17 }, (_, step) => {
        const angle = Math.PI / 2 + (step / 16) * 2 * Math.PI;
        const radius = 330 - (step / 16) * 150;
        return {
          x: SPIRAL_MIDDLE.x + Math.cos(angle) * radius * 1.35,
          y: SPIRAL_MIDDLE.y + Math.sin(angle) * radius,
        };
      }),
    ],
    leave: 0.88,
  },
  zigzag: {
    points: [
      { x: -920, y: 330 },
      { x: 450, y: 260 },
      { x: 590, y: 150 },
      { x: -450, y: 40 },
      { x: -590, y: -90 },
      { x: 450, y: -290 },
      { x: 590, y: BOTTOM_PASS },
      { x: -100, y: BOTTOM_PASS },
      { x: -150, y: -200 },
      { x: 0, y: 120 },
    ],
    leave: 0.86,
  },
  helix: {
    points: [
      // Four half turns around the middle line: the strands cross there.
      ...Array.from({ length: 17 }, (_, step) => ({
        x: -130 * Math.cos((step / 16) * 4 * Math.PI),
        y: 540 - step * 52,
      })),
      { x: -230, y: -370 },
      { x: -430, y: -290 },
      { x: -500, y: -80 },
      { x: -400, y: 100 },
      { x: -220, y: 170 },
    ],
    leave: 0.88,
  },
  heart: {
    points: [
      { x: -30, y: 540 },
      { x: -30, y: 330 },
      { x: -60, y: 190 },
      { x: -160, y: 290 },
      { x: -330, y: 340 },
      { x: -500, y: 270 },
      { x: -570, y: 110 },
      { x: -480, y: -70 },
      { x: -290, y: -230 },
      { x: -70, y: -370 },
      { x: -25, y: -260 },
      { x: -25, y: -80 },
      { x: -40, y: 80 },
    ],
    leave: 0.88,
  },
  eight: {
    points: [
      { x: -920, y: 380 },
      { x: -700, y: 250 },
      // One full turn of a lying eight, from its top left.
      ...Array.from({ length: 33 }, (_, step) => {
        const angle = (5 / 4 + step / 16) * Math.PI;
        return { x: 600 * Math.cos(angle), y: -60 + 240 * Math.sin(2 * angle) };
      }),
    ],
    leave: 0.88,
  },
  pincer: {
    points: [
      { x: -740, y: 540 },
      { x: -720, y: 250 },
      { x: -710, y: -60 },
      { x: -640, y: -300 },
      { x: -480, y: BOTTOM_PASS },
      { x: -260, y: BOTTOM_PASS },
      { x: -150, y: -320 },
      { x: -130, y: -120 },
      { x: -170, y: 100 },
    ],
    leave: 0.86,
  },
  cascade: {
    points: [
      { x: -920, y: 335 },
      ...[0, 1, 2].flatMap((step) => [
        { x: -790 + step * 225, y: 335 - step * 190 },
        { x: -640 + step * 225, y: 326 - step * 190 },
        { x: -595 + step * 225, y: 240 - step * 190 },
      ]),
      { x: -125, y: -235 },
      { x: -65, y: -240 },
      { x: -55, y: -120 },
      { x: -70, y: 60 },
    ],
    leave: 0.86,
  },
  braid: {
    points: [
      ...braidString(-1),
      { x: 590, y: BRAID.middle + 60 },
      { x: 600, y: BRAID.middle + 190 },
      { x: 450, y: BRAID.middle + 215 },
      { x: 200, y: BRAID.middle + 205 },
      { x: -60, y: BRAID.middle + 220 },
    ],
    right: [
      ...braidString(1),
      { x: 590, y: BRAID.middle + 60 },
      { x: 660, y: BRAID.middle + 230 },
      { x: 600, y: BRAID.middle + 400 },
    ],
    leave: 0.88,
  },
  curls: {
    points: [
      { x: -920, y: CURLS.middle + CURLS.radius },
      ...Array.from({ length: CURLS.loops * CURLS.steps + 1 }, (_, step) =>
        onCurl((2 * Math.PI * step) / CURLS.steps),
      ),
      { x: 560, y: CURLS.middle + CURLS.radius + 60 },
      { x: 600, y: CURLS.middle + CURLS.radius + 190 },
      { x: 420, y: CURLS.middle + CURLS.radius + 240 },
    ],
    leave: 0.88,
  },
};

const SAMPLED: Record<PathEntry, SampledPath> = {
  swoop: samplePath(PATH_POINTS.swoop.points),
  spiral: samplePath(PATH_POINTS.spiral.points),
  zigzag: samplePath(PATH_POINTS.zigzag.points),
  helix: samplePath(PATH_POINTS.helix.points),
  heart: samplePath(PATH_POINTS.heart.points),
  eight: samplePath(PATH_POINTS.eight.points),
  pincer: samplePath(PATH_POINTS.pincer.points),
  cascade: samplePath(PATH_POINTS.cascade.points),
  braid: samplePath(PATH_POINTS.braid.points),
  curls: samplePath(PATH_POINTS.curls.points),
};

/** The path of the right half of the braid. */
const BRAID_RIGHT = samplePath(PATH_POINTS.braid.right ?? []);

/**
 * The point of a member on a long way in: on the path (mirrored for a member from the right), then from the end of
 * the path on a soft curve to its place.
 */
function pathEntryPoint(entry: PathEntry, side: Side, place: Point, part: number): Point {
  const path = entry === "braid" && side === 1 ? BRAID_RIGHT : SAMPLED[entry];
  // The two strings of the braid have other lengths, but one speed: the shorter one leaves its path earlier.
  const leave = (PATH_POINTS[entry].leave * pathLength(path)) / pathLength(SAMPLED[entry]);
  const mirror = (point: Point): Point =>
    entry === "braid" ? point : { x: -side * point.x, y: point.y };
  if (part <= leave) return mirror(alongPath(path, part / leave));
  const end = mirror(alongPath(path, 1));
  const before = mirror(alongPath(path, 0.97));
  return offPath(end, before, place, (part - leave) / (1 - leave));
}

/**
 * The rings of the formation "ring" are ellipses, wider than high: thus 40 ants fit in the field. `RING_GAP` is the
 * least distance between two rings from top to bottom, `RING_WIDE` the ratio of width to height, and `RING_SPACING` the
 * least distance of two places along a ring. Both grow to the room of the kind (`roomOf()`).
 */
const RING_GAP = 70;
const RING_WIDE = 1.6;
const RING_SPACING = 80;
/** A ring turns one time in this time per ring from the middle: the outer rings turn slower. */
const RING_TURN_SECONDS = 9;

/**
 * One number for two sizes, as the key of a store. Each member asks the stores in each tick: a key of text took a third of
 * the time of a ring.
 */
const keyOf = (one: number, two: number): number => one * 100_003 + two;

/** An ellipse as a table of its points, evenly along its length, from its top to the left. */
type Ellipse = { points: Point[]; length: number };
const ELLIPSE_STEPS = 720;
/**
 * The ellipses that the game made, by their size. Each member of a ring needs them in each tick. Without this store,
 * one game with a ring took more than 3 minutes, not 0.1 seconds (measured on 2026-12-11).
 */
const ELLIPSES = new Map<number, Ellipse>();

/** The ellipse with the half width `wide` and the half height `high`, with its points evenly along its length. */
function ellipseOf(wide: number, high: number): Ellipse {
  const key = keyOf(wide, high);
  const known = ELLIPSES.get(key);
  if (known !== undefined) return known;
  const fine: Point[] = [];
  for (let step = 0; step <= ELLIPSE_STEPS * 4; step++) {
    const angle = Math.PI / 2 + (2 * Math.PI * step) / (ELLIPSE_STEPS * 4);
    fine.push({ x: Math.cos(angle) * wide, y: Math.sin(angle) * high });
  }
  const path = samplePath(fine);
  const points = Array.from({ length: ELLIPSE_STEPS }, (_, step) =>
    alongPath(path, step / ELLIPSE_STEPS),
  );
  const ellipse = { points, length: pathLength(path) };
  ELLIPSES.set(key, ellipse);
  return ellipse;
}

/** The point at the part `part` of the length of an ellipse (any number: the ellipse goes round). */
function onEllipse(ellipse: Ellipse, part: number): Point {
  const at = (((part % 1) + 1) % 1) * ELLIPSE_STEPS;
  const index = Math.floor(at);
  const from = ellipse.points[index % ELLIPSE_STEPS] ?? { x: 0, y: 0 };
  const to = ellipse.points[(index + 1) % ELLIPSE_STEPS] ?? from;
  const t = at - index;
  return { x: from.x + (to.x - from.x) * t, y: from.y + (to.y - from.y) * t };
}

/** The half height of ring number `ring` (1 is the inner ring) for a room. */
const ringHigh = (ring: number, room: number): number => Math.max(RING_GAP, room) * ring;

/**
 * The most places that ring number `ring` has for a room: two neighbors keep the room also where the ellipse bends
 * most (at its sides), at each turn of the ring.
 */
function ringRoom(ring: number, room: number): number {
  const high = ringHigh(ring, room);
  const ellipse = ellipseOf(high * RING_WIDE, high);
  let places = Math.floor(ellipse.length / Math.max(RING_SPACING, room));
  const fits = (count: number) => {
    // Two neighbors around the side of the ellipse (a quarter of the length from the top).
    const a = onEllipse(ellipse, 0.25 - 0.5 / count);
    const b = onEllipse(ellipse, 0.25 + 0.5 / count);
    return Math.hypot(a.x - b.x, a.y - b.y) >= room;
  };
  while (places > 1 && !fits(places)) places -= 1;
  return places;
}

/** The middle of a block from left to right, in columns. */
const middleOf = (block: AntGroup): number => (block.columns - 1) / 2;

/** The places in each ring, by the number of members and the room: each member of a ring needs them in each tick. */
const RING_COUNTS = new Map<number, number[]>();

/**
 * The number of places in each ring of the formation "ring", from the inner ring out, for a room (the room of the
 * flying ant without one). There are as few rings as possible, and an outer ring has more places, in the ratio of its
 * length.
 */
export function ringCounts(count: number, room = roomOf("ant")): number[] {
  const key = keyOf(count, room);
  const known = RING_COUNTS.get(key);
  if (known !== undefined) return known;
  const rooms: number[] = [];
  let all = 0;
  while (all < count) {
    const places = ringRoom(rooms.length + 1, room);
    rooms.push(places);
    all += places;
  }
  const counts: number[] = [];
  let before = 0;
  let sum = 0;
  for (const places of rooms) {
    sum += places;
    const upTo = Math.round((count * sum) / all);
    counts.push(upTo - before);
    before = upTo;
  }
  RING_COUNTS.set(key, counts);
  return counts;
}

/** The place of number `slot` in the formation "ring", around the point (0, 0), at a tick. */
function ringPlace(slot: number, count: number, room: number, tick: number): Point {
  const counts = ringCounts(count, room);
  let first = 0;
  let ring = 0;
  while (slot >= first + (counts[ring] ?? 0)) {
    first += counts[ring] ?? 0;
    ring += 1;
  }
  const high = ringHigh(ring + 1, room);
  // One ring turns to the left, the next ring to the right. The places of a ring are even along its length.
  const turn = ((ring % 2 === 0 ? 1 : -1) * tick * TICK_SECONDS) / (RING_TURN_SECONDS * (ring + 1));
  return onEllipse(ellipseOf(high * RING_WIDE, high), (slot - first) / (counts[ring] ?? 1) + turn);
}

/**
 * The formations of small turning circles: "wheels" are up to 3 large wheels side by side, "squads" are many small
 * squads of `size` in rows of up to 4 (the user's wish, 2026-12-10: the enemies circle all the time). `turnSeconds` is
 * the time of one turn; neighbors turn the other way. The squads come in at most 2 rows: with more than 8 squads (the
 * free play with many enemies), a row holds more. In 3 rows, the lowest row was in the part of Seven.
 */
const CLUSTERS = {
  wheels: { size: 14, perRow: 3, turnSeconds: 7 },
  squads: { size: 5, perRow: 4, turnSeconds: 3.5 },
} as const;

/** The most members on a circle of `radius` rooms: two neighbors keep the room. */
const onCircle = (radius: number): number =>
  Math.max(Math.floor(Math.PI / Math.asin(Math.min(1 / (2 * radius), 1))), 3);

/**
 * The circles of a wheel of `count` members, from the inner circle out: the radius of each (in rooms) and its members.
 * Two circles are a room apart, and the inner circle is at least a room from the middle. Up to 18 members, the circles
 * are at 1 and 2 rooms. A larger wheel (the free play with many enemies) has its outer circle as small as it can be,
 * in steps of a tenth of a room: with whole rooms only, a wheel of 20 members had 3 circles, with 2 members on the
 * outer one, and the 3 wheels were wider than the field.
 */
const WHEELS = new Map<number, { radius: number; members: number }[]>();
function wheelCircles(count: number): { radius: number; members: number }[] {
  const known = WHEELS.get(count);
  if (known !== undefined) return known;
  for (let tenths = 10; ; tenths += tenths < 20 ? 10 : 1) {
    // The circles at the outer radius, one room less, and so on, down to one room.
    const inner = 1 + ((tenths - 10) % 10) / 10;
    const radii = Array.from({ length: Math.floor((tenths - 10) / 10) + 1 }, (_, i) => inner + i);
    if (radii.reduce((sum, radius) => sum + onCircle(radius), 0) < count) continue;
    let left = count;
    const circles = radii.map((radius) => {
      const members = Math.min(onCircle(radius), left);
      left -= members;
      return { radius, members };
    });
    WHEELS.set(count, circles);
    return circles;
  }
}

/** The radius of the circle of a squad of `count` members: two neighbors keep the room. */
const squadRadius = (count: number, room: number): number =>
  count <= 1 ? 0 : room / (2 * Math.sin(Math.PI / Math.max(count, 2)));

/** The clusters in one row in a level from the side. */
const SIDE_CLUSTERS: Record<keyof typeof CLUSTERS, number> = { wheels: 1, squads: 3 };

/** The place of a member in a formation of clusters ("wheels" or "squads"), with the middle at x = 0. */
function clusterPlace(
  kind: keyof typeof CLUSTERS,
  block: AntGroup,
  slot: number,
  room: number,
  tick: number,
): Point {
  const { size, perRow, turnSeconds } = CLUSTERS[kind];
  const count = block.columns * block.rows;
  const clusters = Math.max(
    kind === "wheels" ? Math.min(Math.ceil(count / size), perRow) : Math.ceil(count / size),
    1,
  );
  // The members spread evenly over the clusters.
  const cluster = Math.floor((slot * clusters) / count);
  const firstOf = (index: number) => Math.ceil((index * count) / clusters);
  const members = firstOf(cluster + 1) - firstOf(cluster);
  const index = slot - firstOf(cluster);
  const largest = Math.ceil(count / clusters);
  // The radius of a cluster, and the place of the member in its cluster.
  let radius: number;
  let local: { radius: number; part: number };
  if (kind === "wheels") {
    radius = (wheelCircles(largest).at(-1)?.radius ?? 1) * room;
    const own = wheelCircles(members);
    let first = 0;
    let circle = 0;
    while (index >= first + (own[circle]?.members ?? 0)) {
      first += own[circle]?.members ?? 0;
      circle += 1;
    }
    const { radius: circleRadius = 1, members: onIt = 1 } = own[circle] ?? {};
    local = { radius: circleRadius * room, part: (index - first) / onIt };
  } else {
    radius = squadRadius(largest, room);
    local = { radius: squadRadius(members, room), part: index / members };
  }
  // The clusters in rows from the top; a row is as wide as it needs.
  // In a level from the side, the field is narrow and deep: the clusters stand more behind each other.
  const side = block.view === "side";
  const wideRow = kind === "squads" ? Math.max(perRow, Math.ceil(clusters / 2)) : perRow;
  const inOneRow = side ? SIDE_CLUSTERS[kind] : wideRow;
  const row = Math.floor(cluster / inOneRow);
  const inRow = cluster - row * inOneRow;
  const rowCount = Math.min(inOneRow, clusters - row * inOneRow);
  const across = side
    ? 2 * radius + room + 20
    : Math.max(2 * radius + room + 60, block.spacingX * 2.6);
  const down = 2 * radius + room + 40;
  const top = Math.min(block.top, FIELD.height / 2 - 40) - radius;
  const middle = { x: (inRow - (rowCount - 1) / 2) * across, y: top - row * down };
  const way = cluster % 2 === 0 ? 1 : -1;
  const angle =
    Math.PI / 2 + 2 * Math.PI * (local.part + (way * tick * TICK_SECONDS) / turnSeconds);
  return {
    x: middle.x + Math.cos(angle) * local.radius,
    y: middle.y + Math.sin(angle) * local.radius,
  };
}

/**
 * The formation "coil": one line of members winds out from a middle, as a snail shell, and turns (`turnSeconds`). The
 * idea is the spiral of Chicken Invaders 4. ("spiral" is the name of a way in.)
 * - A coil needs much height: a large block makes up to `coils` coils side by side, with about `size` members each,
 *   `gap` apart. Neighbors turn in opposite ways.
 * - Two members on the line keep the room of the kind (and `extra`), and so do two windings. The inner winding starts
 *   at `start` rooms from the middle. The line is searched in steps of `step` (an angle).
 * - The coils are high in the field (`top` under the top edge): the motions that go down have room under them.
 * - A coil shows its whole width only in a turn: its extent comes from its places at `samples` times of a turn.
 */
const COIL = {
  size: 12,
  coils: 3,
  turnSeconds: 11,
  gap: 40,
  extra: 6,
  start: 0.6,
  step: 0.01,
  top: 40,
  samples: 12,
};

/** The places on a coil of `count` members for a room, from the middle out, around the point (0, 0). */
const COILS = new Map<number, Point[]>();
function coilPoints(count: number, room: number): Point[] {
  const key = keyOf(count, room);
  const known = COILS.get(key);
  if (known !== undefined) return known;
  // The radius grows by `wind` in each full turn: two windings are a little more than a room apart.
  const wind = room + COIL.extra;
  const start = room * COIL.start;
  const points: Point[] = [];
  let last: Point | undefined;
  for (let angle = 0; points.length < count; angle += COIL.step) {
    const radius = start + (wind * angle) / (2 * Math.PI);
    const point = { x: Math.cos(angle) * radius, y: Math.sin(angle) * radius };
    if (last === undefined || Math.hypot(point.x - last.x, point.y - last.y) >= room + 2) {
      points.push(point);
      last = point;
    }
  }
  COILS.set(key, points);
  return points;
}

/** The place of a member in the formation "coil", with the middle of the block at x = 0. */
function coilPlace(block: AntGroup, slot: number, room: number, tick: number): Point {
  const count = block.columns * block.rows;
  const coils = clamp(Math.ceil(count / COIL.size), 1, COIL.coils);
  const coil = Math.floor((slot * coils) / count);
  const first = Math.ceil((coil * count) / coils);
  const members = Math.ceil(((coil + 1) * count) / coils) - first;
  const point = coilPoints(members, room)[slot - first] ?? { x: 0, y: 0 };
  // The radius of the largest coil: its outer winding stays under the top edge. The line winds out: its last point is the
  // farthest one.
  const outer = coilPoints(Math.ceil(count / coils), room).at(-1) ?? { x: 0, y: 0 };
  const radius = Math.hypot(outer.x, outer.y) + room / 2;
  const middle = {
    x: (coil - (coils - 1) / 2) * (2 * radius + COIL.gap),
    y: FIELD.height / 2 - COIL.top - radius,
  };
  const way = coil % 2 === 0 ? 1 : -1;
  const angle = (way * 2 * Math.PI * tick * TICK_SECONDS) / COIL.turnSeconds;
  return turnedPoint({ x: middle.x + point.x, y: middle.y + point.y }, middle, angle);
}

/** The columns of the formation "pillars": two in a pair are this part of a place apart, or a room if that is more. */
const PILLAR_PAIR = 0.6;

/** The place of a member in the shape of its formation, with no motion. The middle of the block is at x = 0. */
function shapePlace(block: AntGroup, member: InBlock, tick: number): Point {
  const room = roomOf(member.kind);
  // The places keep the room of the kind: a block of big ants grows.
  const spacingX = Math.max(block.spacingX, room);
  const spacingY = Math.max(block.spacingY, room);
  const middle = middleOf(block);
  const fromMiddle = member.column - middle;
  const top = block.top - member.row * spacingY;
  const center = block.top - ((block.rows - 1) * spacingY) / 2;
  const slot = member.row * block.columns + member.column;
  switch (block.formation) {
    case "block":
      return { x: fromMiddle * spacingX, y: top };
    case "wedge": {
      // A V that points down at Seven: the middle columns hang lower.
      const dip = spacingY * 0.35;
      return {
        x: fromMiddle * spacingX,
        y: top - (middle - Math.abs(fromMiddle)) * dip - spacingY * 0.5,
      };
    }
    case "wings": {
      // Two closer halves with a gap in the middle. The outer columns are a little higher, as in a block of 10
      // columns at most: the outer columns of a wider block (the free play with many enemies) went over the top edge.
      // The middle column of an odd block stays in the middle of the gap.
      const side = Math.sign(fromMiddle);
      return {
        x: fromMiddle * Math.max(spacingX * 0.85, room) + side * spacingX * 0.9,
        y: top + Math.min(Math.abs(fromMiddle), 4.5) * spacingY * 0.12 - spacingY * 0.25,
      };
    }
    case "ring": {
      const count = block.columns * block.rows;
      const ring = ringPlace(slot, count, room, tick);
      // A small block (with few rows) has its middle high: the outer ring stays under the top edge.
      const outer = ringHigh(ringCounts(count, room).length, room);
      return { x: ring.x, y: Math.min(center, FIELD.height / 2 - 40 - outer) + ring.y };
    }
    case "wheels":
    case "squads":
      return clusterPlace(block.formation, block, slot, room, tick);
    case "checker": {
      // Each second row is half a place to the right: a member has its neighbors of the next row at a slant. A checker
      // of one row (the free play with few enemies) is a plain row: else it is not in the middle, and its motion takes
      // it out of the field at one side.
      const shift = block.rows === 1 ? 0 : member.row % 2 === 0 ? -0.25 : 0.25;
      return { x: (fromMiddle + shift) * spacingX, y: top };
    }
    case "pillars": {
      // The columns in pairs, as pillars, with a wide gap between two pillars (the idea is the columns of Chicken
      // Invaders 4). A last column alone does not move to a partner; an odd block moves a little to the left, to its
      // middle.
      const pull = (spacingX - Math.max(room, spacingX * PILLAR_PAIR)) / 2;
      const alone = member.column === block.columns - 1 && member.column % 2 === 0;
      const toPartner = alone ? 0 : member.column % 2 === 0 ? 1 : -1;
      const shift = block.columns % 2 === 1 ? -pull / 2 : 0;
      return { x: fromMiddle * spacingX + toPartner * pull + shift, y: top };
    }
    case "coil":
      return coilPlace(block, slot, room, tick);
    case "windmill":
      return windmillPlace(slot, block.columns * block.rows, room, tick);
    case "daisy":
      return daisyPlace(slot, block.columns * block.rows, room, tick);
    case "chevrons":
      return chevronPlace(slot, block.columns * block.rows, room);
    case "hourglass":
      return hourglassPlace(slot, block.columns * block.rows, room);
    case "lily":
      return lilyPlace(slot, block.columns * block.rows, room, tick);
    case "fish":
      return fishPlace(slot, block.columns * block.rows, room, tick);
    case "paperboat":
      return paperBoatPlace(slot, block.columns * block.rows, room, tick);
  }
}

/** The times of one turn at which the extent of a formation looks at its places. Without them: only the start. */
const TURN_SAMPLES: Partial<Record<BlockFormation, number>> = {
  coil: COIL.turnSeconds,
  windmill: WINDMILL.turnSeconds,
  daisy: DAISY.turnSeconds,
  lily: LILY.rockSeconds,
  fish: FISH.swingSeconds,
  paperboat: PAPER_BOAT.seconds,
};

/**
 * The extents of the shapes of the blocks, for each kind: the motions need them for each member in each tick. Without
 * this store, the replays of the guard took 4 times as long (measured on 2026-12-11).
 */
const EXTENTS = new WeakMap<AntGroup, Map<BlockKind, Extent>>();

/** The extent of the shape of a block of a kind (see `Extent`). */
export function extentOf(block: AntGroup, kind: BlockKind): Extent {
  const known = EXTENTS.get(block)?.get(kind);
  if (known !== undefined) return known;
  const places: Point[] = [];
  // A coil, a windmill and a daisy show their whole width only in a turn: their places at some times of the turn.
  const turnSeconds = TURN_SAMPLES[block.formation];
  const ticks =
    turnSeconds === undefined
      ? [0]
      : Array.from({ length: COIL.samples }, (_, part) =>
          ticksOf((part * turnSeconds) / COIL.samples),
        );
  for (const tick of ticks) {
    for (let row = 0; row < block.rows; row++) {
      for (let column = 0; column < block.columns; column++) {
        places.push(shapePlace(block, { kind, column, row, side: -1, stateTicks: 0 }, tick));
      }
    }
  }
  const xs = places.map((place) => place.x);
  const ys = places.map((place) => place.y);
  const middle = {
    x: (Math.min(...xs) + Math.max(...xs)) / 2,
    y: (Math.min(...ys) + Math.max(...ys)) / 2,
  };
  // A formation that turns: its places at the start do not show its whole width.
  const turns = isOneOf(TURNING_FORMATIONS, block.formation);
  const extent = {
    middle,
    halfWidth: Math.max(...xs.map((x) => Math.abs(x - middle.x))) + (turns ? roomOf(kind) / 2 : 0),
    highest: Math.max(...ys) + (turns ? roomOf(kind) / 2 : 0),
    lowest: Math.min(...ys) - (turns ? roomOf(kind) / 2 : 0),
    margin: roomOf(kind) / 2,
    field: fieldOf(block.view ?? "front"),
  };
  const byKind = EXTENTS.get(block) ?? new Map<BlockKind, Extent>();
  byKind.set(kind, extent);
  EXTENTS.set(block, byKind);
  return extent;
}

/**
 * The place of a member in its formation at a tick since the start of its wave: its place in the shape, moved by the
 * motion of the block (`placeInMotion()` in `motions.ts`).
 */
export function placeOf(block: AntGroup, member: InBlock, tick: number): Point {
  if (member.feastAt !== undefined) return member.feastAt;
  return placeInMotion(
    block,
    extentOf(block, member.kind),
    shapePlace(block, member, tick),
    member,
    tick,
    (slot) => shapePlace(block, { ...member, ...slot }, tick),
  );
}

/** The top corner out of the field at a side. */
function cornerOf(side: Side): Point {
  return { x: side * (FIELD.width / 2 + 120), y: FIELD.height / 2 + 80 };
}

/** A point on a cubic Bezier curve. `part` goes from 0 to 1. */
function bezier(from: Point, first: Point, second: Point, to: Point, part: number): Point {
  const rest = 1 - part;
  const a = rest * rest * rest;
  const b = 3 * rest * rest * part;
  const c = 3 * rest * part * part;
  const d = part * part * part;
  return {
    x: a * from.x + b * first.x + c * second.x + d * to.x,
    y: a * from.y + b * first.y + c * second.y + d * to.y,
  };
}

/** The middle of the loop of the way "loop", and its radius. */
const loopAt = (side: Side): { middle: Point; radius: number } => ({
  middle: { x: side * 260, y: BOTTOM_PASS + 210 },
  radius: 210,
});

/** The way "snake" goes this far across the field. */
const SNAKE_LENGTH = (FIELD.width + 100) * 0.8;

/** The start of the way "snake": out of the field at the side edge, high up. */
const snakeStart = (side: Side): Point => ({ x: side * (FIELD.width / 2 + 120), y: 250 });

/** The start of the way "rain": out of the field over the place. */
const rainStart = (place: Point): Point => ({ x: place.x, y: FIELD.height / 2 + 80 });

/**
 * The way "rise" from the bottom edge: the member waits under the edge, comes up slowly until its head shows over the
 * edge (`peek`, the warning: in the first `peekPart` of its time), then it rises straight up past Seven to its place.
 * It is slow near the edge and fast in the middle of the field.
 */
const RISE = { below: -FIELD.height / 2 - 60, peek: -FIELD.height / 2 + 18, peekPart: 0.5 };

/**
 * The way "fountain": the members of each half drop in one after the other over the middle of the top edge, `apart`
 * from the middle at their side, straight down to the height `split`, on down a little, and then each one bends out and
 * up to its place, as the water of a fountain. The straight line is the first `line` part of the way. The curve starts
 * at the same speed as the line (`dip`): else the members bunch up where the line ends. It bends out a little wider
 * than the place (`wide`) and comes up to the place from `under` it.
 */
const FOUNTAIN = {
  top: FIELD.height / 2 + 80,
  split: 160,
  apart: 60,
  line: 0.35,
  dip: 230,
  wide: 1.15,
  under: 120,
};

/**
 * The way "burst": the members come from over the top edge as one ball that turns, down to `middle`. There it pulls
 * itself together (`tight`, the warning), then it bursts, and each member flies out to its place. The ball is in the
 * field at the part `arrive` of the way and bursts at `burst`. Its members keep the room of the kind: each one is
 * `spread` rooms times the root of its number from the middle, a golden angle further than the one before it.
 */
const BURST = { middle: 60, arrive: 0.4, burst: 0.62, tight: 0.8, spread: 0.57, turns: 0.6 };
const GOLDEN_ANGLE = Math.PI * (3 - Math.sqrt(5));

/** The point of a member on the way "burst" (`BURST`). */
function burstPoint(block: AntGroup, member: InBlock, place: Point, part: number): Point {
  const { middle, arrive, burst, tight, spread, turns } = BURST;
  const room = roomOf(member.kind);
  const radiusOf = (slot: number) => spread * room * Math.sqrt(slot + 0.5);
  const slot = member.row * block.columns + member.column;
  const top = FIELD.height / 2 + radiusOf(block.rows * block.columns) + room;
  const inBall = (at: number): Point => {
    const down = smooth(Math.min(at / arrive, 1));
    const pull = smooth(clamp((at - arrive) / (burst - arrive), 0, 1));
    const radius = radiusOf(slot) * (1 - (1 - tight) * pull);
    const angle = slot * GOLDEN_ANGLE + 2 * Math.PI * turns * at;
    return {
      x: Math.cos(angle) * radius,
      y: top + (middle - top) * down + Math.sin(angle) * radius,
    };
  };
  if (part <= burst) return inBall(part);
  const from = inBall(burst);
  const out = (part - burst) / (1 - burst);
  // Fast at first, as a burst, and slow at the place.
  const ease = 1 - (1 - out) ** 3;
  return { x: from.x + (place.x - from.x) * ease, y: from.y + (place.y - from.y) * ease };
}

/**
 * The way "carousel": the block comes as one large flat ring that turns. It sinks from over the top edge (until `down`,
 * slower and slower: the warning) to `middle`. Then it gives its members off one by one: on the upper side of the ring,
 * each one leaves it under its own place and flies up (`peel`). The ring turns `turns` times from `from` to `to`.
 * Seven is safe in the ring and under it.
 */
const CAROUSEL = {
  wide: 715,
  high: 155,
  middle: -95,
  down: 0.3,
  from: 0.28,
  to: 0.86,
  turns: 1.5,
  peel: 0.14,
};

/** The part of an ellipse, from its top to the left, over which a point with this x is: from -0.25 to 0.25. */
function partOver(ellipse: Ellipse, x: number): number {
  let left = 0.25;
  let right = -0.25;
  for (let step = 0; step < 14; step++) {
    const middle = (left + right) / 2;
    if (onEllipse(ellipse, middle).x < x) left = middle;
    else right = middle;
  }
  return (left + right) / 2;
}

/** The point of a member on the way "carousel" (`CAROUSEL`). */
function carouselPoint(block: AntGroup, member: InBlock, place: Point, part: number): Point {
  const { wide, high, middle, down, from, to, turns, peel } = CAROUSEL;
  // The seats in the ring: row by row, and in each row from the right. Thus a member leaves after the one over it.
  const seat =
    (member.row * block.columns + block.columns - 1 - member.column) / (block.rows * block.columns);
  const ring = ellipseOf(wide, high);
  const above = FIELD.height / 2 + high + roomOf(member.kind);
  const speed = turns / (to - from);
  const inRing = (at: number): Point => {
    const sunk = 1 - (1 - Math.min(at / down, 1)) ** 2.4;
    const { x, y } = onEllipse(ring, (at - from) * speed - 0.25 - seat);
    return { x, y: above + (middle - above) * sunk + y };
  };
  const leaves = from + (partOver(ring, place.x) + 0.25 + seat) / speed;
  if (part <= leaves) return inRing(part);
  const start = inRing(leaves);
  return bezier(
    start,
    { x: start.x - 70, y: start.y + 30 },
    { x: place.x, y: (start.y + place.y) / 2 },
    place,
    1 - (1 - Math.min((part - leaves) / peel, 1)) ** 1.8,
  );
}

/** The ways in on which the two sides cross each other more than one time. */
const CROSSING_WAYS = ["helix", "eight", "braid"] as const satisfies BlockEntry[];

/** The start of the way "sides": out of the field at its side edge, a little over the height of its place. */
const sidesStart = (side: Side, place: Point): Point => ({
  x: side * (FIELD.width / 2 + 100),
  y: place.y + 60,
});

/**
 * The point of a member on its way in. `part` goes from 0 (the start out of the field) to 1 (its place).
 * - "corners": from its top corner, it dives down into the field, then it climbs to its place.
 * - "snake": all members of a flight come from one side edge on the same wavy line, one after the other as a long
 *   chain. Each one leaves the line to its place a little before the line is over its place.
 * - "rain": straight down from over its place, with a small swing.
 * - "loop": from its top corner, a full loop in the field at its side, down to the bottom edge, then up to its place.
 * - "swoop", "spiral", "zigzag", "helix", "heart", "eight", "pincer": the long ways in (`PATH_POINTS`).
 * - "rise": from under the bottom edge: the head of each column shows first, then the column rises past Seven as one
 *   train to its places (`RISE`).
 * - "sides": from its side edge, nearly level, on a soft curve to its place.
 * - "fountain": near the middle of the top edge straight down, then out and up to its place (`FOUNTAIN`).
 * - "burst": in a ball to the middle of the field, then out to its place (`BURST`).
 * - "carousel": in a large ring that turns, then off at its top to its place (`CAROUSEL`).
 * - "surface", "whirlpool", "skipping": the ways of the pond (`pond-ways.ts`).
 */
function entryPoint(block: AntGroup, member: InBlock, place: Point, part: number): Point {
  const side = member.side;
  switch (block.entry) {
    case "corners":
      return bezier(
        cornerOf(side),
        { x: side * 450, y: -480 },
        { x: place.x - side * 150, y: place.y - 380 },
        place,
        part,
      );
    case "snake": {
      const start = snakeStart(side);
      const across = side * SNAKE_LENGTH;
      const line = {
        x: start.x - across * part,
        y: start.y - 150 * Math.sin(2 * Math.PI * 1.25 * part),
      };
      // It leaves the line a little before the line is over its place: near places early, far places late.
      const over = (start.x - place.x) / across;
      const from = clamp(over - 0.2, 0.1, 0.6);
      const leave = smooth((part - from) / (1 - from));
      return {
        x: line.x + (place.x - line.x) * leave,
        y: line.y + (place.y - line.y) * leave,
      };
    }
    case "rain": {
      const start = rainStart(place);
      return {
        x: place.x + 18 * Math.sin(part * Math.PI * 3) * (1 - part),
        y: start.y + (place.y - start.y) * part,
      };
    }
    case "loop": {
      const { middle, radius } = loopAt(side);
      // The top of the loop. A member that comes from the left flies through it to the right, and back.
      const loopTop = { x: middle.x, y: middle.y + radius };
      if (part < 0.3) {
        return bezier(
          cornerOf(side),
          { x: side * 600, y: 250 },
          { x: loopTop.x + side * 250, y: loopTop.y },
          loopTop,
          part / 0.3,
        );
      }
      if (part < 0.65) {
        const angle = Math.PI / 2 + side * 2 * Math.PI * ((part - 0.3) / 0.35);
        return {
          x: middle.x + Math.cos(angle) * radius,
          y: middle.y + Math.sin(angle) * radius,
        };
      }
      return bezier(
        loopTop,
        { x: loopTop.x - side * 250, y: loopTop.y },
        { x: place.x, y: place.y - 200 },
        place,
        (part - 0.65) / 0.35,
      );
    }
    case "swoop":
    case "spiral":
    case "zigzag":
    case "helix":
    case "heart":
    case "eight":
    case "pincer":
    case "cascade":
    case "braid":
    case "curls":
      return pathEntryPoint(block.entry, side, place, part);
    case "burst":
      return burstPoint(block, member, place, part);
    case "carousel":
      return carouselPoint(block, member, place, part);
    case "surface":
      // It comes up at its place: only its depth changes (`surfaceDepth()`).
      return place;
    case "whirlpool":
      return whirlpoolPoint(inWhirlpool(block, member).arm, place, part);
    case "skipping":
      return skippingPoint(slotOf(block, member), place, roomOf(member.kind), part);
    case "rise": {
      // The members of a column rise as one train under their places, each row the room of a row behind the row over
      // it: the head of the train peeks, the rest waits under the edge. It moves to the sides with the block.
      const behind = member.row * Math.max(block.spacingY, roomOf(member.kind));
      if (part < RISE.peekPart) {
        return {
          x: place.x,
          y: RISE.below + (RISE.peek - RISE.below) * smooth(part / RISE.peekPart) - behind,
        };
      }
      const up = (part - RISE.peekPart) / (1 - RISE.peekPart);
      return {
        x: place.x + 16 * Math.sin(up * Math.PI * 3) * (1 - up),
        y: RISE.peek + (place.y + behind - RISE.peek) * smooth(up) - behind,
      };
    }
    case "sides": {
      const start = sidesStart(side, place);
      return bezier(
        start,
        { x: side * (FIELD.width / 2 - 250), y: start.y },
        { x: place.x + side * 220, y: place.y - 70 },
        place,
        part,
      );
    }
    case "fountain": {
      const { top, split, apart, line, dip } = FOUNTAIN;
      const x = side * apart;
      if (part < line) return { x, y: top + (split - top) * (part / line) };
      return bezier(
        { x, y: split },
        { x, y: split - dip },
        { x: place.x * FOUNTAIN.wide, y: place.y - FOUNTAIN.under },
        place,
        (part - line) / (1 - line),
      );
    }
  }
}

/**
 * A member on its way in, in the field of its block. In a level from the side, the way is the same way, drawn out of the
 * wide field into the deep one: the place goes into the wide field, and each point of the way comes back. Thus the way
 * ends exactly at the place.
 */
function wayPoint(block: AntGroup, member: InBlock, place: Point, part: number): Point {
  if (block.view !== "side") return entryPoint(block, member, place, part);
  const { x, y } = entryPoint(
    block,
    member,
    {
      x: place.x / acrossOf(SIDE_FIELD, 1),
      y: SIDE_FIELD.top - (SIDE_FIELD.top - place.y) / depthOf(SIDE_FIELD, 1),
    },
    part,
  );
  return {
    x: acrossOf(SIDE_FIELD, x),
    y: SIDE_FIELD.top - depthOf(SIDE_FIELD, SIDE_FIELD.top - y),
  };
}

/** The number of a member in its block, row by row. */
const slotOf = (block: AntGroup, member: { column: number; row: number }): number =>
  member.row * block.columns + member.column;

/** The start of the way in of a member, out of the field. It waits there. */
export function entryStart(block: AntGroup, member: InBlock, place: Point): Point {
  return wayPoint(block, member, place, 0);
}

/** The time of the way in of one member, in ticks. */
const entryTicksOf = (block: AntGroup): number =>
  ticksOf(block.entrySeconds * ENTRY[block.entry].time);

/**
 * The point of a member on its way in, in the state "entering". `arrived` is true at the end of the way: then the
 * member takes its place in the formation.
 */
export function entryOf(
  block: AntGroup,
  member: InBlock,
  place: Point,
): { point: Point; arrived: boolean } {
  // A block whose motion brings it into the field (a flyby, the lanes) is at its place at once.
  if (ownsEntry(block.motion)) return { point: place, arrived: true };
  const entryTicks = entryTicksOf(block);
  const done = Math.min(member.stateTicks / entryTicks, 1);
  const rest = 1 - done;
  return {
    point: wayPoint(block, member, place, ENTRY[block.entry].evenSpeed ? done : 1 - rest * rest),
    arrived: member.stateTicks >= entryTicks,
  };
}

/**
 * One tick of the way in of a member, in the state "entering": its point, how deep it is (`sunk`), and the rings that it
 * makes there. At the end, it is in the state "formation". All kinds of blocks use it.
 */
export function enterBlock(
  member: Extract<Enemy, { kind: BlockKind }>,
  block: AntGroup,
  place: Point,
  events: SimEvent[],
): void {
  const { point, arrived } = entryOf(block, member, place);
  member.x = point.x;
  member.y = point.y;
  if (!ownsEntry(block.motion)) onWater(member, block, events);
  if (arrived) setState(member, "formation");
}

/** The rings and splashes of a member on a way over or out of the water. */
function onWater(
  member: Extract<Enemy, { kind: BlockKind }>,
  block: AntGroup,
  events: SimEvent[],
): void {
  if (!isOneOf(WATER_ENTRIES, block.entry)) return;
  const ticks = entryTicksOf(block);
  const now = member.stateTicks / ticks;
  const before = (member.stateTicks - 1) / ticks;
  const passes = (part: number) => before < part && now >= part;
  const { x, y, kind } = member;
  const size = roomOf(kind) / roomOf("ant");
  if (block.entry === "surface") {
    member.sunk = surfaceDepth(now);
    if (SURFACE.rings.some(passes)) events.push({ type: "water-ring", x, y, size: size * 0.8 });
    if (passes(SURFACE.breaks))
      events.push({ type: "water-splash", x, y, size: size * SURFACE.splash });
    return;
  }
  if (!TOUCHES.some(passes)) return;
  // The middle of the stone makes the splash, the ones around it only rings.
  const leads = slotOf(block, member) % SKIPPING.packet === 0;
  events.push({
    type: leads ? "water-splash" : "water-ring",
    x,
    y: y - roomOf(kind) * 0.2,
    size: size * (leads ? 1 : 0.6),
  });
}

/**
 * The part of each way on which all members of a side fly on one line, one after the other: "snake" until the first
 * member leaves the line, "loop" until the end of the loop, the long ways until they leave their paths. 0 for the ways
 * on which each member has its own line.
 */
function sharedPart(entry: BlockEntry): number {
  switch (entry) {
    case "snake":
      return 0.1;
    case "loop":
      return 0.65;
    case "swoop":
    case "spiral":
    case "zigzag":
    case "helix":
    case "heart":
    case "eight":
    case "pincer":
    case "cascade":
    case "braid":
    case "curls":
      return PATH_POINTS[entry].leave;
    case "fountain":
      return FOUNTAIN.line;
    case "whirlpool":
      return WHIRLPOOL.leave;
    case "corners":
    case "rain":
    case "rise":
    case "sides":
    case "burst":
    case "carousel":
    case "surface":
    case "skipping":
      return 0;
  }
}

/**
 * The least time between the starts of two members of a kind on the line of a way (`sharedPart()`): the time in which
 * a member flies the room of its kind (`roomOf()`) where the line is slowest. 0 for the other ways.
 */
function chainGap(block: AntGroup, kind: BlockKind): number {
  const seconds = block.entrySeconds * ENTRY[block.entry].time;
  if (block.entry === "skipping") return stoneGap(roomOf(kind), seconds);
  const shared = sharedPart(block.entry);
  if (shared === 0) return 0;
  const member: InBlock = { kind, column: 0, row: 0, side: -1, stateTicks: 0 };
  const steps = 120;
  let slowest = Infinity;
  let before = wayPoint(block, member, { x: 0, y: 0 }, 0);
  for (let step = 1; step <= steps; step++) {
    const point = wayPoint(block, member, { x: 0, y: 0 }, (shared * step) / steps);
    const speed = Math.hypot(point.x - before.x, point.y - before.y) / ((seconds * shared) / steps);
    slowest = Math.min(slowest, speed);
    before = point;
  }
  const least = roomOf(kind) / slowest;
  // A string of the braid flies through the gaps of the other one, at a slant: they need more room.
  if (block.entry === "braid") return least * BRAID.loose;
  return block.entry === "curls" ? betweenKnots(least, seconds) : least;
}

/**
 * The gap in the way "curls", at least `least` seconds: at the knot of each curl, the chain flies through itself. With
 * this gap, the members at the end of the curl pass through the knot in the middle between two members at its start.
 * `seconds`: the time of the whole way.
 */
function betweenKnots(least: number, seconds: number): number {
  const { lengths } = SAMPLED.curls;
  const length = pathLength(SAMPLED.curls);
  const { points } = SAMPLED.curls;
  // The knot of the first curl: the first two parts of the path at one point, with the bottom of the curl between them.
  const perStep = (points.length - 1) / (PATH_POINTS.curls.points.length - 1);
  const bottom = Math.round(perStep * (1 + CURLS.steps / 2));
  let out = 1;
  while (
    out < bottom - 1 &&
    (points[bottom + out]?.x ?? -Infinity) < (points[bottom - out]?.x ?? Infinity)
  )
    out += 1;
  const around = ((lengths[bottom + out] ?? 0) - (lengths[bottom - out] ?? 0)) / length;
  const time = around * PATH_POINTS.curls.leave * seconds;
  const between = Math.max(Math.floor(time / least - 0.5), 0) + 0.5;
  return Math.max(time / between, least);
}

/** A place in a block, with the start of its way in and its delay. */
export type BlockStart = {
  column: number;
  row: number;
  side: Side;
  /** The start of its way in, out of the field. It waits there. */
  start: Point;
  delayTicks: number;
};

/**
 * The places of a block, with the order of their start.
 * - The block comes in `flights` flights, one after the other. Each flight is some rows of the block, from the top.
 * - "corners": in each flight, row by row, and in each row the outer column first at each corner.
 * - "loop": as "corners": each half of the block from its own corner, and the two loops are mirror pictures.
 * - "snake": each flight comes from one side, in turns from the left and from the right. The members with the
 *   farthest places come first.
 * - "rain": column by column from one side, in turns from the left and from the right.
 * - "swoop", "spiral", "helix", "heart", "eight", "pincer": as "corners": each half of the block on its own path, as
 *   mirror pictures.
 * - "zigzag": as "snake": each flight from one side.
 * - "rise": as "rain", from under the bottom edge; the members of a column come together, one train.
 * - "sides": each half of the block from its own side edge, all rows at the same time, and in each row the inner
 *   member first.
 * - "fountain": each half of each flight on its own line near the middle of the top edge, the farthest place first.
 * - "burst": all members of a flight at the same time, as one ball. "carousel": the same, as one ring.
 * - "cascade", "braid": as "corners", each half on its own path. "curls": as "snake", each flight from one side.
 * - "surface": as a wave from the middle of the block to its edge. "whirlpool": in three arms, the top rows first.
 *   "skipping": some members together as one flat stone, in turns from the left and from the right.
 * - The ways on which the members fly one after the other on one line ("snake", "loop" and the long ways) keep the
 *   room of the kind between two members (`chainGap()`).
 * - A block whose motion brings it into the field (`ownsEntry()`, the flyby and the lanes) has no way in: all members start at once
 *   at their places, out of the field.
 */
export function blockStarts(block: AntGroup, kind: BlockKind): BlockStart[] {
  const flights = clamp(Math.round(block.flights), 1, block.rows);
  const gap = Math.max(block.entryGapSeconds * ENTRY[block.entry].gap, chainGap(block, kind));
  // Each member with its flight, its row in the flight and its place at the start. The side and the order come from
  // the place, not from the column: in a ring, the column says nothing about the place.
  type Member = { column: number; row: number; flight: number; inFlight: number; place: Point };
  const members: Member[] = [];
  for (let row = 0; row < block.rows; row++) {
    // The rows of the block split into `flights` groups, from the top.
    const flight = Math.floor((row * flights) / block.rows);
    const inFlight = row - Math.ceil((flight * block.rows) / flights);
    for (let column = 0; column < block.columns; column++) {
      const place = placeOf(block, { kind, column, row, side: -1, stateTicks: 0 }, 0);
      members.push({ column, row, flight, inFlight, place });
    }
  }
  const flightSide = (member: Member): Side => (member.flight % 2 === 0 ? -1 : 1);
  // A ring or an hourglass in the motion "swap", and each block in the motion "tide", starts at the left side of the
  // field: its halves are beside its own middle.
  const xs = members.map((member) => member.place.x);
  const ys = members.map((member) => member.place.y);
  const atSide = block.motion === "swap" || block.motion === "tide";
  const ownMiddle = {
    x: (Math.min(...xs) + Math.max(...xs)) / 2,
    y: (Math.min(...ys) + Math.max(...ys)) / 2,
  };
  const middle = atSide ? ownMiddle.x : 0;
  const cornerSide = (member: Member): Side => (member.place.x <= middle ? -1 : 1);
  const sideOf = (member: Member): Side => {
    switch (block.entry) {
      case "corners":
      case "loop":
      case "swoop":
      case "spiral":
      case "helix":
      case "heart":
      case "eight":
      case "pincer":
      case "sides":
      case "fountain":
      case "burst":
      case "cascade":
      case "carousel":
      case "braid":
      case "surface":
      case "whirlpool":
        return cornerSide(member);
      case "skipping":
        return stoneSide(slotOf(block, member));
      case "snake":
      case "rain":
      case "zigzag":
      case "curls":
      case "rise":
        return flightSide(member);
    }
  };
  /** The rank of a member among the members that `same` gives, in the order of `before`. */
  const rankOf = (
    member: Member,
    same: (other: Member) => boolean,
    before: (a: Member, b: Member) => number,
  ): number => members.filter(same).sort(before).indexOf(member);
  const farOf = ({ place }: Member) => Math.hypot(place.x - ownMiddle.x, place.y - ownMiddle.y);
  const nearest = Math.min(...members.map(farOf));
  const orderOf = (member: Member): number => {
    const side = sideOf(member);
    switch (block.entry) {
      case "corners":
      case "loop":
      case "swoop":
      case "spiral":
      case "helix":
      case "heart":
      case "eight":
      case "pincer":
      case "cascade":
      case "braid":
        // Row by row, and in each row the outer member first at each corner. Where the two sides cross, the right one
        // comes half a step later: it flies through the gaps of the left one.
        return (
          rankOf(
            member,
            (other) => other.flight === member.flight && sideOf(other) === side,
            (a, b) => a.inFlight - b.inFlight || Math.abs(b.place.x) - Math.abs(a.place.x),
          ) + (side === 1 && isOneOf(CROSSING_WAYS, block.entry) ? 0.5 : 0)
        );
      case "burst":
      case "carousel":
        // The whole ball (or ring) comes at once.
        return 0;
      case "surface":
        return ((farOf(member) - nearest) / roomOf(kind)) * SURFACE.perRoom;
      case "whirlpool":
        return inWhirlpool(block, member).order;
      case "skipping":
        return Math.floor(slotOf(block, member) / SKIPPING.packet);
      case "snake":
      case "zigzag":
      case "curls":
        // The farthest place first.
        return rankOf(
          member,
          (other) => other.flight === member.flight,
          (a, b) => side * (a.place.x - b.place.x) || a.inFlight - b.inFlight,
        );
      case "rain":
      case "rise": {
        // Column by column from the side of its flight. The members of a column rise together as one train.
        const xs = members
          .filter((other) => other.flight === member.flight)
          .map((other) => other.place.x);
        const near = side < 0 ? Math.min(...xs) : Math.max(...xs);
        const rows = block.entry === "rain" ? member.inFlight * 0.6 : 0;
        return (2 * Math.abs(member.place.x - near)) / block.spacingX + rows;
      }
      case "fountain":
        // The members of a half on one line from the top: the farthest place first, thus a member does not fly
        // through the members that are at their places already.
        return rankOf(
          member,
          (other) => other.flight === member.flight && sideOf(other) === side,
          (a, b) =>
            Math.hypot(b.place.x - side * FOUNTAIN.apart, b.place.y - FOUNTAIN.split) -
            Math.hypot(a.place.x - side * FOUNTAIN.apart, a.place.y - FOUNTAIN.split),
        );
      case "sides":
        // Each row at its own height, the inner member first.
        return (
          rankOf(
            member,
            (other) =>
              other.flight === member.flight &&
              other.inFlight === member.inFlight &&
              sideOf(other) === side,
            (a, b) => Math.abs(a.place.x) - Math.abs(b.place.x),
          ) +
          member.inFlight * 0.5
        );
    }
  };
  if (ownsEntry(block.motion)) {
    return members.map((member) => ({
      column: member.column,
      row: member.row,
      side: cornerSide(member),
      start: member.place,
      delayTicks: 0,
    }));
  }
  const drafts = members.map((member) => {
    const side = sideOf(member);
    const start = entryStart(block, { ...member, kind, side, stateTicks: 0 }, member.place);
    return {
      column: member.column,
      row: member.row,
      side,
      start,
      flight: member.flight,
      order: orderOf(member),
    };
  });
  // A flight starts when the last member of the flight before it has done 70 % of its way in.
  const starts: number[] = [];
  let start = 0;
  for (let flight = 0; flight < flights; flight++) {
    starts.push(start);
    const last = Math.max(
      ...drafts.filter((draft) => draft.flight === flight).map((draft) => draft.order),
    );
    start += last * gap + block.entrySeconds * ENTRY[block.entry].time * 0.7;
  }
  return drafts.map(({ flight, order, ...rest }) => ({
    ...rest,
    delayTicks: ticksOf((starts[flight] ?? 0) + order * gap),
  }));
}
