/** Small curves that many parts of the sim use: a clamp, two soft steps, and the turn between two angles. */

/** `value`, but not less than `least` and not more than `most`. */
export function clamp(value: number, least: number, most: number): number {
  return Math.min(Math.max(value, least), most);
}

/** A soft step from 0 to 1 while `part` goes from 0 to 1: slow at the start and at the end. */
export function smooth(part: number): number {
  const clamped = clamp(part, 0, 1);
  return clamped * clamped * (3 - 2 * clamped);
}

/** A softer step from 0 to 1 while `part` goes from 0 to 1: its speed also starts and ends at 0. */
export function smoother(part: number): number {
  const clamped = clamp(part, 0, 1);
  return clamped * clamped * clamped * (clamped * (clamped * 6 - 15) + 10);
}

/** The turn from the angle `from` to the angle `to`, the short way round: from -π to π. */
export function shortestTurn(from: number, to: number): number {
  return Math.atan2(Math.sin(to - from), Math.cos(to - from));
}
