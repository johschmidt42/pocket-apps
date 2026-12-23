import type { Point } from "./enemy-helpers.ts";

/** What the parts of the bot (`bot-*.ts`) share when they look for a safe place around Seven. */

/** The bot flies at this speed, in field units per second. A person with a mouse is much faster. */
export const BOT_SPEED = 700;

/** The places around a point: in each of so many directions, one at each distance. */
export function placesAround(at: Point, directions: number, distances: readonly number[]): Point[] {
  return Array.from({ length: directions }, (_, direction) => {
    const angle = (direction / directions) * 2 * Math.PI;
    return distances.map((far) => ({
      x: at.x + Math.cos(angle) * far,
      y: at.y + Math.sin(angle) * far,
    }));
  }).flat();
}

/** The place with the least cost. Of two equal places, the first one wins. */
export function cheapest(
  first: Point,
  others: readonly Point[],
  costOf: (place: Point) => number,
): Point {
  let best = first;
  let least = costOf(first);
  for (const place of others) {
    const cost = costOf(place);
    if (cost >= least) continue;
    least = cost;
    best = place;
  }
  return best;
}
