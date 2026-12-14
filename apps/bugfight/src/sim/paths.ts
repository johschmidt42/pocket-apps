import type { Point } from "./enemy-helpers.ts";

/**
 * Smooth paths that an enemy flies at one speed: the long ways in of a block (`formations.ts`) and the laps of a
 * column of army ants (`armyants.ts`).
 */

/**
 * A path through its points, as a smooth curve (Catmull-Rom) of many short steps, with the length along it at each
 * point: the members fly it at one speed.
 */
export type SampledPath = { points: Point[]; lengths: number[] };

export function samplePath(through: Point[]): SampledPath {
  const points: Point[] = [];
  for (let index = 0; index < through.length - 1; index++) {
    const before = through[index - 1] ?? through[index] ?? { x: 0, y: 0 };
    const from = through[index] ?? before;
    const to = through[index + 1] ?? from;
    const after = through[index + 2] ?? to;
    for (let step = 0; step < 16; step++) {
      const t = step / 16;
      const t2 = t * t;
      const t3 = t2 * t;
      const along = (a: number, b: number, c: number, d: number) =>
        0.5 *
        (2 * b + (c - a) * t + (2 * a - 5 * b + 4 * c - d) * t2 + (3 * b - a - 3 * c + d) * t3);
      points.push({
        x: along(before.x, from.x, to.x, after.x),
        y: along(before.y, from.y, to.y, after.y),
      });
    }
  }
  points.push(through[through.length - 1] ?? { x: 0, y: 0 });
  const lengths = [0];
  for (let index = 1; index < points.length; index++) {
    const from = points[index - 1] ?? { x: 0, y: 0 };
    const to = points[index] ?? from;
    lengths.push((lengths[index - 1] ?? 0) + Math.hypot(to.x - from.x, to.y - from.y));
  }
  return { points, lengths };
}

/** The point at the part `part` (0 to 1) of the length of a path. */
export function alongPath(path: SampledPath, part: number): Point {
  const total = path.lengths[path.lengths.length - 1] ?? 0;
  const wanted = Math.min(Math.max(part, 0), 1) * total;
  // The first point of the path that is not before the wanted length (a search in halves: a path has hundreds of points).
  let index = 1;
  let last = Math.max(path.lengths.length - 1, 1);
  while (index < last) {
    const middle = (index + last) >> 1;
    if ((path.lengths[middle] ?? 0) < wanted) index = middle + 1;
    else last = middle;
  }
  const before = path.lengths[index - 1] ?? 0;
  const span = (path.lengths[index] ?? before) - before;
  const from = path.points[index - 1] ?? { x: 0, y: 0 };
  const to = path.points[index] ?? from;
  const t = span <= 0 ? 0 : (wanted - before) / span;
  return { x: from.x + (to.x - from.x) * t, y: from.y + (to.y - from.y) * t };
}

/** The length of a path. */
export function pathLength(path: SampledPath): number {
  return path.lengths[path.lengths.length - 1] ?? 0;
}
