import { shortestTurn } from "./curves.ts";
import type { Circle, Point } from "./enemy-helpers.ts";

/** A gap in the line of a ring: the angle of its middle, and half of its width as an angle. */
export type RingGap = { angle: number; half: number };

/** The line of a ring that grows from its middle. `half` is half of the thickness of the line. */
export type RingLine = Point & { radius: number; half: number; gaps: readonly RingGap[] };

/**
 * True if the line of a ring touches a circle: not in a gap. `room` is how much of the circle must fit into the gap, from
 * its middle: less than its radius is forgiving.
 */
export function ringLineTouches(ring: RingLine, circle: Circle, room: number): boolean {
  const far = Math.hypot(circle.x - ring.x, circle.y - ring.y);
  if (Math.abs(far - ring.radius) > ring.half + circle.radius) return false;
  const angle = Math.atan2(circle.y - ring.y, circle.x - ring.x);
  const roomAngle = room / Math.max(far, 1);
  return !ring.gaps.some((gap) => Math.abs(shortestTurn(gap.angle, angle)) < gap.half - roomAngle);
}
