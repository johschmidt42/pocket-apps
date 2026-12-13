import { CENTIPEDE as BOSS } from "../content/centipede.ts";
import { clamp } from "./curves.ts";
import type { Heading, Point } from "./enemy-helpers.ts";
import { FIELD } from "./field.ts";
import type { Track, WayPoint } from "./state.ts";

/**
 * The ways of the giant centipede (`centipede.ts`): smooth curves that its head follows, and the track that keeps them.
 * The track is the past and the future of its way: its head is at `crawled` on it, its segments are behind it on the same
 * line, and the part in front of it is the way that the mark on the floor shows. Pure functions, no chance.
 */

/** A point of the track in each this many units. */
const STEP = 9;

/** The farthest place to the side at which its ways run up, and the height at which they turn down to its place. */
const SIDE = FIELD.width / 2 - 80;
const OVER_PLACE = 165;

const onFloor = ({ x, y }: Point): WayPoint => ({ x, y, up: 1 });

/** A vector with the length 1. */
function unit(x: number, y: number): Point {
  const length = Math.hypot(x, y);
  return length < 1e-6 ? { x: 0, y: -1 } : { x: x / length, y: y / length };
}

/**
 * A smooth curve through the points (a Hermite curve). It leaves the first point in the direction `start` and comes to
 * the last one in the direction `end`. The first point is not in the result: the track has it already.
 */
export function curveThrough(points: readonly Point[], start: Point, end?: Point): Point[] {
  const last = points.length - 1;
  const tangent = (index: number): Point => {
    const before = points[index - 1];
    const here = points[index];
    const next = points[index + 1];
    if (before === undefined) return unit(start.x, start.y);
    if (here === undefined) return { x: 0, y: -1 };
    if (next === undefined)
      return end === undefined ? unit(here.x - before.x, here.y - before.y) : unit(end.x, end.y);
    return unit(next.x - before.x, next.y - before.y);
  };
  const curve: Point[] = [];
  for (let index = 0; index < last; index++) {
    const from = points[index];
    const to = points[index + 1];
    if (from === undefined || to === undefined) continue;
    const length = Math.hypot(to.x - from.x, to.y - from.y);
    const out = tangent(index);
    const into = tangent(index + 1);
    const steps = Math.max(Math.ceil(length / STEP), 1);
    for (let count = 1; count <= steps; count++) {
      const t = count / steps;
      const t2 = t * t;
      const t3 = t2 * t;
      const [a, b, c, d] = [2 * t3 - 3 * t2 + 1, t3 - 2 * t2 + t, 3 * t2 - 2 * t3, t3 - t2];
      curve.push({
        x: a * from.x + b * length * out.x + c * to.x + d * length * into.x,
        y: a * from.y + b * length * out.y + c * to.y + d * length * into.y,
      });
    }
  }
  return curve;
}

/** A track from its points: the first one is at 0. */
export function trackOf(points: readonly WayPoint[]): Track {
  const track: Track = [];
  let at = 0;
  let last: WayPoint | undefined;
  for (const point of points) {
    if (last !== undefined) at += Math.hypot(point.x - last.x, point.y - last.y);
    track.push({ ...point, at });
    last = point;
  }
  return track;
}

/** The way at the end of a track. */
export function endOf(track: Track): number {
  return track.at(-1)?.at ?? 0;
}

/** A new way in front of the head: the old future of the track goes, the new points come. Changes the track. */
export function setWay(track: Track, crawled: number, points: readonly WayPoint[]): void {
  const here = placeOn(track, crawled);
  while ((track.at(-1)?.at ?? -1) >= crawled) track.pop();
  let last = { x: here.x, y: here.y };
  let at = crawled;
  track.push({ ...last, up: here.up, at });
  for (const point of points) {
    at += Math.hypot(point.x - last.x, point.y - last.y);
    track.push({ ...point, at });
    last = point;
  }
}

/** The old points of a track that nothing needs go: all before `least`, but one. Changes the track. */
export function trimTrack(track: Track, least: number): void {
  const first = track.findIndex((point) => point.at >= least);
  if (first > 64) track.splice(0, first - 1);
}

/** A place on a track: the point, its direction there, and its height (1 on the floor, 0 under the leaves). */
export function placeOn(track: Track, at: number): Heading & { up: number } {
  let low = 0;
  let high = track.length - 1;
  // The first point at or behind `at`.
  while (low < high) {
    const middle = (low + high) >> 1;
    if ((track[middle]?.at ?? 0) < at) low = middle + 1;
    else high = middle;
  }
  const after = track[Math.max(low, 1)] ?? track[0];
  const before = track[Math.max(low, 1) - 1] ?? after;
  if (after === undefined || before === undefined) return { x: 0, y: 0, aimX: 0, aimY: -1, up: 1 };
  const span = after.at - before.at;
  const part = span <= 0 ? 0 : clamp((at - before.at) / span, 0, 1);
  const aim = unit(after.x - before.x, after.y - before.y);
  return {
    x: before.x + (after.x - before.x) * part,
    y: before.y + (after.y - before.y) * part,
    aimX: aim.x,
    aimY: aim.y,
    up: before.up + (after.up - before.up) * part,
  };
}

/** The distance between two windings of a spiral of its body: its width with a part of its legs. */
const WINDING = 64;

/**
 * Its body on a ring around `middle`, from the tail to the head. The head is at `angle`, `radius` from the middle, and
 * `turn` (1 or -1) is the side to which it crawls around it. `wind` (0 to 1): behind the first winding, the ring gets
 * wider as a spiral, so that a long body lies beside itself.
 */
export function spiral(
  middle: Point,
  ring: { radius: number; angle: number; turn: number; wind: number },
  length: number,
): WayPoint[] {
  const points: WayPoint[] = [];
  let around = 0;
  for (let way = 0; way <= length; way += STEP) {
    const radius = ring.radius + (WINDING / (2 * Math.PI)) * around * ring.wind;
    const angle = ring.angle - ring.turn * around;
    points.push(
      onFloor({
        x: middle.x + Math.cos(angle) * radius,
        y: middle.y + Math.sin(angle) * radius,
      }),
    );
    around += STEP / radius;
  }
  return points.reverse();
}

/** Its place in the heap of leaves in its entrance: curled up, its head at the left side, down to Seven. */
export function curledUp(length: number): WayPoint[] {
  const middle = { x: 0, y: BOSS.entrance.heapY };
  const radius = 112;
  // From its head inwards: a spiral that gets smaller. It is the spiral of a tight ring, seen from its tail.
  const points: WayPoint[] = [];
  let angle = Math.PI;
  for (let way = 0; way <= length; way += STEP) {
    const now = Math.max(radius - (WINDING / (2 * Math.PI)) * (Math.PI - angle), 26);
    points.push(
      onFloor({ x: middle.x + Math.cos(angle) * now, y: middle.y + Math.sin(angle) * now }),
    );
    angle -= STEP / now;
  }
  return points.reverse();
}

/** Its way out of the heap of leaves to its place in the middle: a bow through the field, then over the top. */
export function wayOutOfHeap(from: Heading, top: number): WayPoint[] {
  const points = [
    from,
    { x: -40, y: 30 },
    { x: 190, y: 40 },
    { x: 330, y: 190 },
    { x: 210, y: 335 },
    { x: 40, y: top + OVER_PLACE },
    { x: 0, y: top },
  ];
  return curveThrough(points, { x: from.aimX, y: from.aimY }, { x: 0, y: -1 }).map(onFloor);
}

/** The side of a point: 1 at the right, -1 at the left of `middle`. */
export function sideOf(x: number, middle = 0): number {
  return x >= middle ? 1 : -1;
}

/**
 * Its way to its place over Seven at (`x`, `top`), where its head points down and its body lies behind it. From a low
 * place, it goes up beside Seven, at least `CLEAR` away from him.
 */
const CLEAR = 290;
export function wayToPlace(from: Heading, seven: Point, x: number, top: number): WayPoint[] {
  const points: Point[] = [from];
  let near: Point = from;
  if (from.y < top - 60) {
    const beside = sideOf(from.x, seven.x);
    // Near an edge of the field, there is only room at the other side of Seven.
    const wanted = seven.x + beside * Math.max(Math.abs(from.x - seven.x), CLEAR);
    const up = Math.abs(wanted) > SIDE ? clamp(from.x, -SIDE, SIDE) : wanted;
    near = { x: up, y: (from.y + top) / 2 + 40 };
    points.push(near);
  }
  const side = sideOf(near.x, x);
  points.push(
    { x: x + side * 250, y: top + 105 },
    { x: x + side * 120, y: top + OVER_PLACE + 12 },
    { x: x + side * 22, y: top + 110 },
    { x, y: top },
  );
  return curveThrough(points, { x: from.aimX, y: from.aimY }, { x: 0, y: -1 }).map(onFloor);
}

/**
 * Its run: out over the near edge, then in waves across the field around the height `y`. With two sweeps it comes back
 * in the opposite waves: there is a free place between two crossings.
 */
export function wayOfRun(from: Heading, y: number, sweeps: number): WayPoint[] {
  const { high, waves, out } = BOSS.run;
  const edge = FIELD.width / 2 + out;
  const start = sideOf(from.x);
  const points: Point[] = [from, { x: start * (edge - 130), y: (from.y + y) / 2 + 60 }];
  const count = 16;
  for (let sweep = 0; sweep < sweeps; sweep++) {
    const side = sweep % 2 === 0 ? start : -start;
    for (let index = 0; index <= count; index++) {
      const x = side * (edge - (2 * edge * index) / count);
      // Both sweeps have the same nodes: the second one is the mirror picture of the first.
      const phase = (start * x) / edge;
      const wave = Math.sin(Math.PI * waves * phase) * (sweep % 2 === 0 ? 1 : -1);
      points.push({ x, y: y + wave * high });
    }
    // Out of the field, it turns round in a bow.
    if (sweep + 1 < sweeps) points.push({ x: -side * (edge + 90), y });
  }
  return curveThrough(points, { x: from.aimX, y: from.aimY }).map(onFloor);
}

/** The ring of its coil around Seven. */
export type Ring = Point & {
  radius: number;
  /** The side to which it runs around: 1 is against the clock. */
  turn: number;
  /** The angle at which its head stops, and the angle of the middle of the gap. */
  angle: number;
  gap: number;
};

/**
 * The gap of its ring does not point up, if possible: its highest direction, as a sine. Seven then leaves the ring at
 * its side or under it, and he can shoot at its head when it crawls up, dizzy.
 */
const GAP_HIGHEST = 0.35;

/** A place is free for Seven if it is this far in the field. */
const GAP_EDGE = 55;

/** The radius of its ring for a body of this length. */
export function ringRadius(length: number): number {
  const { cover, least, most } = BOSS.coil;
  return clamp(length / cover, least, most);
}

/**
 * Its ring around `middle`: it comes to the ring along a tangent, runs around it, and stops when its whole body is on it
 * and the gap is at a side with room in the field, not at the top. It takes the shortest of these ways. (There is always
 * one: in a corner, it is the side to the middle of the field.)
 */
export function ringAround(from: Point, middle: Point, length: number): Ring {
  const radius = ringRadius(length);
  const away = Math.atan2(from.y - middle.y, from.x - middle.x);
  const far = Math.hypot(from.x - middle.x, from.y - middle.y);
  const tangent = Math.acos(Math.min(radius / Math.max(far, 1), 1));
  const covered = length / radius + 0.12;
  const halfGap = Math.max(2 * Math.PI - covered, 0.6) / 2;
  for (const highest of [GAP_HIGHEST, 1]) {
    for (let more = 0; more < 2 * Math.PI; more += 0.15) {
      for (const turn of [1, -1]) {
        const angle = away + turn * (tangent + covered + more);
        const gap = angle + turn * halfGap;
        const reach = radius + 130;
        const way = { x: middle.x + Math.cos(gap) * reach, y: middle.y + Math.sin(gap) * reach };
        const free =
          Math.abs(way.x) < FIELD.width / 2 - GAP_EDGE &&
          Math.abs(way.y) < FIELD.height / 2 - GAP_EDGE;
        if (free && Math.sin(gap) <= highest) return { ...middle, radius, turn, angle, gap };
      }
    }
  }
  return { ...middle, radius, turn: 1, angle: away + tangent + covered, gap: Math.PI / 2 };
}

/** Its way to its ring and around it to the place where its head stops. */
export function wayAroundRing(from: Heading, ring: Ring, length: number): WayPoint[] {
  const away = Math.atan2(from.y - ring.y, from.x - ring.x);
  const far = Math.hypot(from.x - ring.x, from.y - ring.y);
  const tangent = Math.acos(Math.min(ring.radius / Math.max(far, 1), 1));
  const start = away + ring.turn * tangent;
  let around = (ring.angle - start) * ring.turn;
  while (around < length / ring.radius) around += 2 * Math.PI;
  while (around > length / ring.radius + 2 * Math.PI) around -= 2 * Math.PI;
  const on = (angle: number): Point => ({
    x: ring.x + Math.cos(angle) * ring.radius,
    y: ring.y + Math.sin(angle) * ring.radius,
  });
  const entry = on(start);
  const heading = { x: -Math.sin(start) * ring.turn, y: Math.cos(start) * ring.turn };
  const points = curveThrough([from, entry], { x: from.aimX, y: from.aimY }, heading);
  const steps = Math.ceil((around * ring.radius) / STEP);
  for (let step = 1; step <= steps; step++)
    points.push(on(start + (ring.turn * around * step) / steps));
  return points.map(onFloor);
}

/** The height of its body along a way of this length: it goes down at its start (`down`) or comes up there. */
function slope(points: readonly Point[], length: number, down: boolean): WayPoint[] {
  const first = points[0];
  if (first === undefined) return [];
  let way = 0;
  let last = first;
  return points.map((point) => {
    way += Math.hypot(point.x - last.x, point.y - last.y);
    last = point;
    const part = clamp(way / length, 0, 1);
    return { ...point, up: down ? 1 - part : part };
  });
}

/** It digs in: it turns down to the floor in front of it, and its body goes under the leaves. */
export function wayDown(from: Heading): WayPoint[] {
  const { digLength } = BOSS.dive;
  const ahead = (way: number): Point => ({
    x: from.x + from.aimX * way,
    y: from.y + from.aimY * way,
  });
  const points = curveThrough([from, ahead(60), ahead(60 + digLength)], {
    x: from.aimX,
    y: from.aimY,
  });
  const run = points.filter((_, index) => index < points.length * 0.4).map(onFloor);
  return [...run, ...slope(points.slice(run.length), digLength * 0.8, true)];
}

/** It comes up out of the leaves in this many units. */
const RISE_LENGTH = 46;

/**
 * The side to which it runs after a burst: away from Seven, so that its long body does not run over him. Also near an
 * edge of the field: there its way is only steeper.
 */
function sideOfBurst(mark: Point, seven: Point): number {
  return -sideOf(seven.x, mark.x);
}

/** A bow is this wide, and near an edge of the field at least this wide: a part of it is out of the field then. */
const BOW = { most: 440, least: 150 };

/** It bursts out at the place of Seven and runs up to its place over him. */
export function wayOutToPlace(mark: Point, seven: Point, x: number, top: number): WayPoint[] {
  const side = sideOfBurst(mark, seven);
  const from: Heading = { ...mark, aimX: side * 0.6, aimY: 0.8 };
  const up = { x: clamp(mark.x + side * 270, -SIDE, SIDE), y: Math.max(mark.y + 190, 20) };
  const turn = sideOf(up.x, x);
  const points = [
    mark,
    up,
    { x: x + turn * 250, y: top + 105 },
    { x: x + turn * 120, y: top + OVER_PLACE + 12 },
    { x: x + turn * 22, y: top + 110 },
    { x, y: top },
  ];
  const way = curveThrough(points, { x: from.aimX, y: from.aimY }, { x: 0, y: -1 });
  return slope(way, RISE_LENGTH, false);
}

/** It bursts out at the place of Seven and dives in again in a high bow, as a sea snake. */
export function wayOfBow(mark: Point, seven: Point): WayPoint[] {
  const side = sideOfBurst(mark, seven);
  const high = Math.min(mark.y + 260, 330);
  const wide = clamp(SIDE + 60 - side * mark.x, BOW.least, BOW.most);
  const points = [
    mark,
    { x: mark.x + side * wide * 0.3, y: high },
    { x: mark.x + side * wide * 0.75, y: high - 10 },
    { x: mark.x + side * wide, y: Math.max(high - 190, -330) },
  ];
  const way = curveThrough(points, { x: side * 0.35, y: 0.94 });
  const dig = Math.ceil(BOSS.dive.digLength / STEP);
  const body = way.slice(0, -dig);
  const end = way.slice(-dig);
  return [...slope(body, RISE_LENGTH, false), ...slope(end, BOSS.dive.digLength * 0.8, true)];
}
