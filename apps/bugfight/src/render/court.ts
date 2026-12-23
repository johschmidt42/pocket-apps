import { ANT_QUEEN } from "../content/enemies.ts";
import { FIELD } from "../sim/field.ts";
import { clamp, ease } from "../models/pose.ts";
import { cosmeticRandom } from "./cosmetic-random.ts";
import { ENTRANCE_UNITS, ENTRANCE_WAY } from "./hall-painter.ts";
import type { Point } from "./paint-shapes.ts";

/**
 * The court of the queen of the ants (the user's wish, 2026-12-08: her place looks like no other, and something happens
 * in it, as the storm in the fight with the big caterpillar). At the top of her hall stands a hill with the entrance
 * to the nest under the floor, and the cup of an acorn as its top: the painted picture of the user (`hall-painter.ts`).
 * The worn trails of the picture go on over the floor (`nest-anthill-painter.ts`). At her entrance, her workers climb out of the tunnel and walk in from out of the picture. They
 * stand in a loose crowd on the left, at the top and on the right, also in the corners, around the hill. They are on
 * the floor, far below Seven: small and under the haze, as the workers on the trails. They are scenery: the sim does
 * not know them, they cannot be hit and they do not attack. In phase 1 they watch calmly. From phase 2 on, they drum to
 * her with their heads in the beat of the alarm of the nest. In phase 3 they are frantic. When she dies, they run away
 * fast, all in a jumble: out of the picture, or back down into the tunnel. This file has the math and no three.js
 * calls: `court-view.ts` draws them.
 */

/**
 * The hill of her hall, at the top in the middle (behind her, not under Seven): its center and its radius, in field
 * units. Its tunnel faces Seven.
 */
export const HILL = ANT_QUEEN.hall.hill;

/** A point of the picture of the hill (`hall-painter.ts`: its own units, y down) in the field. */
export function onHill(point: Point): Point {
  const scale = HILL.radius / ENTRANCE_UNITS;
  return { x: HILL.x + point.x * scale, y: HILL.y - point.y * scale };
}

/**
 * One worker of the court: its place, its own way to it (the first point is its start: out of the picture, or deep in
 * the tunnel: `fromHill`), the turn of its head from the way to the queen (radians: they are not all in line), its own number from 0
 * to 1, and its own panic after her death: back into the hill or away, the turn of its way (radians), its speed and
 * its moment of shock before it runs.
 */
export type Courtier = {
  x: number;
  y: number;
  way: Point[];
  fromHill: boolean;
  tilt: number;
  seed: number;
  panic: { home: boolean; turn: number; speed: number; delay: number };
};

/**
 * The court stands out of an ellipse around the fight, with this middle and these half axes: the bottom of the field,
 * where Seven flies, stays open. Its inner edge is not even.
 */
const OPEN = { x: 0, y: -330, wide: 600, high: 640 };

/** The court stands this far from the edges of the field, and its workers keep this distance at least. */
const EDGE = 26;
const SPACING = 30;
/** The court stops at this height at the sides. */
const LOWEST = -260;
/** The number of tries for a place of a worker. */
const TRIES = 2600;
/** The part of the workers near the tunnel that come out of it, and that run back into it after her death. */
const FROM_HILL = 0.6;
/** A worker this near to the foot of the ramp can run home into the tunnel after her death. */
const HOME_REACH = 600;
/** The workers that come from out of the picture start this far out of the field. */
const WALK_OUT = 80;

/** How far out of the open ellipse a place is: 1 on its edge. */
function openness(point: Point): number {
  return Math.hypot((point.x - OPEN.x) / OPEN.wide, (point.y - OPEN.y) / OPEN.high);
}

/** A slow wave over the floor, from 0 to 1: the crowd is dense in some parts and thin in others. */
function crowding(point: Point): number {
  const wave =
    Math.sin(point.x / 97 + 1.3) * Math.sin(point.y / 83 + 0.4) +
    0.6 * Math.sin((point.x + point.y) / 61 + 2.1);
  return Math.min(Math.max(0.5 + 0.4 * wave, 0), 1);
}

/** The places of the workers of the court. The same each time: they belong to the hall. */
export function courtiers(): Courtier[] {
  const random = cosmeticRandom(9137);
  const places: Point[] = [];
  for (let attempt = 0; attempt < TRIES; attempt++) {
    const place = {
      x: (random() - 0.5) * (FIELD.width - 2 * EDGE),
      y: LOWEST + random() * (FIELD.height / 2 - EDGE - LOWEST),
    };
    const angle = Math.atan2(place.y - OPEN.y, place.x - OPEN.x);
    const ragged = 1 + 0.08 * Math.sin(angle * 7 + 1) + 0.05 * Math.sin(angle * 13);
    if (openness(place) < ragged) continue;
    if (random() > 0.25 + 0.75 * crowding(place)) continue;
    if (Math.hypot(place.x - HILL.x, place.y - HILL.y) < HILL.radius * 1.08) continue;
    if (places.some((other) => Math.hypot(other.x - place.x, other.y - place.y) < SPACING)) {
      continue;
    }
    places.push(place);
  }
  return places.map((place) => {
    const seed = random();
    // Only the workers near the tunnel come out of it: the court must stand before the queen comes.
    const fromHill = random() < FROM_HILL && nearHill(place);
    return {
      ...place,
      way: fromHill ? hillWay(place) : [outOf(place), place],
      fromHill,
      tilt: (random() - 0.5) * 0.7,
      seed,
      panic: {
        home: random() < FROM_HILL && nearHill(place),
        turn: (random() - 0.5) * 2.2,
        speed: 480 + random() * 260,
        delay: random() * 0.3,
      },
    };
  });
}

/** True for a place near the tunnel: a worker there can run home in its panic. */
function nearHill(place: Point): boolean {
  const foot = onHill(ENTRANCE_WAY.rampFoot);
  return Math.hypot(place.x - foot.x, place.y - foot.y) < HOME_REACH;
}

/** The direction out of the open ellipse at a place, with length 1. */
function outward(place: Point): Point {
  const x = place.x - OPEN.x;
  const y = place.y - OPEN.y;
  const length = Math.hypot(x, y);
  return { x: x / length, y: y / length };
}

/** The start of a worker that walks in from out of the picture: out of the field on its way out, and a little more. */
function outOf(place: Point): Point {
  const out = outward(place);
  const across = (at: number, way: number, half: number) =>
    way === 0 ? Infinity : (Math.sign(way) * half - at) / way;
  const edge = Math.min(
    across(place.x, out.x, FIELD.width / 2),
    across(place.y, out.y, FIELD.height / 2),
  );
  const way = edge + WALK_OUT;
  return { x: place.x + out.x * way, y: place.y + out.y * way };
}

/**
 * The way of a worker out of the tunnel to its place: from deep in the tunnel up to its mouth, down the ramp, to the
 * side of the trail, then to its place. The workers come in two lanes: the workers of the left side on the left.
 */
function hillWay(place: Point): Point[] {
  const side = place.x < HILL.x ? -1 : 1;
  const lane = (point: Point) => {
    const at = onHill(point);
    return { x: at.x + side * LANE, y: at.y };
  };
  const foot = lane(ENTRANCE_WAY.rampFoot);
  return [
    lane(ENTRANCE_WAY.deep),
    lane(ENTRANCE_WAY.rampTop),
    foot,
    { x: foot.x + side * HILL.radius * 0.4, y: foot.y - 15 },
    place,
  ];
}

/** Each lane of the workers out of the tunnel is this far from the middle of the tunnel. */
const LANE = 18;
/**
 * A worker comes out of the dark of the tunnel on this first part of its way: it gets clear (from nothing) and grows
 * (from half its size: it is far down).
 */
const OUT_OF_DARK = 150;

/** How clear and how big a worker is, this far from the deep end of the tunnel. */
function outOfTunnel(distance: number): { opacity: number; size: number } {
  const part = clamp(distance / OUT_OF_DARK, 0, 1);
  return { opacity: ease(part), size: 0.5 + 0.5 * part };
}

/**
 * The court at a moment:
 * - `time`: the time since the court came, in seconds.
 * - `queen`: the place of the queen, or `null` after her death.
 * - `drum`: how far the workers drum to her now, from 0 to 1 (`antQueenAlarm()`).
 * - `frenzy`: from 0 (they watch calmly) to 1 (they are frantic), from her phase.
 * - `fled`: the time since her death in seconds, or `null` while she lives.
 */
export type CourtMoment = {
  time: number;
  queen: Point | null;
  drum: number;
  frenzy: number;
  fled: number | null;
};

/**
 * A worker at a moment: its place, its turn (radians; at 0 its head points up), the step of its legs, its size (1, more
 * when it rears up in a drum), and how clear it is (0 in the dark of the tunnel, 1).
 */
export type CourtierPose = {
  x: number;
  y: number;
  turn: number;
  step: 0 | 1;
  size: number;
  opacity: number;
};

/** The workers walk in at this speed. */
const WALK_SPEED = 280;
/**
 * The first worker starts after this time (the hill fades in first: a worker under it must not show through), the
 * last one this much later: they do not come as one block.
 */
const FIRST_START = 1.2;
const STARTS = 2.4;
/** After it arrives, a worker turns to the queen in this time. */
const TURN_SECONDS = 0.4;

/** The court runs away in this time after her death. It fades in the last part of it. */
export const FLEE_SECONDS = 2;
const FADE_SECONDS = 0.6;

/** How much of the court shows while it runs away, from 1 to 0. 1 while she lives (`fled` is `null`). */
export function fleeOpacity(fled: number | null): number {
  if (fled === null) return 1;
  return Math.min(Math.max((FLEE_SECONDS - fled) / FADE_SECONDS, 0), 1);
}

/** In a drum, the head goes this far to the queen at most, and the worker rears up by this part of its size. */
const DRUM = 4;
const REAR = 0.18;
/** A frantic worker shakes this far. */
const SHAKE = 2;

/** A worker of the court at a moment. */
export function courtierPose(courtier: Courtier, moment: CourtMoment): CourtierPose {
  const own = courtier.seed * 40;
  if (moment.fled !== null) return fleeing(courtier, moment.fled, moment.time + own);
  const { time, frenzy } = moment;
  const walked = Math.max(time - FIRST_START - courtier.seed * STARTS, 0) * WALK_SPEED;
  const walking = along(courtier.way, walked);
  if (walking.left > 0) {
    return {
      ...walking.at,
      turn: walking.angle - Math.PI / 2,
      step: stepAt(time * 12 + own),
      ...(courtier.fromHill ? outOfTunnel(walked) : { opacity: 1, size: 1 }),
    };
  }
  const target = moment.queen ?? { x: 0, y: 0 };
  const toQueen = Math.atan2(target.y - courtier.y, target.x - courtier.x) + courtier.tilt;
  const arrived = (walked - walking.length) / WALK_SPEED;
  const facing = turnToward(walking.angle, toQueen, Math.min(arrived / TURN_SECONDS, 1));
  // The drum in the beat of the alarm, to the queen; a shake when frantic.
  const drum = moment.drum * DRUM;
  const shake = frenzy * SHAKE;
  return {
    x: courtier.x + Math.cos(facing) * drum + Math.sin(time * 23 + own) * shake,
    y: courtier.y + Math.sin(facing) * drum + Math.cos(time * 19 + own) * shake,
    turn: facing - Math.PI / 2,
    step: stepAt(time * (0.7 + 9 * frenzy) + own),
    size: 1 + REAR * moment.drum,
    opacity: 1,
  };
}

/**
 * A worker that runs away after her death: in a shock for a moment, then fast. It runs back down into the tunnel on
 * the way of the workers out of it (and is gone at its deep end), or in a zigzag to its own side, out of the picture.
 */
function fleeing(courtier: Courtier, fled: number, beat: number): CourtierPose {
  const { home, turn, speed, delay } = courtier.panic;
  const run = Math.max(fled - delay, 0) * speed;
  const step = stepAt(beat * 16);
  if (home) {
    const way = hillWay(courtier).reverse();
    way[0] = courtier;
    const back = along(way, run);
    return { ...back.at, turn: back.angle - Math.PI / 2, step, ...outOfTunnel(back.left) };
  }
  const out = outward(courtier);
  const way = Math.atan2(out.y, out.x) + turn;
  const wiggle = Math.sin(run / 40 + beat) * 14 * Math.min(run / 100, 1);
  return {
    x: courtier.x + Math.cos(way) * run - Math.sin(way) * wiggle,
    y: courtier.y + Math.sin(way) * run + Math.cos(way) * wiggle,
    turn: way - Math.PI / 2,
    step,
    size: 1,
    opacity: 1,
  };
}

/**
 * The point at the distance `distance` along a way: its place, the direction of the way there (radians), the length
 * of the whole way and the part of it that is left. After the end, the place is the end.
 */
function along(
  way: Point[],
  distance: number,
): { at: Point; angle: number; length: number; left: number } {
  let walked = 0;
  let at = way[0] ?? { x: 0, y: 0 };
  let angle = 0;
  let found: Point | null = null;
  for (const next of way.slice(1)) {
    const part = Math.hypot(next.x - at.x, next.y - at.y);
    if (part > 0 && found === null) angle = Math.atan2(next.y - at.y, next.x - at.x);
    if (found === null && walked + part >= distance) {
      const share = part > 0 ? (distance - walked) / part : 1;
      found = { x: at.x + (next.x - at.x) * share, y: at.y + (next.y - at.y) * share };
    }
    walked += part;
    at = next;
  }
  return { at: found ?? at, angle, length: walked, left: Math.max(walked - distance, 0) };
}

/** The angle at the part `part` (0 to 1) of the turn from `from` to `to`, the short way round. */
function turnToward(from: number, to: number, part: number): number {
  const change = Math.atan2(Math.sin(to - from), Math.cos(to - from));
  return from + change * part;
}

/** One of the two steps of the legs: they change at each whole number of `beat`. */
function stepAt(beat: number): 0 | 1 {
  return Math.floor(beat) % 2 === 0 ? 0 : 1;
}
