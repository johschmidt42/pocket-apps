import { FIELD } from "../sim/field.ts";
import { cosmeticRandom } from "./cosmetic-random.ts";
import type { Point } from "./paint-shapes.ts";

/**
 * The court of the queen of the ants (the user's wish, 2026-12-08: her place looks like no other, and something happens
 * in it, as the storm in the fight with the big caterpillar). Two rows of workers stand along each wall of her hall and
 * watch her fight, their heads to her. They are scenery: the sim does not know them, they cannot be hit and they do
 * not attack. In phase 1 they watch calmly. From phase 2 on, they drum with their heads in the beat of the alarm of the
 * nest. In phase 3 they are frantic. When she dies, they flee into the walls. This file has the math and no three.js
 * calls: `court-view.ts` draws them.
 */

/** One worker of the court: its place, its side (-1: the left wall) and its own number from 0 to 1. */
export type Courtier = { x: number; y: number; side: -1 | 1; seed: number };

/**
 * The rows of the court: their distance from the side edge of the field, in field units. The second row stands a
 * little in front of the first one, in its gaps.
 */
const ROWS = [200, 265];

/** The distance of two workers in a row, and the top and the bottom of the rows. */
const SPACING = 74;
const TOP = FIELD.height / 2 - 30;
const BOTTOM = -FIELD.height / 2 + 60;

/** The places of the workers of the court. The same each time: they belong to the hall. */
export function courtiers(): Courtier[] {
  const random = cosmeticRandom(9137);
  const court: Courtier[] = [];
  for (const side of [-1, 1] as const) {
    ROWS.forEach((inset, row) => {
      for (let y = TOP - (row * SPACING) / 2; y > BOTTOM; y -= SPACING) {
        court.push({
          x: side * (FIELD.width / 2 - inset + (random() - 0.5) * 14),
          y: y + (random() - 0.5) * 16,
          side,
          seed: random(),
        });
      }
    });
  }
  return court;
}

/**
 * The court at a moment:
 * - `time`: the time since the start of the court, in seconds.
 * - `queen`: the place of the queen, or `null` after her death.
 * - `alarm`: the red light of the alarm now, from 0 to 1 (`antQueenAlarm()`): the workers drum in its beat.
 * - `frenzy`: from 0 (they watch calmly) to 1 (they are frantic), from her phase.
 * - `fled`: the time since her death in seconds, or `null` while she lives.
 */
export type CourtMoment = {
  time: number;
  queen: Point | null;
  alarm: number;
  frenzy: number;
  fled: number | null;
};

/** A worker at a moment: its place, its turn (radians; at 0 its head points up), and the step of its legs. */
export type CourtierPose = { x: number; y: number; turn: number; step: 0 | 1 };

/** The workers flee at this speed, and are gone after this time. */
const FLEE_SPEED = 330;
export const FLEE_SECONDS = 1.4;

/** How much of the court shows while it flees, from 1 to 0: it fades. 1 while she lives (`fled` is `null`). */
export function fleeOpacity(fled: number | null): number {
  return fled === null ? 1 : Math.max(1 - fled / FLEE_SECONDS, 0);
}

/** In a drum, the head goes this far to the queen at most. */
const DRUM = 7;
/** A frantic worker shakes this far. */
const SHAKE = 3;

/** A worker of the court at a moment. */
export function courtierPose(courtier: Courtier, moment: CourtMoment): CourtierPose {
  const { time, frenzy } = moment;
  const own = courtier.seed * 40;
  if (moment.fled !== null) {
    // It runs into its wall, a little up or down.
    const way = FLEE_SPEED * moment.fled;
    return {
      x: courtier.x + courtier.side * way,
      y: courtier.y + (courtier.seed - 0.5) * way * 0.4,
      turn: courtier.side > 0 ? -Math.PI / 2 : Math.PI / 2,
      step: stepAt(time * 14 + own),
    };
  }
  const target = moment.queen ?? { x: 0, y: 0 };
  const facing = Math.atan2(target.y - courtier.y, target.x - courtier.x);
  // A calm sway; the drum in the beat of the alarm, to the queen; a shake when frantic.
  const drum = moment.alarm * DRUM;
  const sway = Math.sin(time * 1.3 + own) * 1.5;
  const shake = frenzy * SHAKE;
  return {
    x:
      courtier.x +
      Math.cos(facing) * drum -
      Math.sin(facing) * sway +
      Math.sin(time * 23 + own) * shake,
    y:
      courtier.y +
      Math.sin(facing) * drum +
      Math.cos(facing) * sway +
      Math.cos(time * 19 + own) * shake,
    turn: facing - Math.PI / 2,
    step: stepAt(time * (0.7 + 9 * frenzy) + own),
  };
}

/** One of the two steps of the legs: they change at each whole number of `beat`. */
function stepAt(beat: number): 0 | 1 {
  return Math.floor(beat) % 2 === 0 ? 0 : 1;
}
