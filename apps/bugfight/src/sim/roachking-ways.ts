import { ROACH_KING as BOSS } from "../content/roachking.ts";
import { clamp, smooth } from "./curves.ts";
import { ticksOf, type Point } from "./enemy-helpers.ts";
import { FIELD, TICK_SECONDS } from "./field.ts";
import type { RoachKing } from "./state.ts";

/**
 * The ways of the Cockroach King (`roachking.ts`): the curve of his antenna while it sweeps, the run of his body from edge
 * to edge, and the curve of his flight. The view and the bot use them too.
 */

/** The points of an antenna from its root to its tip. */
const JOINTS = 14;

/** The place on his body where the antennas begin: the front of his head. */
export function feelerRoot(boss: RoachKing): Point {
  const far = BOSS.ends.reach + 22;
  return { x: boss.x + boss.aimX * far, y: boss.y + boss.aimY * far };
}

/**
 * The angle of the sweep: from straight to the side (0) to the middle and a little over it. `part` is the part of the sweep
 * that is over. In phase 3, the sweep goes the other way: from the middle to the side.
 */
function sweepAngle(boss: RoachKing, part: number): number {
  const inwards = boss.phase < 3 ? part : 1 - part;
  return 0.1 - (Math.PI / 2 + 0.1 + BOSS.whip.over) * inwards;
}

/** The part of the sweep that is over. It starts slowly and gets fast, as a whip. */
export function sweepPart(boss: RoachKing): number {
  if (boss.state !== "whipping") return 0;
  const part = clamp(boss.stateTicks / ticksOf(BOSS.whip.sweepSeconds), 0, 1);
  return part ** 1.6;
}

/**
 * A long antenna as a curve: it starts at `root` in the direction `angle`, and each next piece turns by a part of `bend`
 * radians in all. `side` -1 is its mirror image.
 */
export function feelerCurve(
  root: Point,
  angle: number,
  bend: number,
  length: number,
  side: number,
): Point[] {
  const points: Point[] = [{ x: root.x, y: root.y }];
  let { x, y } = root;
  for (let joint = 1; joint < JOINTS; joint++) {
    const part = joint / (JOINTS - 1);
    const at = angle + bend * part * part;
    x += (Math.cos(at) * side * length) / (JOINTS - 1);
    y += (Math.sin(at) * length) / (JOINTS - 1);
    points.push({ x, y });
  }
  return points;
}

/** The antenna that sweeps now. The tip comes after the root: it bends back to where it came from. */
export function whipCurve(boss: RoachKing): Point[] {
  const part = sweepPart(boss);
  const back = (boss.phase < 3 ? 1 : -1) * (0.12 + 0.5 * Math.sin(Math.PI * part));
  const angle = sweepAngle(boss, part);
  return feelerCurve(feelerRoot(boss), angle, back, BOSS.whip.length, boss.side);
}

/** The farthest that the middle of his body comes to the edges. */
const SIDE = FIELD.width / 2 - BOSS.charge.edge;
const TOP = FIELD.height / 2 - BOSS.charge.edge;

/** After its first bounce, the body runs at least this much to the side (a part of its way). */
const LEAST_SIDE = 0.42;

/**
 * The run of his body without a head: from its place through the place `through`, on to the edge, and `ways` times in all. It
 * bounces off the edges as a ball. If it ends low in the field, one more way goes back up: Seven gets his room back.
 */
export function chargePath(from: Point, through: Point, ways: number): Point[] {
  let dx = through.x - from.x;
  let dy = through.y - from.y;
  const long = Math.hypot(dx, dy);
  if (long < 1) [dx, dy] = [0, -1];
  else [dx, dy] = [dx / long, dy / long];
  let at: Point = { x: clamp(from.x, -SIDE, SIDE), y: clamp(from.y, -TOP, TOP) };
  const path: Point[] = [];
  for (let way = 0; way < ways; way++) {
    // It never bounces straight up and down on one line: it looks for a way to the side that has more room.
    if (way > 0 && Math.abs(dx) < LEAST_SIDE) {
      dx = LEAST_SIDE * (at.x > 0 ? -1 : 1);
      dy = Math.sign(dy) * Math.sqrt(1 - dx * dx);
    }
    // At an edge already, it turns to the field.
    if (Math.abs(at.x) >= SIDE - 1 && dx * at.x > 0) dx = -dx;
    if (Math.abs(at.y) >= TOP - 1 && dy * at.y > 0) dy = -dy;
    const toX = Math.abs(dx) < 1e-6 ? Infinity : (Math.sign(dx) * SIDE - at.x) / dx;
    const toY = Math.abs(dy) < 1e-6 ? Infinity : (Math.sign(dy) * TOP - at.y) / dy;
    const far = Math.min(toX, toY);
    at = { x: at.x + dx * far, y: at.y + dy * far };
    path.push(at);
  }
  if (at.y < BOSS.charge.backY - 120)
    path.push({ x: clamp(at.x * 0.5, -380, 380), y: BOSS.charge.backY });
  return path;
}

/** Moves him along his path with this speed. Returns true when he is at a corner: `leg` is the next one then. */
export function followPath(boss: RoachKing, speed: number): boolean {
  const next = boss.path[boss.leg];
  if (next === undefined) return true;
  const dx = next.x - boss.x;
  const dy = next.y - boss.y;
  const far = Math.hypot(dx, dy);
  const step = speed * TICK_SECONDS;
  if (far > step) {
    boss.x += (dx / far) * step;
    boss.y += (dy / far) * step;
    return false;
  }
  boss.x = next.x;
  boss.y = next.y;
  boss.leg += 1;
  return true;
}

/** A soft curve through four points: the place between `b` and `c` at `part`. */
function between(a: number, b: number, c: number, d: number, part: number): number {
  const second = part * part;
  const third = second * part;
  return (
    0.5 *
    (2 * b +
      (c - a) * part +
      (2 * a - 5 * b + 4 * c - d) * second +
      (3 * b - a - 3 * c + d) * third)
  );
}

/**
 * The place of his flight `seconds` after its start, on the soft curve through its corners (`path`). He staggers: the curve
 * has small waves. At its end he stays at the last corner.
 */
export function flutterAt(boss: RoachKing, seconds: number): Point {
  const { path } = boss;
  const time = clamp(seconds / BOSS.flutter.cornerSeconds, 0, path.length - 1);
  const corner = Math.min(Math.floor(time), Math.max(path.length - 2, 0));
  const part = time - corner;
  const at = (index: number): Point => path[clamp(index, 0, path.length - 1)] ?? boss;
  const [a, b, c, d] = [at(corner - 1), at(corner), at(corner + 1), at(corner + 2)];
  // The waves start and end softly: no jump at the start and at the crash.
  const calm = smooth(Math.min(time * 2, 1)) * smooth(Math.min((path.length - 1 - time) * 2, 1));
  return {
    x: between(a.x, b.x, c.x, d.x, part) + Math.sin(seconds * 13) * 13 * calm,
    y: between(a.y, b.y, c.y, d.y, part) + Math.cos(seconds * 9.3) * 11 * calm,
  };
}

/** The length of his flight in seconds. */
export function flutterSeconds(boss: RoachKing): number {
  return Math.max(boss.path.length - 1, 0) * BOSS.flutter.cornerSeconds;
}

/**
 * The place of his shadow in the warning and in his flight: it flies before him, on the same curve. Null when he does not
 * fly. `part` grows in the warning from 0 to 1.
 */
export function flutterShadow(boss: RoachKing): (Point & { part: number }) | null {
  const { spreadSeconds, ahead } = BOSS.flutter;
  const seconds = boss.stateTicks * TICK_SECONDS;
  if (boss.state === "spreading") {
    const early = Math.max(seconds - (spreadSeconds - ahead), 0);
    return { ...flutterAt(boss, early), part: clamp(seconds / spreadSeconds, 0, 1) };
  }
  if (boss.state !== "fluttering") return null;
  return { ...flutterAt(boss, seconds + ahead), part: 1 };
}
