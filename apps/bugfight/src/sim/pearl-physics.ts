import { PEARL } from "../content/pearl.ts";
import { clamp } from "./curves.ts";
import type { Point } from "./enemy-helpers.ts";
import { FIELD } from "./field.ts";

// The physics of the water pearl (`pearl.ts`): pure calculations with no state of the game. Each thing that the pearl hits
// is a box with round corners (or a circle). Thus each touch has a clear direction, and the pearl never sticks to a
// corner. In one tick, the pearl flies at most 8 units: it never jumps through a plant. Only Seven can move far in one tick
// (a fast mouse): for him, `touchOnWay()` looks at the whole way.

/** A box with round corners around its middle. */
export type RoundBox = Point & { halfX: number; halfY: number; round: number };

/** A touch: how deep the pearl is in the thing, and the direction out of it (a vector of length 1). */
export type Touch = { depth: number; out: Point };

/** The pearl flies between these edges. The bottom is open. */
export const EDGE = {
  side: FIELD.width / 2 - PEARL.ball.radius,
  top: FIELD.height / 2 - PEARL.ball.radius,
  bottom: -FIELD.height / 2 - PEARL.ball.radius,
};

/** The touch of a circle at `at` with a box, or null. */
export function touchOf(at: Point, radius: number, box: RoundBox): Touch | null {
  const dx = at.x - box.x;
  const dy = at.y - box.y;
  const outX = dx - clamp(dx, -box.halfX, box.halfX);
  const outY = dy - clamp(dy, -box.halfY, box.halfY);
  const far = Math.hypot(outX, outY);
  const depth = radius + box.round - far;
  if (depth <= 0) return null;
  // Right in the middle of a box, the way up is as good as each other one.
  return { depth, out: far < 0.001 ? { x: 0, y: 1 } : { x: outX / far, y: outY / far } };
}

/**
 * The first touch of a circle with a box while both move: from the place `from` of the circle and `boxFrom` of the box to
 * their places now. Null: they do not touch on the whole way.
 */
export function touchOnWay(
  from: Point,
  to: Point,
  radius: number,
  box: RoundBox,
  boxFrom: Point,
): Touch | null {
  // The way of the circle, seen from the box.
  const startX = from.x - boxFrom.x;
  const startY = from.y - boxFrom.y;
  const wayX = to.x - box.x - startX;
  const wayY = to.y - box.y - startY;
  const steps = Math.max(Math.ceil(Math.hypot(wayX, wayY) / 10), 1);
  for (let step = 1; step <= steps; step++) {
    const part = step / steps;
    const at = { x: box.x + startX + wayX * part, y: box.y + startY + wayY * part };
    const touch = touchOf(at, radius, box);
    if (touch !== null) return touch;
  }
  return null;
}

/** The speed after a bounce off a thing with the direction `out`. A pearl that already flies away keeps its speed. */
export function bounced(speed: Point, out: Point): Point {
  const into = speed.x * out.x + speed.y * out.y;
  if (into >= 0) return speed;
  return { x: speed.x - 2 * into * out.x, y: speed.y - 2 * into * out.y };
}

/**
 * The same direction, but never too flat: at least `PEARL.ball.steep` of the speed goes up or down. A flat pearl would
 * fly from side to side for a long time, and the player could do nothing.
 */
export function steepened(speed: Point): Point {
  const all = Math.hypot(speed.x, speed.y);
  const least = all * PEARL.ball.steep;
  if (all === 0 || Math.abs(speed.y) >= least) return speed;
  const up = speed.y > 0 ? 1 : -1;
  return { x: Math.sign(speed.x) * Math.sqrt(all * all - least * least), y: up * least };
}

/** The speed turned by `angle` (radians). */
export function turned({ x, y }: Point, angle: number): Point {
  const cos = Math.cos(angle);
  const sin = Math.sin(angle);
  return { x: x * cos - y * sin, y: x * sin + y * cos };
}

/**
 * The speed after a touch of the back of Seven: the farther out, the flatter it flies (the rule of the old games).
 * `offset`: the place of the touch, from -1 (his left edge) over 0 to 1. A little of the old way stays: thus a touch right
 * in the middle does not end in a way straight up and down.
 */
export function offBack(offset: number, old: Point, speed: number): Point {
  const before = Math.atan2(old.x, Math.max(Math.abs(old.y), 1));
  const angle = clamp(offset * PEARL.flat + before * 0.16, -PEARL.flat, PEARL.flat);
  return { x: Math.sin(angle) * speed, y: Math.cos(angle) * speed };
}

/**
 * Where a pearl that falls is at the height `y`: it bounces off the side edges on its way, and the plants do not count.
 * Null: it flies up, or it is already lower.
 */
export function landingAt(
  { x, y: from, speedX, speedY }: Point & { speedX: number; speedY: number },
  y: number,
): { x: number; seconds: number } | null {
  if (speedY >= 0 || from < y) return null;
  const seconds = (from - y) / -speedY;
  // The side edges are mirrors: the way is folded into the field.
  const wide = 2 * EDGE.side;
  const along = (((x + EDGE.side + speedX * seconds) % (2 * wide)) + 2 * wide) % (2 * wide);
  return { x: (along > wide ? 2 * wide - along : along) - EDGE.side, seconds };
}
