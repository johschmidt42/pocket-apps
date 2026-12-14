import type { Point } from "./enemy-helpers.ts";

/** A straight line from one point to another one. */
export type Line = { from: Point; to: Point };

/** The distance between two points. */
export function distanceOf(one: Point, other: Point): number {
  return Math.hypot(one.x - other.x, one.y - other.y);
}

/** The shortest distance from a place to a line. The ends of the line count: it does not go on after them. */
export function distanceToLine({ from, to }: Line, place: Point): number {
  const dx = to.x - from.x;
  const dy = to.y - from.y;
  const long = dx * dx + dy * dy;
  const part = long === 0 ? 0 : ((place.x - from.x) * dx + (place.y - from.y) * dy) / long;
  const on = Math.min(Math.max(part, 0), 1);
  return Math.hypot(from.x + dx * on - place.x, from.y + dy * on - place.y);
}

/** The place on the way from `from` to `to` after `length` units. It stays at the end. */
export function alongLine({ from, to }: Line, length: number): Point {
  const way = distanceOf(from, to);
  const part = way < 1 ? 1 : Math.min(length / way, 1);
  return { x: from.x + (to.x - from.x) * part, y: from.y + (to.y - from.y) * part };
}
