import type { Point } from "./enemy-helpers.ts";
import type { Drop, GameState } from "./state.ts";
import { PLAYER_HIT_RADIUS } from "./state.ts";

// How the bot finds a safe place among many things that move: it looks at places over the whole width, flies to each one in
// its thoughts, and adds up what would hurt it on the way and there.

const STEP = 25;
const EDGE = 55;
/** The room that the bot wants around a drop. */
const DROP_ROOM = 20;

/** True if a drop would hit the bot at this place in `seconds`, or fly by near it. */
export function isDropAt(drops: readonly Drop[], { x, y }: Point, seconds: number): boolean {
  return drops.some((drop) => {
    const far = drop.radius + PLAYER_HIT_RADIUS + DROP_ROOM;
    return (
      Math.abs(drop.x + drop.speedX * seconds - x) < far &&
      Math.abs(drop.y + drop.speedY * seconds - y) < far
    );
  });
}

/**
 * The best place at the height `y`. `danger`: how much it hurts to be at a place in so many seconds. `cost`: how far a place
 * is from what the bot wants; danger always counts more.
 */
export function safestPlace(
  { player, field }: GameState,
  plan: {
    y: number;
    speed: number;
    ahead: number;
    danger: (at: Point, seconds: number) => number;
    cost: (x: number) => number;
  },
): Point {
  const { y, speed, ahead } = plan;
  let best = { x: player.x, y };
  let least = Infinity;
  const look = (x: number) => {
    const far = Math.hypot(x - player.x, y - player.y);
    let sum = plan.cost(x);
    for (let seconds = 0; seconds <= ahead && sum < least; seconds += 0.1) {
      const part = far <= speed * seconds ? 1 : (speed * seconds) / far;
      const at = {
        x: player.x + (x - player.x) * part,
        y: player.y + (y - player.y) * part,
      };
      // What comes sooner counts more: the bot can still get out of the way of the rest.
      sum += plan.danger(at, seconds) * 1000 * (1.3 - seconds / ahead);
    }
    if (sum >= least) return;
    least = sum;
    best = { x, y };
  };
  look(player.x);
  for (let x = field.left + EDGE; x <= field.right - EDGE; x += STEP) look(x);
  return best;
}
