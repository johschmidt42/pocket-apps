import { IRON_WOODLOUSE as BOSS } from "../content/ironwoodlouse.ts";
import { smooth } from "./curves.ts";
import type { Point } from "./enemy-helpers.ts";
import { FIELD, TICK_SECONDS } from "./field.ts";

// The ways of the Iron Woodlouse as a ball: its roll that bounces off the walls, its curve home, and the way of its glowing
// wheel. The boss (`ironwoodlouse.ts`) and the bot (`bot-ironwoodlouse.ts`) use the same ways. See `IRON_WOODLOUSE`.

/** The middle of its ball stays in this box: the walls are the edges of the field. */
const WALL = { x: FIELD.width / 2 - BOSS.radius, y: FIELD.height / 2 - BOSS.radius };

/** A ball that rolls. */
export type Ball = Point & { speedX: number; speedY: number };

/** It rolls for a time. At a wall it bounces off, as a ball of billiards. Returns true if it did. */
export function rollOn(ball: Ball, seconds: number): boolean {
  ball.x += ball.speedX * seconds;
  ball.y += ball.speedY * seconds;
  const offX = Math.abs(ball.x) > WALL.x && ball.x * ball.speedX > 0;
  const offY = Math.abs(ball.y) > WALL.y && ball.y * ball.speedY > 0;
  if (offX) {
    ball.x = Math.sign(ball.x) * WALL.x;
    ball.speedX *= -1;
  }
  if (offY) {
    ball.y = Math.sign(ball.y) * WALL.y;
    ball.speedY *= -1;
  }
  return offX || offY;
}

/** The direction (a unit vector) from a point to another one. */
export function directionTo(from: Point, to: Point): Point {
  const way = Math.hypot(to.x - from.x, to.y - from.y);
  return way < 1 ? { x: 0, y: -1 } : { x: (to.x - from.x) / way, y: (to.y - from.y) / way };
}

/** The direction in which it hits the point `to` after one bounce off a side wall: to the mirror image of the point. */
export function bankTo(from: Point, to: Point): Point {
  // The wall that is nearer to the way: the corner between the two is wide enough to see it.
  const side = from.x + to.x >= 0 ? 1 : -1;
  return directionTo(from, { x: 2 * side * WALL.x - to.x, y: to.y });
}

/** Its way home after the last bounce: a curve that starts with its speed and ends on its line. `part` goes from 0 to 1. */
export function homeWay(from: Ball, to: Point, part: number): Point {
  const t = Math.min(part, 1);
  const pull = BOSS.roll.homeSeconds * 0.6 * t * (1 - t) ** 2;
  const near = smooth(t);
  return {
    x: from.x + (to.x - from.x) * near + from.speedX * pull,
    y: from.y + (to.y - from.y) * near + from.speedY * pull,
  };
}

const { wide, high, inner, laps, speed, slow } = BOSS.wheel;

/** The place of its wheel after `lap` turns from the angle `start`, to the side `side` (1: against the clock). */
export function wheelPlace(start: number, lap: number, side: number): Point {
  const angle = start + side * lap * 2 * Math.PI;
  // It spirals into the middle and out again.
  const part = 1 - (1 - inner) * Math.sin((Math.PI * Math.min(lap, laps)) / laps) ** 2;
  return { x: Math.cos(angle) * wide * part, y: Math.sin(angle) * high * part };
}

/** True at the two ends of its way, left and right: there it brakes and opens. */
export function brakesAt(start: number, lap: number, side: number): boolean {
  return Math.abs(Math.cos(start + side * lap * 2 * Math.PI)) > 0.86;
}

/** How far it turns in one tick (in laps): slower at the two ends. */
export function wheelStep(start: number, lap: number, side: number): number {
  const ahead = wheelPlace(start, lap + 0.004, side);
  const here = wheelPlace(start, lap, side);
  const length = Math.hypot(ahead.x - here.x, ahead.y - here.y) / 0.004;
  const now = speed * (brakesAt(start, lap, side) ? slow : 1);
  return (now * TICK_SECONDS) / Math.max(length, 1);
}

/** The angle on the way of the wheel that is over its place now. */
export function wheelStart(x: number): number {
  return Math.acos(Math.min(Math.max(x / wide, -0.8), 0.8));
}
