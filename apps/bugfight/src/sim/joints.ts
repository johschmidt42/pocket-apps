import { LAMPS } from "../content/lamps.ts";
import { SILVERFISH } from "../content/lightfolk.ts";
import type { Point } from "./enemy-helpers.ts";
import { FIELD } from "./field.ts";
import { lightOver, lightRadius } from "./lamps.ts";
import type { GameState, JointLane, Shoal } from "./state.ts";

// The net of joints in the floor on which the silverfish swim (chapter 5): its columns and its rows, and the points of the
// way of a shoal. The net lies on the ground: its rows go down with it. A place on the ground is (x, y + drift).

/** The way of a head has a point each `STEP` units. */
export const STEP = 9;

/** The height of a row in the field now. */
export function rowY(row: number, drift: number): number {
  return row * SILVERFISH.cell.y - drift;
}

/** The row nearest to a height in the field. */
export function rowNear(y: number, drift: number): number {
  return Math.round((y + drift) / SILVERFISH.cell.y);
}

/** The column nearest to a place, inside of the net. */
export function columnNear(x: number): number {
  const { cell, columns } = SILVERFISH;
  return Math.min(Math.max(Math.round(x / cell.x), -columns), columns);
}

/** Points on a straight way, without its start. */
export function straight(from: Point, to: Point): Point[] {
  const count = Math.max(Math.ceil(Math.hypot(to.x - from.x, to.y - from.y) / STEP), 1);
  return Array.from({ length: count }, (_, index) => {
    const part = (index + 1) / count;
    return { x: from.x + (to.x - from.x) * part, y: from.y + (to.y - from.y) * part };
  });
}

/** Points on the round corner of a crossing: in from direction `from`, out to direction `to`. */
export function corner(crossing: Point, from: Point, to: Point): Point[] {
  const size = SILVERFISH.corner;
  const start = { x: crossing.x - from.x * size, y: crossing.y - from.y * size };
  const end = { x: crossing.x + to.x * size, y: crossing.y + to.y * size };
  const count = Math.ceil((size * Math.PI) / 2 / STEP);
  return Array.from({ length: count }, (_, index) => {
    const angle = ((index + 1) / count) * (Math.PI / 2);
    // A quarter of a circle: first along the old direction, then along the new one.
    const old = Math.sin(angle);
    const fresh = 1 - Math.cos(angle);
    return {
      x: start.x + (end.x - start.x) * (from.x === 0 ? fresh : old),
      y: start.y + (end.y - start.y) * (from.y === 0 ? fresh : old),
    };
  });
}

/** The point of the way of a shoal at `at` (as `crawled`), and the direction there. On the ground. */
export function pointOfWay(shoal: Shoal, at: number): Point & { dirX: number; dirY: number } {
  const { trail } = shoal;
  let index = trail.length - 1;
  while (index > 1 && (trail[index - 1]?.at ?? 0) > at) index -= 1;
  const to = trail[index] ?? { x: 0, y: 0, at: 0 };
  const from = trail[index - 1] ?? to;
  const length = Math.max(to.at - from.at, 0.001);
  const part = (at - from.at) / length;
  return {
    x: from.x + (to.x - from.x) * part,
    y: from.y + (to.y - from.y) * part,
    dirX: (to.x - from.x) / length,
    dirY: (to.y - from.y) / length,
  };
}

/** How bright a lamp in its flare makes a place in the field, from 0 to 1: only this light drives the silverfish away. */
export function flareAt(state: GameState, { x, y }: Point): number {
  let light = 0;
  for (const lamp of state.lamps) {
    if (lamp.flareTicks === 0) continue;
    light = Math.max(light, lightOver(Math.hypot(x - lamp.x, y - lamp.y), lightRadius(lamp)));
  }
  return light;
}

/** How bright the lamps make a place: 0 in a place without lamps. By day, a silverfish does not care. */
export function lampLightAt(state: GameState, { x, y }: Point): number {
  let light = 0;
  for (const lamp of state.lamps)
    light = Math.max(light, lightOver(Math.hypot(x - lamp.x, y - lamp.y), lightRadius(lamp)));
  return light;
}

/** The two ends of a lane in the field, the start of the rush first. */
export function laneEnds(lane: JointLane, head: Point, drift: number): { from: Point; to: Point } {
  if (lane.axis === "x")
    return {
      from: { x: lane.at, y: head.y - drift },
      to: { x: lane.at, y: (lane.sign * FIELD.height) / 2 },
    };
  const y = lane.at - drift;
  return {
    from: { x: (-lane.sign * FIELD.width) / 2, y },
    to: { x: (lane.sign * FIELD.width) / 2, y },
  };
}

/** The ground goes down by this in one tick: as the floor of the cellar. It stands still in the arena of a boss. */
export function groundStep(state: GameState, seconds: number): number {
  const still = state.wave.lamps !== undefined && state.wave.lamps.places !== null;
  return still ? 0 : LAMPS.groundSpeed * seconds;
}
