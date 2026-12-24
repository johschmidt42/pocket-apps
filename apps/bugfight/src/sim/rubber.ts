import { isFriendShot } from "./friend-shots.ts";
import { TALISMAN } from "../content/talismans.ts";
import { isReachable, simOf } from "./enemy-kinds.ts";
import type { SimEvent } from "./events.ts";
import { random } from "./random.ts";
import type { GameState, Seed } from "./state.ts";

/**
 * The rubber ring (the talisman "rubber"): every third stone that hit nothing and reaches the top or a side of the field bounces
 * back one time, with a part of its damage. Its way back is random: straight back as from a mirror, or a little to the left or to
 * the right of it (the user, 2026-12-21). Straight back, a stone that flew straight up flies on its own way, where it
 * just met nobody. Thus it also turns a little to the nearest enemy.
 */

/** The smallest turn from one direction to another one, from -π to π. */
function turnBetween(from: number, to: number): number {
  return Math.atan2(Math.sin(to - from), Math.cos(to - from));
}

/** The direction to the nearest enemy near this direction, or the direction itself. Both are angles from straight up. */
function aimed(state: GameState, { x, y }: Seed, direction: number): number {
  const { turn, reach } = TALISMAN.rubber;
  let best = direction;
  let least = reach;
  for (const enemy of state.enemies) {
    if (!isReachable(enemy) || simOf(enemy.kind).solid?.(enemy) === true) continue;
    const distance = Math.hypot(enemy.x - x, enemy.y - y);
    const there = Math.atan2(enemy.x - x, enemy.y - y);
    if (distance >= least || Math.abs(turnBetween(direction, there)) > turn) continue;
    least = distance;
    best = there;
  }
  return best;
}

/** The ways back of a stone: to the left of a mirror bounce, straight back as from a mirror, or to its right. */
export const BOUNCE_WAYS = [-1, 0, 1] as const;

/** The way back for a random number from 0 to 1: each way has the same chance. */
export function bounceWayOf(roll: number): (typeof BOUNCE_WAYS)[number] {
  return BOUNCE_WAYS[Math.min(Math.floor(roll * BOUNCE_WAYS.length), BOUNCE_WAYS.length - 1)] ?? 0;
}

/** True if the stone is at the edge of the field and the ring can send it back: it was not there yet and hit nothing. */
function canBounce(state: GameState, seed: Seed): boolean {
  if (!state.player.talismans.includes("rubber") || isFriendShot(seed)) return false;
  const { top, right } = state.field;
  if (seed.y <= top && Math.abs(seed.x) <= right) return false;
  return seed.back === undefined && seed.kind !== "splinter" && seed.hit.length === 0;
}

/**
 * The direction, turned so that it goes away from the edges that the stone hit: a turn to the side must not send a
 * stone that came in flat back into a side, or up into the top.
 */
function awayFromEdges(direction: number, side: number, top: boolean): number {
  let away = direction;
  // Each angle is from straight up: its sine is the part to the right, its cosine the part up.
  if (side * Math.sin(away) > 0) away = -away;
  if (top && Math.cos(away) > 0) away = Math.PI - away;
  return away;
}

/** The ring counts a stone that missed at the edge of the field: every third one bounces back, the others fly on out of it. */
export function atEdge(state: GameState, seed: Seed, events: SimEvent[]): void {
  if (!canBounce(state, seed)) return;
  state.player.ringMisses += 1;
  seed.back = state.player.ringMisses % TALISMAN.rubber.every === 0;
  if (seed.back) bounceBack(state, seed, events);
}

/** The stone bounces off the edge of the field. */
function bounceBack(state: GameState, seed: Seed, events: SimEvent[]): void {
  const { right: wide, top: high } = state.field;
  /** The side that the stone hit: 1 for the right one, -1 for the left one, 0 for none. */
  const side = Math.abs(seed.x) > wide ? Math.sign(seed.x) : 0;
  const top = seed.y > high;
  const speedX = side !== 0 ? -seed.speedX : seed.speedX;
  const speedY = top ? -seed.speedY : seed.speedY;
  seed.x = Math.min(Math.max(seed.x, -wide), wide);
  seed.y = Math.min(seed.y, high);
  // The picture shows no jump from the place behind the edge.
  seed.prevX = seed.x;
  seed.prevY = seed.y;
  const way = bounceWayOf(random(state));
  const direction = awayFromEdges(
    aimed(state, seed, Math.atan2(speedX, speedY) + way * TALISMAN.rubber.side),
    side,
    top,
  );
  const speed = Math.hypot(speedX, speedY);
  seed.speedX = Math.sin(direction) * speed;
  seed.speedY = Math.cos(direction) * speed;
  seed.damage *= TALISMAN.rubber.damage;
  events.push({ type: "rubber-bounce", x: seed.x, y: seed.y });
}
