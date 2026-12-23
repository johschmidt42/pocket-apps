import { LOCUST } from "../content/hoppers.ts";
import { clamp, smooth } from "./curves.ts";
import { ticksOf, type Heading, type Point } from "./enemy-helpers.ts";
import type { Field } from "./field.ts";
import type { Side } from "./state-enemy-base.ts";
import type { RiverStone } from "./state-hoppers.ts";

// The river of the locusts (chapter 7), only its geometry: the courses over the field, the place of a locust in the river, and
// the way of the river around a stone. `locusts.ts` lets the flocks flow along it. See `LOCUST` in `content/hoppers.ts`.

const { river, flock: FLOCK, stone: STONE } = LOCUST;

/** The points of a course are this far apart. */
export const COURSE_STEP = 20;
/** The courses start and end this far out of the field, in parts of half its size. */
const OUT = 1.14;
/** The lowest and the highest place of a course, in parts of half the height of the field. */
const LOWEST = -0.8;
const HIGHEST = 0.8;

/** The two arms of a plunge are this far to the sides of Seven, in field units: the river does not touch him there. */
const ARM = 216;

/** The courses of a flock. */
export const LOCUST_COURSES = ["valley", "serpent", "plunge", "loop"] as const;
export type LocustCourse = (typeof LOCUST_COURSES)[number];

/**
 * The points where a course bends, in parts of half the size of the field: (-1, 0) is the middle of the left edge. The course
 * comes in at the side -1; `target` is the place of Seven: each course passes it.
 * - "valley": from the top of one side down to Seven and up to the other side.
 * - "serpent": across the top, back through the middle, and across again at the height of Seven.
 * - "plunge": down at one side of Seven, around under him and up at his other side: he is safe between the two arms.
 * - "loop": to the middle, once around in a wide circle that touches Seven, and out at the other side.
 */
function bendsOf(course: LocustCourse, target: Point, field: Field): Point[] {
  const x = clamp(target.x, -0.78, 0.78);
  const y = clamp(target.y, LOWEST, 0.1);
  switch (course) {
    case "valley":
      return [
        { x: -OUT, y: 0.58 },
        { x: Math.min((x - 1) / 2, x - 0.34), y: 0.42 },
        { x, y },
        { x: Math.max((x + 1) / 2, x + 0.34), y: 0.34 },
        { x: OUT, y: 0.66 },
      ];
    case "serpent":
      return [
        { x: -OUT, y: 0.62 },
        { x: -0.35, y: 0.78 },
        { x: 0.3, y: 0.6 },
        { x: 0.8, y: 0.42 },
        { x: 0.52, y: 0.06 },
        { x: 0, y: 0.2 },
        { x: -0.52, y: 0.12 },
        { x: -0.8, y: (y - 0.05) / 2 },
        { x: -0.45, y: y + 0.02 },
        { x: clamp(x, -0.1, 0.5), y },
        { x: OUT, y: y + 0.24 },
      ];
    case "plunge": {
      // The bend is under Seven if there is room.
      const arm = ARM / (field.width / 2);
      const middle = clamp(x, -0.6, 0.6);
      return [
        { x: middle - arm - 0.3, y: OUT + 0.08 },
        { x: middle - arm - 0.06, y: 0.45 },
        { x: middle - arm, y: y + 0.12 },
        { x: middle, y: Math.max(y - 0.34, LOWEST - 0.08) },
        { x: middle + arm, y: y + 0.12 },
        { x: middle + arm + 0.06, y: 0.45 },
        { x: middle + arm + 0.3, y: OUT + 0.08 },
      ];
    }
    case "loop": {
      // About as wide as high, on each field.
      const middle = clamp(x, -0.42, 0.42);
      const low = clamp(y, LOWEST, -0.2);
      const high = Math.min(low + 1.2, HIGHEST);
      const half = (high - low) / 2;
      const wide = Math.min((half * field.height * 0.9) / field.width, 0.6);
      return [
        { x: -OUT, y: low + 0.34 },
        { x: (middle - 1) / 2, y: low + 0.16 },
        { x: middle, y: low },
        { x: middle + wide, y: low + half },
        { x: middle, y: high },
        { x: middle - wide, y: low + half },
        { x: middle + 0.04, y: low + 0.12 },
        { x: (middle + 1) / 2, y: low + 0.3 },
        { x: OUT, y: low + 0.5 },
      ];
    }
  }
}

/** A point of a soft curve (Catmull-Rom) between `b` and `c`, at the part `t`. */
function curvePoint(a: Point, b: Point, c: Point, d: Point, t: number): Point {
  const mix = (p: number, q: number, r: number, s: number) =>
    0.5 *
    (2 * q + (r - p) * t + (2 * p - 5 * q + 4 * r - s) * t * t + (3 * q - p - 3 * r + s) * t ** 3);
  return { x: mix(a.x, b.x, c.x, d.x), y: mix(a.y, b.y, c.y, d.y) };
}

/** The small steps of a bend: from them, `courseOf()` takes points that are `COURSE_STEP` apart. */
const FINE = 120;

/**
 * The points of a course in field units, each one `COURSE_STEP` farther. `side`: the side from which it comes in. `target` is
 * the place of Seven, in field units.
 */
export function courseOf(course: LocustCourse, side: Side, target: Point, field: Field): Point[] {
  const halfWidth = field.width / 2;
  const halfHeight = field.height / 2;
  const middle = (field.top + field.bottom) / 2;
  // Each course is written for a flock from the left. From the right, it is a mirror picture.
  const mirror = side === -1 ? 1 : -1;
  const seven = { x: (target.x * mirror) / halfWidth, y: (target.y - middle) / halfHeight };
  const bends = bendsOf(course, seven, field).map(({ x, y }) => ({
    x: x * mirror * halfWidth,
    y: y * halfHeight + middle,
  }));
  const points: Point[] = [];
  let last: Point | null = null;
  let way = 0;
  bends.slice(1).forEach((to, index) => {
    const from = bends[index] ?? to;
    const before = bends[index - 1] ?? from;
    const after = bends[index + 2] ?? to;
    for (let step = 0; step < FINE; step++) {
      const point = curvePoint(before, from, to, after, step / FINE);
      if (last !== null) way += Math.hypot(point.x - last.x, point.y - last.y);
      last = point;
      if (points.length === 0 || way >= points.length * COURSE_STEP) points.push(point);
    }
  });
  return points;
}

/** The length of a course. */
export function courseLength(course: readonly Point[]): number {
  return Math.max(course.length - 1, 0) * COURSE_STEP;
}

/** The place and the direction of a course at the way `way`. Before its start and after its end, the course goes straight on. */
export function onCourse(course: readonly Point[], way: number): Heading {
  const last = course.length - 1;
  const place = way / COURSE_STEP;
  const index = clamp(Math.floor(place), 0, Math.max(last - 1, 0));
  const from = course[index] ?? { x: 0, y: 0 };
  const to = course[index + 1] ?? from;
  const part = place - index;
  const dx = to.x - from.x;
  const dy = to.y - from.y;
  const length = Math.max(Math.hypot(dx, dy), 0.001);
  return { x: from.x + dx * part, y: from.y + dy * part, aimX: dx / length, aimY: dy / length };
}

/** The strands of the river: the places across it, one after the other. Neighbors along the river are far apart across it. */
const STRANDS = [-0.95, 0.35, -0.3, 0.92];

/**
 * The place of the locust with this rank in its flock of `size`: its way behind the head of the flock, and its place across
 * the river. Some scouts fly in front. The others fly in clumps with a gap between them. A small flock has no scouts.
 */
export function placeInRiver(rank: number, size: number): { behind: number; lane: number } {
  const { scouts, scoutGap, lead } = FLOCK;
  const { spacing, clump, gap } = river;
  const first = size > scouts * 3 ? scouts : 0;
  if (rank < first) return { behind: rank * scoutGap, lane: (rank % 2 === 0 ? 1 : -1) * 0.3 };
  const place = rank - first;
  const start = first === 0 ? 0 : (first - 1) * scoutGap + lead;
  return {
    behind: start + place * spacing + Math.floor(place / clump) * gap,
    lane: STRANDS[place % STRANDS.length] ?? 0,
  };
}

/** The length of a flock of `size` locusts, from its head to its last one. */
export function riverLength(size: number): number {
  return placeInRiver(Math.max(size - 1, 0), size).behind;
}

/** How far a stone is open, from 0 to 1. */
export function openingOf(stone: RiverStone): number {
  const open = ticksOf(STONE.openSeconds);
  const close = open + ticksOf(STONE.holdSeconds);
  return (
    smooth(stone.ticks / open) * (1 - smooth((stone.ticks - close) / ticksOf(STONE.closeSeconds)))
  );
}

/** A stone pushes the river aside up to this part of its radius. */
const REACH = 1.7;

/** The place of a locust at `place`, moved out of the stones in the river. `lane`: its side of the river. */
export function aroundStones(place: Heading, lane: number, stones: readonly RiverStone[]): Point {
  let { x, y } = place;
  // In the middle of a stone, a locust goes to its own side of the river.
  const side = lane < 0 ? -1 : 1;
  for (const stone of stones) {
    const radius = stone.radius * openingOf(stone);
    if (radius < 1) continue;
    const dx = x - stone.x - place.aimY * side * 18;
    const dy = y - stone.y + place.aimX * side * 18;
    const far = Math.max(Math.hypot(dx, dy), 0.001);
    const reach = radius * REACH;
    if (far >= reach) continue;
    const wanted = radius + (far / reach) * (reach - radius);
    x = stone.x + (dx / far) * wanted;
    y = stone.y + (dy / far) * wanted;
  }
  return { x, y };
}

/** The river gets this much wider and narrower along its course, and the sway of each locust in it. */
const BREATH = 0.22;
const SWAY = 9;

/** The place in the river for a locust: `way` along the course, `lane` across it, at this time. */
export function pointInRiver(
  course: readonly Point[],
  way: number,
  lane: number,
  phase: number,
  seconds: number,
): Heading {
  const middle = onCourse(course, way);
  const wide = river.width * (1 + BREATH * Math.sin(way * 0.009 - seconds * 0.8));
  const aside = lane * wide + SWAY * Math.sin(seconds * 5.2 + phase * 6.28);
  return { ...middle, x: middle.x - middle.aimY * aside, y: middle.y + middle.aimX * aside };
}
