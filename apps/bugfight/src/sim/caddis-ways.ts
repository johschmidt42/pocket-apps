import { CADDIS as BOSS, CADDIS_THING as THING } from "../content/caddis.ts";
import { clamp } from "./curves.ts";
import type { Point } from "./enemy-helpers.ts";
import { FIELD } from "./field.ts";

/**
 * The ways in the fight with the Master Builder (`caddis.ts`), as pure numbers: the landings of a skipping stone, the loop of
 * a button, the bounces of the marble, the ways of the log, and the wave of a dart. The view shows them before they come,
 * and the bot reads them.
 */

const WIDE = FIELD.width / 2;
const HIGH = FIELD.height / 2;

/** The place where it holds a thing before a throw: over its head, away from Seven. Thus its angry face shows. */
export function handOf(boss: Point): Point {
  return { x: boss.x, y: boss.y + 44 };
}

/** The landings of a stone from `from`: one of them is at `to`. It skips on past it until it sinks or leaves the field. */
export function skipWay(from: Point, to: Point): Point[] {
  const { hop, most } = BOSS.skip;
  const far = Math.max(Math.hypot(to.x - from.x, to.y - from.y), 1);
  const hops = Math.max(Math.round(far / hop), 1);
  const way: Point[] = [];
  for (let index = 1; index <= Math.min(most, hops + 3); index++) {
    const part = index / hops;
    const at = { x: from.x + (to.x - from.x) * part, y: from.y + (to.y - from.y) * part };
    if (Math.abs(at.x) > WIDE - 20 || Math.abs(at.y) > HIGH - 12) break;
    way.push(at);
  }
  return way;
}

/**
 * The place of a button in its loop: `part` from 0 (it leaves the head) to 1 (it is back). `to` is the farthest point of the
 * loop. It flies out on one side and comes back on the other one.
 */
export function loopAt(from: Point, to: Point, side: number, part: number): Point {
  const { wide } = BOSS.button;
  const dx = to.x - from.x;
  const dy = to.y - from.y;
  const far = Math.max(Math.hypot(dx, dy), 1);
  const along = Math.sin(Math.PI * part) ** 1.15;
  const aside = side * wide * 0.5 * Math.sin(2 * Math.PI * part) * Math.min(far / 420, 1);
  return {
    x: from.x + dx * along + (dy / far) * aside,
    y: from.y + dy * along - (dx / far) * aside,
  };
}

/** The farthest point of a loop that goes past Seven. */
export function loopEnd(from: Point, seven: Point): Point {
  const { beyond } = BOSS.button;
  const far = Math.max(Math.hypot(seven.x - from.x, seven.y - from.y), 1);
  const part = (far + beyond) / far;
  return {
    x: clamp(from.x + (seven.x - from.x) * part, -WIDE + 70, WIDE - 70),
    y: clamp(from.y + (seven.y - from.y) * part, -HIGH + 60, HIGH - 60),
  };
}

/** The points where the marble bounces off the edges of the field, from `from` through `through`. */
export function marbleWay(from: Point, through: Point): Point[] {
  const x = WIDE - THING.marble.radius;
  const y = HIGH - THING.marble.radius;
  let at = { x: clamp(from.x, -x + 1, x - 1), y: clamp(from.y, -y + 1, y - 1) };
  const far = Math.max(Math.hypot(through.x - at.x, through.y - at.y), 1);
  // Never straight up and down: it would bounce on one line.
  let dx = (through.x - at.x) / far;
  if (Math.abs(dx) < 0.22) dx = dx < 0 ? -0.22 : 0.22;
  let dy = Math.sign(through.y - at.y || -1) * Math.sqrt(1 - dx * dx);
  const way: Point[] = [];
  for (let bounce = 0; bounce <= BOSS.marble.bounces; bounce++) {
    const toX = dx > 0 ? (x - at.x) / dx : (-x - at.x) / dx;
    const toY = dy > 0 ? (y - at.y) / dy : (-y - at.y) / dy;
    const step = Math.min(toX, toY);
    at = { x: at.x + dx * step, y: at.y + dy * step };
    way.push(at);
    if (toX < toY) dx = -dx;
    else dy = -dy;
  }
  return way;
}

/**
 * The ways of its house as a log: from its line down to the bottom edge through the column of Seven, and back up. Each way
 * leans at most `lean`. `drift`: how far the next way up goes to the side, one for each pair of ways.
 */
export function logWay(
  from: Point,
  seven: Point,
  ways: number,
  top: number,
  drift: readonly number[],
): Point[] {
  const low = -HIGH + BOSS.house.front;
  const most = WIDE - BOSS.crawl.back;
  const slope = Math.tan(BOSS.log.lean);
  const way: Point[] = [];
  let at = from;
  let aim = seven.x;
  for (let index = 0; index < ways; index++) {
    const down = index % 2 === 0;
    const y = down ? low : top;
    const high = Math.abs(y - at.y);
    // The way down goes through Seven: at his height it is in his column.
    const reach = down ? clamp(Math.abs(at.y - seven.y) / high, 0.35, 1) : 1;
    const x = at.x + clamp((aim - at.x) / reach, -high * slope, high * slope);
    at = { x: clamp(x, -most, most), y };
    way.push(at);
    aim = at.x + (drift[index] ?? 0);
  }
  return way;
}

/** The distance of two points of the wave of a dart. */
const STEP = 16;

/** The wave of a dart from `from` to `to`: it starts and ends on the straight line. */
export function dartWay(from: Point, to: Point, side: number): Point[] {
  const { wide, long } = BOSS.dart;
  const dx = to.x - from.x;
  const dy = to.y - from.y;
  const far = Math.max(Math.hypot(dx, dy), 1);
  const turns = Math.max(Math.round(far / long), 1);
  const steps = Math.ceil(far / STEP);
  return Array.from({ length: steps }, (_, index) => {
    const part = (index + 1) / steps;
    const soft = Math.min(part * 5, (1 - part) * 5, 1);
    const aside = side * wide * soft * Math.sin(part * turns * 2 * Math.PI);
    return {
      x: from.x + dx * part + (dy / far) * aside,
      y: from.y + dy * part - (dx / far) * aside,
    };
  });
}

/** The end of a dart from `from` past Seven: down past him, or (`up`) on to the top of the field. */
export function dartEnd(from: Point, seven: Point, up: boolean): Point {
  const { beyond, lowest, highest } = BOSS.dart;
  const far = Math.max(Math.hypot(seven.x - from.x, seven.y - from.y), 1);
  const part = (far + beyond) / far;
  const past = { x: from.x + (seven.x - from.x) * part, y: from.y + (seven.y - from.y) * part };
  const x = clamp(past.x, -WIDE + 110, WIDE - 110);
  return up ? { x, y: highest - 60 } : { x, y: clamp(past.y, lowest, highest) };
}

/** A thing that follows a way: its place, the way, and the next point of it. */
type Follower = Point & { path: readonly Point[]; leg: number };

/** One step of `far` units along its way. Returns the points that it passed. */
export function followPath(follower: Follower, far: number): Point[] {
  const passed: Point[] = [];
  let left = far;
  for (;;) {
    const next = follower.path[follower.leg];
    if (next === undefined) return passed;
    const dx = next.x - follower.x;
    const dy = next.y - follower.y;
    const distance = Math.hypot(dx, dy);
    if (distance > left) {
      follower.x += (dx / distance) * left;
      follower.y += (dy / distance) * left;
      return passed;
    }
    follower.x = next.x;
    follower.y = next.y;
    follower.leg += 1;
    left -= distance;
    passed.push(next);
  }
}
