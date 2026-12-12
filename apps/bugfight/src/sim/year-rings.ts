import { STAG_BEETLE } from "../content/stagbeetle.ts";
import type { Point } from "./enemy-helpers.ts";
import { TICK_SECONDS } from "./field.ts";
import { PLAYER_HIT_RADIUS, type GameState, type YearRing } from "./state.ts";

/**
 * The waves in the year rings of the stump: the stag beetle stamps (`stagbeetle.ts`), and a wave runs outwards from his
 * feet. Each wave has gaps: Seven flies through one of them. See `STAG_BEETLE.ring`. The waves belong to the boss: they
 * run on while he does other things, and they are gone with him.
 */

const RING = STAG_BEETLE.ring;

/** The angle between two gaps of a wave. */
const APART = (2 * Math.PI) / RING.gaps;

/** A new wave from a place, with the middle of one gap at the angle `gap`. */
export function newRing(at: Point, gap: number): YearRing {
  return { x: at.x, y: at.y, radius: RING.start, prevRadius: RING.start, gap };
}

/** The waves run outwards for one tick. A wave that is out of the field is gone. Returns the waves that are left. */
export function moveRings(rings: YearRing[]): YearRing[] {
  for (const ring of rings) {
    ring.prevRadius = ring.radius;
    ring.radius += RING.speed * TICK_SECONDS;
  }
  return rings.filter((ring) => ring.radius < RING.end);
}

/**
 * Half of the angle of a gap of a wave with this radius: the gap has the same width at each place. Near his feet, the
 * gaps would take all of the wave: there, they take at most `openPart` of it.
 */
export function halfGap(radius: number): number {
  return Math.min(RING.gap / 2 / Math.max(radius, 1), (APART / 2) * RING.openPart);
}

/** The angles of the middles of the gaps of a wave, all around. */
export function gapsOf(ring: YearRing): number[] {
  return Array.from({ length: RING.gaps }, (_, index) => ring.gap + index * APART);
}

/** The angle from `angle` to the middle of the nearest gap: from `-APART / 2` to `APART / 2`. */
export function toNearestGap(ring: YearRing, angle: number): number {
  const turns = (ring.gap - angle) / APART;
  return (turns - Math.round(turns)) * APART;
}

/** True if the wave touches a ball at this place. In a gap, it does not. */
export function ringTouches(ring: YearRing, at: Point, radius: number): boolean {
  const distance = Math.hypot(at.x - ring.x, at.y - ring.y);
  if (Math.abs(distance - ring.radius) >= RING.half + radius) return false;
  // The way along the wave from the middle of the nearest gap: the whole ball must fit into the gap.
  const way = Math.abs(toNearestGap(ring, Math.atan2(at.y - ring.y, at.x - ring.x))) * distance;
  return way > halfGap(ring.radius) * distance - radius;
}

/** True while a wave in the year rings touches Seven. */
export function ringsHurt(state: GameState): boolean {
  const { player } = state;
  return state.enemies.some(
    (enemy) =>
      enemy.kind === "stagbeetle" &&
      enemy.rings.some((ring) => ringTouches(ring, player, PLAYER_HIT_RADIUS)),
  );
}
