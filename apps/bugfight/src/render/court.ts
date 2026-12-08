import { cosmeticRandom } from "./cosmetic-random.ts";
import type { Point } from "./paint-shapes.ts";

/**
 * The court of the queen of the ants (the user's wish, 2026-12-08: her place looks like no other, and something happens
 * in it, as the storm in the fight with the big caterpillar). Small workers walk in on the floor of her hall at her
 * entrance and stand in a half circle (left, top, right) around the fight. They are far below Seven: small and under
 * the haze, as the workers on the trails. They are scenery: the sim does not know them, they cannot be hit and they do
 * not attack. In phase 1 they watch calmly. From phase 2 on, they drum to her with their heads in the beat of the alarm
 * of the nest. In phase 3 they are frantic. When she dies, they run away fast, each to its own side. This file has the
 * math and no three.js calls: `court-view.ts` draws them.
 */

/**
 * One worker of the court: its place in the half circle, the direction out of the half circle (`out`, length 1), its
 * own number from 0 to 1, and its own panic after her death: the turn of its way from `out` (radians), its speed and
 * its moment of shock before it runs.
 */
export type Courtier = {
  x: number;
  y: number;
  out: Point;
  seed: number;
  panic: { turn: number; speed: number; delay: number };
};

/** The middle of the half circle: low in the field, so that its ends reach down the sides. */
const MIDDLE = { x: 0, y: -330 };

/** The two rows of the half circle: the widths and the heights of their ellipses, in field units. */
const ROWS = [
  { wide: 640, high: 680 },
  { wide: 688, high: 728 },
];

/** The distance of two workers in a row. */
const SPACING = 34;

/** The places of the workers of the court. The same each time: they belong to the hall. */
export function courtiers(): Courtier[] {
  const random = cosmeticRandom(9137);
  const court: Courtier[] = [];
  ROWS.forEach((row, index) => {
    // The second row stands in the gaps of the first one.
    let walked = index === 0 ? 0 : SPACING / 2;
    let last = { x: row.wide, y: MIDDLE.y };
    for (let angle = 0; angle <= Math.PI; angle += 0.002) {
      const at = {
        x: MIDDLE.x + Math.cos(angle) * row.wide,
        y: MIDDLE.y + Math.sin(angle) * row.high,
      };
      walked -= Math.hypot(at.x - last.x, at.y - last.y);
      last = at;
      if (walked > 0) continue;
      walked += SPACING;
      const x = at.x + (random() - 0.5) * 10;
      const y = at.y + (random() - 0.5) * 10;
      const length = Math.hypot(x - MIDDLE.x, y - MIDDLE.y);
      court.push({
        x,
        y,
        out: { x: (x - MIDDLE.x) / length, y: (y - MIDDLE.y) / length },
        seed: random(),
        panic: {
          turn: (random() - 0.5) * 2.2,
          speed: 380 + random() * 260,
          delay: random() * 0.3,
        },
      });
    }
  });
  return court;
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
 * A worker at a moment: its place, its turn (radians; at 0 its head points up), the step of its legs, and its size
 * (1, more when it rears up in a drum).
 */
export type CourtierPose = { x: number; y: number; turn: number; step: 0 | 1; size: number };

/** The workers start this far out of their places, out of the picture, and walk in at this speed. */
const WALK_IN = 460;
const WALK_SPEED = 190;
/** The last worker starts this late: they do not come as one block. */
const LATEST_START = 1.8;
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
  const inward = Math.atan2(-courtier.out.y, -courtier.out.x);
  const start = courtier.seed * LATEST_START;
  const left = Math.max(WALK_IN - Math.max(time - start, 0) * WALK_SPEED, 0);
  if (left > 0) {
    return {
      x: courtier.x + courtier.out.x * left,
      y: courtier.y + courtier.out.y * left,
      turn: inward - Math.PI / 2,
      step: stepAt(time * 12 + own),
      size: 1,
    };
  }
  const target = moment.queen ?? { x: 0, y: 0 };
  const toQueen = Math.atan2(target.y - courtier.y, target.x - courtier.x);
  const arrived = time - start - WALK_IN / WALK_SPEED;
  const facing = turnToward(inward, toQueen, Math.min(arrived / TURN_SECONDS, 1));
  // The drum in the beat of the alarm, to the queen; a shake when frantic.
  const drum = moment.drum * DRUM;
  const shake = frenzy * SHAKE;
  return {
    x: courtier.x + Math.cos(facing) * drum + Math.sin(time * 23 + own) * shake,
    y: courtier.y + Math.sin(facing) * drum + Math.cos(time * 19 + own) * shake,
    turn: facing - Math.PI / 2,
    step: stepAt(time * (0.7 + 9 * frenzy) + own),
    size: 1 + REAR * moment.drum,
  };
}

/** A worker that runs away after her death: in a shock for a moment, then fast and in a zigzag to its own side. */
function fleeing(courtier: Courtier, fled: number, beat: number): CourtierPose {
  const { turn, speed, delay } = courtier.panic;
  const way = Math.atan2(courtier.out.y, courtier.out.x) + turn;
  const run = Math.max(fled - delay, 0);
  const wiggle = Math.sin(run * (8 + courtier.seed * 6) + beat) * 14 * Math.min(run * 4, 1);
  const along = run * speed;
  return {
    x: courtier.x + Math.cos(way) * along - Math.sin(way) * wiggle,
    y: courtier.y + Math.sin(way) * along + Math.cos(way) * wiggle,
    turn: way - Math.PI / 2,
    step: stepAt(beat * 16),
    size: 1,
  };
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
