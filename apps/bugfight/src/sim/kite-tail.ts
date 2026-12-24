import { KITE } from "../content/kite.ts";
import { clamp } from "./curves.ts";
import type { Point } from "./enemy-helpers.ts";
import { TICK_SECONDS } from "./field.ts";
import type { Kite, TailKnot } from "./state.ts";

// The tail of the paper kite: a chain of knots with their own weight. The first knot hangs on the kite, the wind streams the
// others down, and each piece keeps its length. Thus a turn of the kite runs down the tail and gets faster: a whip.

const { tail: TAIL, whip: WHIP } = KITE;
/** So many times in a tick, all pieces get their length back. More makes the tail stiffer. */
const ROUNDS = 7;

/** The knots of a tail with this many bows. A short piece stays without any bow. */
export const knotsOf = (bows: number): number => bows * TAIL.perBow + TAIL.tip + 1;
/** The number of the knot at which a bow sits. */
export const knotOfBow = (bow: number): number => (bow + 1) * TAIL.perBow;

/** The lower corner of the kite: the tail hangs there. */
export function cornerOf({ x, y, turn }: Pick<Kite, "x" | "y" | "turn">): Point {
  const { high } = KITE.half;
  return { x: x + Math.sin(turn) * high, y: y - Math.cos(turn) * high };
}

/** A whole tail that hangs down from this place. */
export function firstTail(at: Point): TailKnot[] {
  return Array.from({ length: knotsOf(TAIL.bows) }, (_, index) => {
    const y = at.y - index * TAIL.piece;
    return { x: at.x, y, prevX: at.x, prevY: y };
  });
}

export function speedOfKnot({ x, y, prevX, prevY }: TailKnot): number {
  return Math.hypot(x - prevX, y - prevY) / TICK_SECONDS;
}

/** How hard a piece with this speed hits, from 0 to 1. */
export function whipForce(speed: number): number {
  return clamp((speed - WHIP.from) / (WHIP.to - WHIP.from), 0, 1);
}

/** The tail for one tick. `blows`: the wind to the side. `seconds`: the time of the level, for the small waves. */
export function moveTail(kite: Kite, blows: number, seconds: number): void {
  const corner = cornerOf(kite);
  const { wind, drag, piece } = TAIL;
  const keep = Math.exp(-drag * TICK_SECONDS);
  kite.tail.forEach((knot, index) => {
    if (index === 0) {
      Object.assign(knot, { prevX: knot.x, prevY: knot.y, ...corner });
      return;
    }
    const wayX = (knot.x - knot.prevX) * keep;
    const wayY = (knot.y - knot.prevY) * keep;
    knot.prevX = knot.x;
    knot.prevY = knot.y;
    // The wind flutters: a small wave runs down the tail.
    const flutter = Math.sin(seconds * 4.1 - index * 0.5) * 320 + blows * 0.55;
    knot.x += wayX + flutter * TICK_SECONDS * TICK_SECONDS;
    knot.y += wayY - wind * TICK_SECONDS * TICK_SECONDS;
  });
  for (let round = 0; round < ROUNDS; round++)
    kite.tail.forEach((knot, index) => {
      const before = kite.tail[index - 1];
      if (before === undefined) return;
      const dx = knot.x - before.x;
      const dy = knot.y - before.y;
      const far = Math.hypot(dx, dy) || 1;
      const over = (far - piece) / far;
      // The first knot is on the kite: only the next one gives way.
      const own = index === 1 ? 1 : 0.5;
      knot.x -= dx * over * own;
      knot.y -= dy * over * own;
      if (index === 1) return;
      before.x += dx * over * 0.5;
      before.y += dy * over * 0.5;
    });
}
