import { MANTIS as BOSS } from "../content/mantis.ts";
import { clamp } from "./curves.ts";
import { ticksOf, type Circle, type Point } from "./enemy-helpers.ts";
import { TICK_SECONDS } from "./field.ts";
import type { GameState, Mantis, MantisLane } from "./state.ts";

// The body of the praying mantis and the lanes of her strikes (`mantis.ts`): the circles of her body, of her arms when they
// are out, and the lane that a strike takes. The sim, the bot and the view read them.

const { strike: STRIKE, body: BODY } = BOSS;

/** The praying mantis of the fight, if there is one. */
export function mantisOf(state: GameState): Mantis | undefined {
  return state.enemies.find((enemy): enemy is Mantis => enemy.kind === "mantis");
}

/** The front of her head: her lanes start there. */
export function headOf(boss: Mantis): Point {
  const ahead = BODY[0]?.along ?? 0;
  return { x: boss.x + boss.aimX * ahead, y: boss.y + boss.aimY * ahead };
}

/** The circles of her body, from her head to the tip of her back part. */
export function bodyCircles(boss: Mantis): Circle[] {
  return BODY.map(({ along, radius }) => ({
    x: boss.x + boss.aimX * along,
    y: boss.y + boss.aimY * along,
    radius,
  }));
}

/** The distance between two circles of her arms. */
const ARM_STEP = 38;

/** The circles of her two arms from her head to their tips, as far as they are out now (`reach`). */
export function armCircles(boss: Mantis): Circle[] {
  const length = STRIKE.reach * boss.reach;
  if (length < ARM_STEP) return [];
  const head = headOf(boss);
  const count = Math.floor(length / ARM_STEP);
  return Array.from({ length: count }, (_, index) => {
    const along = (index + 1) * ARM_STEP;
    return { x: head.x + boss.aimX * along, y: head.y + boss.aimY * along, radius: STRIKE.width };
  });
}

/** True in the states in which her arms hurt: while they go out, and a moment after. */
export function armsHurt(boss: Mantis): boolean {
  return (
    boss.state === "striking" && boss.stateTicks <= ticksOf(STRIKE.outSeconds + STRIKE.holdSeconds)
  );
}

/**
 * The lane of a strike from her place now to a point: from the front of her head, in the direction of the point, as far
 * as the point and `over` beyond it, but never farther than her arms and her lunge reach. Her middle stays over `lowest`.
 */
export function laneTo(boss: Mantis, to: Point): MantisLane {
  const start = headOf(boss);
  const far = Math.hypot(to.x - start.x, to.y - start.y);
  const aim =
    far < 1
      ? { x: boss.aimX, y: boss.aimY }
      : { x: (to.x - start.x) / far, y: (to.y - start.y) / far };
  return laneAlong(boss, aim, far + STRIKE.over);
}

/** A lane in the direction `aim`, `wanted` long, as far as her reach lets it go. */
export function laneAlong(boss: Mantis, aim: Point, wanted: number): MantisLane {
  const start = headOf(boss);
  // Her middle is behind her head: it stops over `lowest`.
  const down = aim.y < -0.05 ? (boss.y - STRIKE.lowest) / -aim.y : Infinity;
  const lunge = clamp(wanted - STRIKE.reach, 0, Math.min(STRIKE.lunge, Math.max(down, 0)));
  return { ...start, aimX: aim.x, aimY: aim.y, length: lunge + STRIKE.reach };
}

/** How far her body lunges in the strike of a lane. */
export function lungeOf(lane: MantisLane): number {
  return Math.max(lane.length - STRIKE.reach, 0);
}

/** The danger of the lane: true if a circle of this radius at this place is in it. */
export function inLane(lane: MantisLane, at: Point, radius: number): boolean {
  const dx = at.x - lane.x;
  const dy = at.y - lane.y;
  const along = dx * lane.aimX + dy * lane.aimY;
  const across = Math.abs(dx * lane.aimY - dy * lane.aimX);
  return along > -radius && along < lane.length + radius && across < STRIKE.width + radius;
}

/** The seconds until her strike starts: the rest of her warning. Null when no strike comes now. */
export function strikeIn(boss: Mantis): number | null {
  if (boss.lane === null) return null;
  if (boss.state === "cocking") {
    const seconds = BOSS.phases[boss.phase].cockSeconds;
    return Math.max(seconds - boss.stateTicks * TICK_SECONDS, 0);
  }
  return armsHurt(boss) ? 0 : null;
}

/** The parts of her body that hurt Seven: her body, and her arms while they strike. */
export function mantisBodies(boss: Mantis): Circle[] {
  return armsHurt(boss) ? [...bodyCircles(boss), ...armCircles(boss)] : bodyCircles(boss);
}

/** The parts of her body that a weapon hits: her body, and her arms while they are out. */
export function mantisTargets(boss: Mantis): Circle[] {
  return boss.reach > 0.3 ? [...bodyCircles(boss), ...armCircles(boss)] : bodyCircles(boss);
}

/** The line of her strike while it comes or runs: the bot gets out of it. Null at other times. */
export function mantisLine(boss: Mantis) {
  const { lane } = boss;
  if (lane === null || (boss.state !== "cocking" && boss.state !== "striking")) return null;
  return { x: lane.x, y: lane.y, aimX: lane.aimX, aimY: lane.aimY };
}
