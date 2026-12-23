import { FIELD } from "../sim/field.ts";
import { between, FULL, type Point } from "./paint-shapes.ts";
import type { Drifters, Fish, Marks } from "./scene-art.ts";
import { wrap } from "./workers.ts";

/**
 * Where the small moving things of the water are at a time (`water-things-view.ts` draws them): the rings of the rain,
 * the bubbles of a swamp, the fish that glide under the surface, and the leaves and sticks that a stream carries along.
 * Pure math. The places are in the field: its middle is (0, 0), y goes up.
 */

/** The things move in a room that is larger than the field by this much at each side: nobody sees them start. */
const MARGIN = 160;
/** The golden ratio spreads the places of one thing from life to life. */
const GOLDEN = 0.618;

const part = (value: number) => value - Math.floor(value);

/** A mark on the water: where it starts, and where in its life it is at the time 0 (0 to 1). */
export type Mark = { x: number; y: number; phase: number; turn: number; size: number };
export type MarkPose = { x: number; y: number; size: number; bright: number };

export function makeMarks(random: () => number, count: number): Mark[] {
  return Array.from({ length: count }, () => ({
    x: random(),
    y: random(),
    phase: random(),
    turn: random() * FULL,
    size: between(random, 0.6, 1),
  }));
}

/**
 * A mark at a time. The ring of a drop of rain grows and fades. A bubble grows slowly, stays a moment and is gone. In
 * each life, it starts at another place. `way`: how far the surface went. The bubbles stay in the outer thirds of the
 * field: in the middle, a bubble would look like the warning of an enemy.
 */
export function markAt(mark: Mark, look: Marks, time: number, way: number): MarkPose {
  const lives = time / (look.seconds * (0.7 + 0.6 * mark.size)) + mark.phase;
  const round = Math.floor(lives);
  const age = lives - round;
  const high = FIELD.height + 2 * 60;
  const across = part(mark.x + round * GOLDEN);
  const x =
    look.kind === "rain"
      ? (across - 0.5) * FIELD.width
      : (across < 0.5 ? across * 0.64 - 0.5 : 0.18 + (across - 0.5) * 0.64) * FIELD.width;
  const y = wrap(part(mark.y + round * GOLDEN * GOLDEN) * high - way, high) - high / 2;
  if (look.kind === "rain") {
    const grown = 1 - (1 - age) ** 2;
    return { x, y, size: look.size * mark.size * (0.2 + 0.8 * grown), bright: (1 - age) ** 1.4 };
  }
  // It swells, and it pops in the last tenth: a little larger and gone.
  const pops = Math.max((age - 0.9) / 0.1, 0);
  return {
    x,
    y,
    size: look.size * mark.size * (Math.min(age * 1.6, 1) ** 0.5 + 0.5 * pops),
    bright: Math.min(age * 5, 1) * (1 - pops),
  };
}

/** One school of fish: its phase, its side and the bow of its way, and the place of each fish in it. */
export type School = {
  phase: number;
  bow: number;
  wave: number;
  fish: { back: number; aside: number; beat: number }[];
};
export type FishPose = { x: number; y: number; angle: number };

export function makeSchools(random: () => number, look: Fish): School[] {
  return Array.from({ length: look.schools }, (_, index) => ({
    phase: (index + random() * 0.6) / look.schools,
    bow: between(random, 90, 210) * (random() < 0.5 ? -1 : 1),
    wave: between(random, 0.7, 1.2),
    fish: Array.from({ length: look.each }, (_, nth) => ({
      back: nth === 0 ? 0 : look.length * between(random, 0.3, 0.6) * nth ** 0.8,
      aside: nth === 0 ? 0 : look.length * between(random, -1.1, 1.1),
      beat: random() * FULL,
    })),
  }));
}

/** The way of a school from out of the field at one side to out of it at the other side, `far` along it. */
function schoolPlace(school: School, look: Fish, round: number, far: number): Point {
  const long = FIELD.width + 2 * look.length + 2 * MARGIN;
  const across = far / long;
  // The next pass goes the other way, at another height and with the other slant.
  const toRight = round % 2 === 0;
  const height = (part(school.phase + round * GOLDEN) - 0.5) * FIELD.height * 0.7;
  const slant = (part(school.phase * 3 + round * 0.37) - 0.5) * 360;
  const x = (across - 0.5) * long;
  return {
    x: toRight ? x : -x,
    y: height + slant * (across - 0.5) + school.bow * Math.sin(across * FULL * school.wave),
  };
}

/** A fish of a school at a time, and the direction of its head. */
export function fishAt(school: School, nth: number, look: Fish, time: number): FishPose {
  const one = school.fish[nth] ?? { back: 0, aside: 0, beat: 0 };
  const long = FIELD.width + 2 * look.length + 2 * MARGIN;
  // After each pass, the school is away for half a pass.
  const way = time * look.speed + school.phase * long * 1.5;
  const round = Math.floor(way / (long * 1.5));
  const far = way - round * long * 1.5 - one.back;
  const here = schoolPlace(school, look, round, far);
  const next = schoolPlace(school, look, round, far + 6);
  const angle = Math.atan2(next.y - here.y, next.x - here.x);
  const aside = one.aside * (1 + 0.2 * Math.sin(time * 0.9 + one.beat));
  return {
    x: here.x - Math.sin(angle) * aside,
    y: here.y + Math.cos(angle) * aside,
    angle,
  };
}

/** A leaf or a stick that drifts along. */
export type Drifter = {
  x: number;
  y: number;
  size: number;
  phase: number;
  turns: number;
  pace: number;
};
export type DrifterPose = { x: number; y: number; angle: number };

export function makeDrifters(random: () => number, look: Drifters): Drifter[] {
  return Array.from({ length: look.count }, (_, index) => ({
    x: (index + random()) / look.count,
    y: random(),
    size: between(random, ...look.sizes),
    phase: random() * FULL,
    turns: between(random, -look.turns, look.turns),
    pace: between(random, 0.8, 1.15),
  }));
}

/**
 * A drifter at a time (`size`: the size of the field): the stream carries it down. At the bottom, it is gone and comes again at another
 * place.
 */
export function drifterAt(
  one: Drifter,
  look: Drifters,
  time: number,
  way: number,
  size: { width: number; height: number } = FIELD,
): DrifterPose {
  const high = size.height + 2 * MARGIN;
  const gone = look.down * one.pace * time + way + one.y * high;
  const round = Math.floor(gone / high);
  const wide = size.width + 2 * MARGIN;
  const swing = look.swing * Math.sin(time * 0.8 + one.phase);
  const x = wrap((one.x + round * GOLDEN) * wide + look.side * one.pace * time, wide) - wide / 2;
  return {
    x: x + swing,
    y: high / 2 - (gone - round * high),
    angle: one.phase + one.turns * FULL * time + 0.25 * Math.sin(time * 1.3 + one.phase),
  };
}
