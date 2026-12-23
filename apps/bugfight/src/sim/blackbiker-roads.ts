import type { RoadForm } from "../content/blackbiker.ts";
import { clamp } from "./curves.ts";
import type { Point } from "./enemy-helpers.ts";
import type { RoadPoint, Side } from "./state.ts";

/**
 * The roads of the Black Biker (`blackbiker.ts`): lines with round curves. A road is a list of points, one each
 * `ROAD_STEP` field units: the biker, its gang, the dust that shows the road and the bot read the same list.
 */

/** The way between two points of a road, in field units. */
export const ROAD_STEP = 12;

/** The nearest places to the edges of the field where a road goes. */
const SIDE = 690;
const LOW = -375;
const HIGH = 330;

/** A corner of a road before it gets its curve: its place and the radius of the curve. */
type Corner = Point & { radius: number };

const corner = (x: number, y: number, radius: number): Corner => ({ x, y, radius });

/** The points of a straight way from `from` (without it) to `to`. `rest` is the way that is left from the last points. */
function line(road: RoadPoint[], to: Point): void {
  const from = road.at(-1);
  if (from === undefined) return;
  const far = Math.hypot(to.x - from.x, to.y - from.y);
  const start = { x: from.x, y: from.y };
  for (let way = ROAD_STEP; way <= far; way += ROAD_STEP) {
    const part = way / far;
    road.push({
      x: start.x + (to.x - start.x) * part,
      y: start.y + (to.y - start.y) * part,
      bend: 0,
    });
  }
}

/**
 * A road through the corners, from `start` to `end`: straight lines, and at each corner a round curve with its radius. A
 * curve that is too large for its lines gets smaller.
 */
export function roundRoad(start: Point, corners: readonly Corner[], end: Point): RoadPoint[] {
  const road: RoadPoint[] = [{ x: start.x, y: start.y, bend: 0 }];
  const stops = [...corners.map(({ x, y }) => ({ x, y })), end];
  corners.forEach((at, index) => {
    const before = road.at(-1) ?? start;
    const next = stops[index + 1] ?? end;
    const inFar = Math.max(Math.hypot(at.x - before.x, at.y - before.y), 1);
    const outFar = Math.max(Math.hypot(next.x - at.x, next.y - at.y), 1);
    const into = { x: (at.x - before.x) / inFar, y: (at.y - before.y) / inFar };
    const out = { x: (next.x - at.x) / outFar, y: (next.y - at.y) / outFar };
    // The turn at the corner: more than 0 to the left.
    const turn = Math.atan2(into.x * out.y - into.y * out.x, into.x * out.x + into.y * out.y);
    const half = Math.tan(Math.abs(turn) / 2);
    if (half < 0.02) {
      line(road, at);
      return;
    }
    // The curve starts this far before the corner. The next corner needs its half of the line too.
    const reach = Math.min(at.radius * half, inFar * 0.98, outFar * 0.5);
    const radius = reach / half;
    line(road, { x: at.x - into.x * reach, y: at.y - into.y * reach });
    const bend = turn > 0 ? 1 : -1;
    const from = road.at(-1) ?? start;
    const middle = { x: from.x - into.y * bend * radius, y: from.y + into.x * bend * radius };
    const first = Math.atan2(from.y - middle.y, from.x - middle.x);
    const steps = Math.max(Math.round((Math.abs(turn) * radius) / ROAD_STEP), 1);
    for (let step = 1; step <= steps; step++) {
      const angle = first + (turn * step) / steps;
      road.push({
        x: middle.x + Math.cos(angle) * radius,
        y: middle.y + Math.sin(angle) * radius,
        bend,
      });
    }
  });
  line(road, end);
  return road;
}

/** The length of a road in field units. */
export function roadLength(road: readonly RoadPoint[]): number {
  return Math.max(road.length - 1, 0) * ROAD_STEP;
}

/** The place on a road, `along` field units after its start, its direction there (a unit vector), and its curve. */
export function onRoad(
  road: readonly RoadPoint[],
  along: number,
): { x: number; y: number; aimX: number; aimY: number; bend: -1 | 0 | 1 } {
  const at = clamp(along / ROAD_STEP, 0, Math.max(road.length - 1, 0));
  const index = Math.min(Math.floor(at), Math.max(road.length - 2, 0));
  const from = road[index] ?? { x: 0, y: 0, bend: 0 };
  const to = road[index + 1] ?? from;
  const part = at - index;
  const far = Math.hypot(to.x - from.x, to.y - from.y);
  return {
    x: from.x + (to.x - from.x) * part,
    y: from.y + (to.y - from.y) * part,
    aimX: far < 0.01 ? 0 : (to.x - from.x) / far,
    aimY: far < 0.01 ? -1 : (to.y - from.y) / far,
    bend: to.bend,
  };
}

/** True if a curve starts on the road in the next `ahead` field units, or if it is in a curve now. */
export function curveAhead(road: readonly RoadPoint[], along: number, ahead: number): boolean {
  const first = Math.floor(along / ROAD_STEP);
  const last = Math.ceil((along + ahead) / ROAD_STEP);
  for (let index = first; index <= last; index++) if ((road[index]?.bend ?? 0) !== 0) return true;
  return false;
}

/**
 * A road of the biker: its form, from its place `from`, around the place of Seven `seven`. It starts to the side `side`,
 * and ends at the height `top`. Seven always has a safe place: in the curve, or between two rows.
 */
export function roadOf(
  form: RoadForm,
  from: Point,
  seven: Point,
  side: Side,
  top: number,
): RoadPoint[] {
  switch (form) {
    case "hairpin": {
      // Down on one side of Seven, a narrow curve under him, up on the other side. The middle of the curve is safe.
      const half = 190;
      const x = clamp(seven.x, -SIDE + half, SIDE - half);
      const low = clamp(seven.y - 130, LOW, -170);
      return roundRoad(
        from,
        [
          corner(x + side * half, HIGH, 90),
          corner(x + side * half, low, half - 5),
          corner(x - side * half, low, half - 5),
          corner(x - side * half, HIGH - 20, 120),
        ],
        { x: clamp(x * 0.4, -260, 260), y: top },
      );
    }
    case "lap":
      // One lap around the field, along the bottom edge. The middle of the field is safe.
      return roundRoad(
        from,
        [
          corner(side * SIDE, HIGH - 20, 170),
          corner(side * SIDE, LOW, 230),
          corner(-side * SIDE, LOW, 230),
          corner(-side * SIDE, HIGH - 20, 200),
        ],
        { x: 0, y: top },
      );
    case "eight":
      // Two long lines cross in the middle, with a wide curve in each low corner. Seven is safe under the cross.
      return roundRoad(
        from,
        [
          corner(side * 560, HIGH, 100),
          corner(-side * 640, LOW + 10, 150),
          corner(-side * 620, HIGH - 60, 130),
          corner(side * 640, LOW + 10, 150),
          corner(side * 620, HIGH - 60, 130),
        ],
        { x: 0, y: top },
      );
    case "snake": {
      // In rows from side to side. Seven is safe between two rows.
      const row = clamp(seven.y, -260, -120);
      return roundRoad(
        from,
        [
          corner(side * 600, top, 100),
          corner(side * 600, row + 135, 110),
          corner(-side * 600, row + 135, 130),
          corner(-side * 600, row - 130, 130),
          corner(side * 660, row - 130, 150),
          corner(side * 660, HIGH - 20, 140),
        ],
        { x: 0, y: top },
      );
    }
    case "arrow":
      // The V of the gang: down beside Seven, a wide curve low in the field, up again.
      return roundRoad(
        from,
        [
          corner(side * 430, HIGH, 110),
          corner(side * 430, LOW + 60, 260),
          corner(-side * 430, LOW + 60, 260),
          corner(-side * 430, HIGH - 20, 180),
        ],
        { x: 0, y: top },
      );
  }
}
