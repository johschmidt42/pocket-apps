import { isFeedingDone } from "./feeding.ts";
import { bodyOf } from "../content/enemies.ts";
import { FLYTRAP } from "../content/flytraps.ts";
import type { Point } from "./enemy-helpers.ts";
import { FIELD } from "./field.ts";
import { bodyOfTrap, isPrey, isReady, preyAt, stoneBite } from "./flytraps.ts";
import { distanceOf } from "./geometry.ts";
import { PLAYER_HIT_RADIUS, type Enemy, type Flytrap, type GameState } from "./state.ts";

// What the bot does with the Venus flytraps of the greenhouse (chapter 6): it shoots an open trap when enemies are in its
// jaws, and it keeps out of the bite of a trap that warns.

/** The bot shoots a trap from at least this far under its head: else the stones fly past it. */
const UNDER = 70;
/** It keeps this far from the edge of the field. */
const EDGE = 60;
/** It fires when its gun is this near under the head. */
const AIMED = 22;
/** It keeps this much more than the bite of a trap from its mark. */
const BITE_MARGIN = 55;
/** It keeps this much more than the touch of an open head from it: a touch sets the trap off. */
const TOUCH_MARGIN = 14;

/** The enemies that a snap of the trap would catch now. */
function catchOf(state: GameState, trap: Flytrap): number {
  return worth(preyAt(state, trap, stoneBite(state, trap)));
}

/** A tough enemy in the jaws is worth as much as two small ones. */
function worth(prey: Enemy[]): number {
  return prey.reduce(
    (sum, { kind }) => sum + (bodyOf(kind).hitPoints > FLYTRAP.swallowHitPoints ? 2 : 1),
    0,
  );
}

/**
 * The head of the trap that is worth a shot now, or null: an open one over the bot, with at least `least` enemies in its
 * jaws. The one with the most comes first.
 */
export function trapToShoot(state: GameState, least: number): Point | null {
  const { player } = state;
  let best: Point | null = null;
  let most = least - 1;
  for (const trap of state.flytraps) {
    if (!isReady(trap) || trap.headY < player.y + UNDER) continue;
    const count = catchOf(state, trap);
    if (count <= most) continue;
    most = count;
    best = { x: trap.headX, y: trap.headY };
  }
  if (best === null) return null;
  const side = FIELD.width / 2 - EDGE;
  return { x: Math.min(Math.max(best.x, -side), side), y: best.y };
}

/** The bot holds its fire in "Feeding Time" while no enemy is nearer than this: the traps must get the swarm. */
const DEFEND = 170;

/** With this many prey or fewer in the field, the bot hunts them and does not wait at a trap. */
const LAST_FEW = 2;

/**
 * In "Feeding Time", while no trap has enough prey: the head of the ready trap that is nearest to the middle of the
 * swarm. The bot waits under it and holds its fire, so that the swarm comes to the trap. Null in other levels, when no
 * trap is ready, and when an enemy comes too near.
 */
export function trapToWait(state: GameState): Point | null {
  if (state.wave.feeding === undefined) return null;
  const prey = state.enemies.filter(isPrey);
  // After the goal, and for the last few of a swarm, it hunts: a single fungus gnat rises near Seven and never comes to a trap.
  if (isFeedingDone(state) || prey.length <= LAST_FEW) return null;
  if (prey.some((enemy) => distanceOf(enemy, state.player) < DEFEND)) return null;
  const middle = {
    x: prey.reduce((sum, { x }) => sum + x, 0) / prey.length,
    y: prey.reduce((sum, { y }) => sum + y, 0) / prey.length,
  };
  let best: Point | null = null;
  let least = Infinity;
  for (const trap of state.flytraps) {
    if (!isReady(trap) || trap.headY < state.player.y + UNDER) continue;
    const far = distanceOf(middle, { x: trap.headX, y: trap.headY });
    if (far >= least) continue;
    least = far;
    best = { x: trap.headX, y: trap.headY };
  }
  return best;
}

/** True if the gun of the bot is under this head. */
export function isUnderHead(state: GameState, head: Point): boolean {
  return Math.abs(state.player.x - head.x) < AIMED;
}

/** What the bot keeps away from at this trap now: the mark of its bite, or its open head. Null if the trap is harmless. */
function dangerOf(trap: Flytrap): { at: Point; keep: number } | null {
  const head = { x: trap.headX, y: trap.headY };
  const { hitRadius, jawRadius } = bodyOfTrap(trap);
  if (trap.phase === "open") {
    return isReady(trap) ? { at: head, keep: hitRadius + PLAYER_HIT_RADIUS + TOUCH_MARGIN } : null;
  }
  const bites = trap.phase === "warning" || (trap.phase === "snapping" && trap.impatient);
  return bites ? { at: trap.aim ?? head, keep: jawRadius + BITE_MARGIN } : null;
}

/** A place out of the bites of the traps that warn now and off the open heads, near the place that the bot wants. */
export function outOfBites(state: GameState, want: Point): Point {
  let at = want;
  for (const trap of state.flytraps) {
    const danger = dangerOf(trap);
    if (danger === null) continue;
    const { at: aim, keep } = danger;
    for (const from of [state.player, at]) {
      const far = distanceOf(from, aim);
      if (far >= keep) continue;
      // Straight away from the mark, to the middle of the field if the bot is on it.
      const away =
        far < 1
          ? { x: -Math.sign(aim.x) || 1, y: -0.4 }
          : { x: (from.x - aim.x) / far, y: (from.y - aim.y) / far };
      at = { x: aim.x + away.x * (keep + 20), y: aim.y + away.y * (keep + 20) };
    }
  }
  const most = { x: FIELD.width / 2 - EDGE, y: FIELD.height / 2 - EDGE };
  return {
    x: Math.min(Math.max(at.x, -most.x), most.x),
    y: Math.min(Math.max(at.y, -most.y), most.y),
  };
}
