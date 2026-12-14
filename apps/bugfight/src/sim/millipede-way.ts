import { MILLIPEDE, type MillipedeGroup } from "../content/longlegs.ts";
import { clamp } from "./curves.ts";
import type { Heading, Point } from "./enemy-helpers.ts";
import { FIELD, TICK_SECONDS } from "./field.ts";
import type { MillipedeBody, Side, TrailPoint } from "./state.ts";

// The way of a millipede and its spiral, as plain geometry (`millipedes.ts` moves it). The head leaves a trail. Each segment
// sits on the trail, its way behind the head. In the spiral, the body winds itself up at the end of its trail, as a carpet:
// the head lies in the middle, and the trail touches the edge of the disc.

const { spiral } = MILLIPEDE;
/** The spiral gets this much wider in one radian. */
const WIDER = spiral.pitch / (2 * Math.PI);
/** The head aims at a point this far ahead on its row. */
const AHEAD = 95;
/** It starts this far out of the field. */
export const OUTSIDE = FIELD.width / 2 + 70;

/** The heights of the rows of the way, from the highest one down. */
export function rowsOf(group: MillipedeGroup): number[] {
  const count = Math.max(Math.floor((group.top - MILLIPEDE.lowest) / MILLIPEDE.rowGap) + 1, 2);
  return Array.from({ length: count }, (_, row) => group.top - row * MILLIPEDE.rowGap);
}

/** A new animal: its trail lies straight in its first row, out of the field at its side. The first ones are far apart. */
export function newBody(id: number, group: MillipedeGroup): MillipedeBody {
  const rows = rowsOf(group).length;
  const side: Side = id % 2 === 0 ? 1 : -1;
  const row = (id * 2) % rows;
  const down: Side = row >= rows - 1 ? -1 : 1;
  const y = group.top - row * MILLIPEDE.rowGap;
  const long = group.length * MILLIPEDE.spacing;
  const trail: TrailPoint[] = [];
  for (let at = 0; at <= long; at += MILLIPEDE.spacing / 2)
    trail.push({ x: -side * (OUTSIDE + long - at), y, at });
  return {
    id,
    trail,
    crawled: trail.at(-1)?.at ?? 0,
    heading: side === 1 ? 0 : Math.PI,
    row,
    down,
    side,
    mode: "crawling",
    modeTicks: 0,
    calmTicks: 0,
    lostSegments: 0,
    lostHead: 0,
    wound: 0,
    curl: 1,
    turn: 0,
  };
}

/** The same angle, between minus half a turn and half a turn. */
const turnOf = (angle: number) => Math.atan2(Math.sin(angle), Math.cos(angle));

/** The last point of the trail: the head, or the place where the body goes into the spiral. */
export function endOfTrail(body: MillipedeBody): TrailPoint {
  return body.trail.at(-1) ?? { x: 0, y: 0, at: 0 };
}

/** The head crawls on for `way` units along its row. At the edge, it turns around into the next row. */
export function crawl(body: MillipedeBody, way: number, group: MillipedeGroup): void {
  const rows = rowsOf(group);
  const head = endOfTrail(body);
  if (head.x * body.side > FIELD.width / 2 - MILLIPEDE.edge) {
    body.side = body.side === 1 ? -1 : 1;
    if (body.row + body.down < 0 || body.row + body.down >= rows.length)
      body.down = body.down === 1 ? -1 : 1;
    body.row += body.down;
  }
  const { sway, swayLength, turnSpeed } = MILLIPEDE;
  const x = head.x + body.side * AHEAD;
  const y = (rows[body.row] ?? 0) + sway * Math.sin((2 * Math.PI * x) / swayLength + body.id * 2.1);
  const turn = turnOf(Math.atan2(y - head.y, x - head.x) - body.heading);
  // The turn counts for the way, not for the time: its way in is as wide as its crawl.
  const most = (turnSpeed / MILLIPEDE.speed) * way;
  body.heading += clamp(turn, -most, most);
  body.crawled += way;
  body.trail.push({
    x: head.x + Math.cos(body.heading) * way,
    y: head.y + Math.sin(body.heading) * way,
    at: body.crawled,
  });
}

/** The way that the head crawls in a tick: fast over the edge, then slower and slower. */
export function stepOf(body: MillipedeBody, long: number): number {
  const { entrySpeed, speed } = MILLIPEDE;
  // The way since its start. Its start has the length of its body behind it.
  const part = clamp((body.crawled - long) / (long + 160), 0, 1);
  return (entrySpeed + (speed - entrySpeed) * part ** 1.5) * TICK_SECONDS;
}

/** The point of the trail at a way from its start, with the direction of the trail there. */
export function onTrail(body: MillipedeBody, at: number): Heading {
  const { trail } = body;
  let low = 0;
  let high = trail.length - 1;
  while (low < high) {
    const middle = (low + high) >> 1;
    if ((trail[middle]?.at ?? 0) < at) low = middle + 1;
    else high = middle;
  }
  const after = trail[Math.max(low, 1)];
  const before = trail[Math.max(low, 1) - 1];
  if (after === undefined || before === undefined) return { x: 0, y: 0, aimX: 1, aimY: 0 };
  const span = Math.max(after.at - before.at, 1e-6);
  const dx = after.x - before.x;
  const dy = after.y - before.y;
  const long = Math.max(Math.hypot(dx, dy), 1e-6);
  const part = (at - before.at) / span;
  return {
    x: before.x + dx * part,
    y: before.y + dy * part,
    aimX: dx / long,
    aimY: dy / long,
  };
}

/** How far the body is from the middle of the spiral, `behind` the head. */
export function spiralRadius(behind: number): number {
  return Math.sqrt(spiral.inner ** 2 + 2 * WIDER * Math.max(behind, 0));
}

/** The angle of the body in the spiral, `behind` the head (radians from the head on). */
const spiralAngle = (behind: number) => (spiralRadius(behind) - spiral.inner) / WIDER;

/** The middle of the spiral. While the body winds up, it moves away from the end of the trail: the disc gets larger. */
export function middleOf(body: MillipedeBody): Point {
  const end = endOfTrail(body);
  const radius = spiralRadius(body.wound);
  return {
    x: end.x - Math.sin(body.heading) * body.curl * radius,
    y: end.y + Math.cos(body.heading) * body.curl * radius,
  };
}

/** The place of the body `behind` the head, and the direction to the head: on the trail, or in the spiral. */
export function placeOf(body: MillipedeBody, behind: number): Heading {
  if (behind >= body.wound) return onTrail(body, body.crawled - (behind - body.wound));
  const middle = middleOf(body);
  const radius = spiralRadius(behind);
  // The direction from the middle to the end of the trail.
  const entry = body.heading - (body.curl * Math.PI) / 2;
  const turned = spiralAngle(body.wound) - spiralAngle(behind);
  const angle = entry + body.curl * turned + body.curl * body.turn;
  // It winds in this direction: the head is in front.
  const front = angle + (body.curl * Math.PI) / 2;
  return {
    x: middle.x + Math.cos(angle) * radius,
    y: middle.y + Math.sin(angle) * radius,
    aimX: Math.cos(front),
    aimY: Math.sin(front),
  };
}
