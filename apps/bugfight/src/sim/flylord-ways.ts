import { FLYLORD as BOSS } from "../content/flylord.ts";
import { clamp } from "./curves.ts";
import type { Point } from "./enemy-helpers.ts";
import { FIELD, TICK_SECONDS } from "./field.ts";
import { random } from "./random.ts";
import type { Flylord, GameState } from "./state.ts";

/**
 * The ways of the Lord of the Flies (`flylord.ts`): the way of his roll from wall to wall, and the zigzag of his dash.
 * Each one is a list of corners. The whole way shows before he moves.
 */

/** His roll ends this far from the middle of his line. */
const ROLL_HOME = 250;
/** A corner of his dash is at most this far to the side. */
const DASH_SIDE = FIELD.width / 2 - 90;

/** The x of a wall for a body with this radius: it touches the side of the field there. */
export function wallOf(radius: number): number {
  return FIELD.width / 2 - radius;
}

/**
 * The way of his roll: down to the wall far from Seven, and from there across the field, past the place of Seven, from
 * wall to wall. From the last wall, he rolls back up to his line (`top`).
 */
export function rollWay(
  state: GameState,
  boss: Flylord,
  walls: number,
  radius: number,
  top: number,
): Point[] {
  const { spread, steep, lowest, highest } = BOSS.roll;
  const { player } = state;
  const wall = wallOf(radius);
  const first = player.x > boss.x || (player.x === boss.x && player.x <= 0) ? -1 : 1;
  const way: Point[] = [];
  let from = { x: first * wall, y: 0 };
  for (let number = 0; number < walls; number++) {
    const side = first * (number % 2 === 0 ? 1 : -1);
    // It passes the column of Seven a little over or under him.
    const past = player.y + (random(state) * 2 - 1) * spread;
    const slope = random(state) < 0.5 ? -1 : 1;
    if (number === 0) {
      from = { x: side * wall, y: clamp(past + slope * steep, lowest, highest) };
    } else {
      const part = clamp((player.x - from.x) / (side * wall - from.x), 0.3, 1);
      from = { x: side * wall, y: clamp(from.y + (past - from.y) / part, lowest, highest) };
    }
    way.push(from);
  }
  return [...way, { x: -Math.sign(from.x) * ROLL_HOME, y: top }];
}

/** The point behind Seven on the line from `from` through him: `beyond` past him, in the field. */
function pastSeven(state: GameState, from: Point): Point {
  const { beyond, lowest, highest } = BOSS.dash;
  const { x, y } = state.player;
  const far = Math.max(Math.hypot(x - from.x, y - from.y), 1);
  return {
    x: clamp(x + ((x - from.x) / far) * beyond, -DASH_SIDE, DASH_SIDE),
    y: clamp(y + ((y - from.y) / far) * beyond, lowest, highest),
  };
}

/**
 * The zigzag of his dash: the first way of it goes through the place of Seven, and each third one after it too. The
 * other corners are far to the other side. The last way goes back up to his line (`top`).
 */
export function dashWay(state: GameState, boss: Point, corners: number, top: number): Point[] {
  const { across, lowest, highest } = BOSS.dash;
  const way: Point[] = [];
  let from: Point = { x: boss.x, y: boss.y };
  for (let number = 0; number < corners; number++) {
    if (number % 3 === 0) {
      from = pastSeven(state, from);
    } else {
      // To the side that has more room.
      const side = from.x > 0 ? -1 : 1;
      const x = from.x + side * (across + random(state) * (DASH_SIDE + Math.abs(from.x) - across));
      // By turns high and low: the zigzag has sharp corners.
      const part = number % 2 === 0 ? 0.5 * random(state) : 0.5 + 0.5 * random(state);
      from = { x, y: lowest + (highest - lowest) * part };
    }
    way.push(from);
  }
  return [...way, { x: clamp(from.x * 0.5, -ROLL_HOME, ROLL_HOME), y: top }];
}

/** One tick on his way at `speed` (field units per second). Returns true when he is at the next corner of it. */
export function followWay(boss: Flylord, speed: number): boolean {
  const to = boss.path[boss.leg];
  if (to === undefined) return false;
  const step = speed * TICK_SECONDS;
  const dx = to.x - boss.x;
  const dy = to.y - boss.y;
  const far = Math.hypot(dx, dy);
  if (far <= step) {
    boss.x = to.x;
    boss.y = to.y;
    boss.leg += 1;
    return true;
  }
  boss.x += (dx / far) * step;
  boss.y += (dy / far) * step;
  return false;
}

/** True when he is at the end of his way. */
export function isWayOver(boss: Flylord): boolean {
  return boss.leg >= boss.path.length;
}

/** The ways that are still before him, from his place now: for the view and for the bot. */
export function waysLeft(boss: Flylord): { from: Point; to: Point }[] {
  let from: Point = { x: boss.x, y: boss.y };
  return boss.path.slice(boss.leg).map((to) => {
    const way = { from, to };
    from = to;
    return way;
  });
}
