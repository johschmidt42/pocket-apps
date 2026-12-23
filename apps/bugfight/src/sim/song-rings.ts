import { shortestTurn } from "./curves.ts";
import type { Point } from "./enemy-helpers.ts";
import { TICK_SECONDS } from "./field.ts";

/**
 * A ring of sound with one gap: it grows from its middle, and its line hurts. The gap is a safe way through. The cicadas
 * (`cicadas.ts`) sing them. The module knows nothing about who sings: the caller keeps the list of the rings.
 *
 * - `openGapRing()` makes a ring, `moveGapRings()` lets all rings of a list grow for one tick and takes the old ones out.
 * - `gapRingTouches()` is true if the line of a ring touches a circle that is not in its gap.
 * - `breakGapRings()` breaks the rings of one singer: they fade and hurt no more.
 * - `turnGap()` gives the direction of the next gap of a song, and `fitGap()` takes the one of some directions that leaves a
 *   way through the gaps of all rings.
 */
export type GapRing = {
  id: number;
  /** The id of the singer. */
  singer: number;
  x: number;
  y: number;
  radius: number;
  /** The radius grows by this much in a second, up to `reach`. */
  speed: number;
  reach: number;
  /** The direction of the middle of its gap, and half the angle of the gap, in radians. */
  gap: number;
  gapHalf: number;
  /** Half the width of its line. */
  half: number;
  /** The ticks since it broke, or `null` while it is whole. */
  brokenTicks: number | null;
};

/** A broken ring is gone after this time. */
export const RING_BREAK_SECONDS = 0.45;
const BREAK_TICKS = Math.round(RING_BREAK_SECONDS / TICK_SECONDS);
/** In the last part of its way, a ring fades. Under this strength it hurts no more. */
const FADE_PART = 0.16;
const WEAK = 0.35;

export function openGapRing(ring: Omit<GapRing, "brokenTicks">): GapRing {
  return { ...ring, brokenTicks: null };
}

/** All rings grow for one tick. Returns the rings that are left. */
export function moveGapRings(rings: GapRing[]): GapRing[] {
  for (const ring of rings) {
    ring.radius += ring.speed * TICK_SECONDS;
    if (ring.brokenTicks !== null) ring.brokenTicks += 1;
  }
  return rings.filter(
    (ring) =>
      ring.radius < ring.reach && (ring.brokenTicks === null || ring.brokenTicks < BREAK_TICKS),
  );
}

/** Breaks the whole rings of a singer. Returns the number of them. */
export function breakGapRings(rings: GapRing[], singer: number): number {
  const own = rings.filter((ring) => ring.singer === singer && ring.brokenTicks === null);
  for (const ring of own) ring.brokenTicks = 0;
  return own.length;
}

/** How strong a ring is, from 0 to 1: it fades at the end of its way, and when it breaks. */
export function gapRingStrength(ring: GapRing): number {
  const end = Math.min((ring.reach - ring.radius) / (ring.reach * FADE_PART), 1);
  const whole = ring.brokenTicks === null ? 1 : 1 - ring.brokenTicks / BREAK_TICKS;
  return Math.max(Math.min(end, whole), 0);
}

/** True while the line of a ring can hurt. */
export function gapRingHurts(ring: GapRing): boolean {
  return ring.brokenTicks === null && gapRingStrength(ring) > WEAK;
}

/** The angle between a place and the middle of the gap, as the singer sees it: from -π to π. */
export function offGapOf(ring: GapRing, { x, y }: Point): number {
  return shortestTurn(ring.gap, Math.atan2(y - ring.y, x - ring.x));
}

/** True if the line of a ring touches a circle at this place. A circle in the gap does not touch it. */
export function gapRingTouches(ring: GapRing, at: Point, radius: number): boolean {
  if (!gapRingHurts(ring)) return false;
  const far = Math.hypot(at.x - ring.x, at.y - ring.y);
  if (Math.abs(far - ring.radius) > ring.half + radius) return false;
  // The most part of the circle must be in the gap: the ends of the line are round and forgiving.
  const room = (radius * 0.5) / Math.max(far, 1);
  return Math.abs(offGapOf(ring, at)) > ring.gapHalf - room;
}

/**
 * The direction of the next gap of a song: `step` farther in its way. At the end of its room (`most` to each side of
 * straight down), it turns back. Returns the direction and the way.
 */
export function turnGap(
  gap: number,
  way: 1 | -1,
  step: number,
  most: number,
): { gap: number; way: 1 | -1 } {
  const DOWN = -Math.PI / 2;
  const next = shortestTurn(DOWN, gap) + way * step;
  if (Math.abs(next) <= most) return { gap: DOWN + next, way };
  const back = way === 1 ? -1 : 1;
  return {
    gap: DOWN + Math.min(Math.max(shortestTurn(DOWN, gap) + back * step, -most), most),
    way: back,
  };
}

/** The first moments in which a ring can come: nearer in time than this, Seven has no time to fly. */
const CALM_SECONDS = 0.12;

/** The place of the gap of a ring at this height under it. The gap must look down. */
function gapXAt(ring: Pick<GapRing, "x" | "y" | "gap">, y: number): number {
  return ring.x + (ring.y - y) * (Math.cos(ring.gap) / Math.max(-Math.sin(ring.gap), 0.1));
}

/**
 * The direction for a new ring from which Seven has a way through all gaps: the first one of `options` where he can fly from
 * each gap to the next one in time. `y` is his height and `pace` the speed that he needs at most. If none is good, the one
 * with the smallest miss.
 */
export function fitGap(
  rings: GapRing[],
  next: Pick<GapRing, "x" | "y" | "radius" | "speed">,
  options: number[],
  y: number,
  pace: number,
): number {
  const wayOf = (ring: Pick<GapRing, "x" | "y" | "gap" | "radius" | "speed">) => {
    const x = gapXAt(ring, y);
    return { x, seconds: (Math.hypot(x - ring.x, y - ring.y) - ring.radius) / ring.speed };
  };
  const others = rings
    .filter(gapRingHurts)
    .filter((ring) => ring.y > y)
    .map(wayOf)
    .filter(({ seconds }) => seconds > -CALM_SECONDS);
  let best = options[0] ?? -Math.PI / 2;
  let least = Infinity;
  for (const gap of options) {
    const own = wayOf({ ...next, gap });
    const miss = others.reduce((most, other) => {
      const time = Math.max(Math.abs(other.seconds - own.seconds) - CALM_SECONDS, 0);
      return Math.max(most, Math.abs(other.x - own.x) - time * pace);
    }, 0);
    if (miss >= least) continue;
    best = gap;
    least = miss;
  }
  return best;
}
