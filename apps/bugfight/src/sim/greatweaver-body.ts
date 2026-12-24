import { GREAT_WEAVER as BOSS } from "../content/greatweaver.ts";
import { isShielded } from "./boss.ts";
import { clamp, smooth } from "./curves.ts";
import { ticksOf, type Circle, type Point } from "./enemy-helpers.ts";
import { TICK_SECONDS } from "./field.ts";
import type { GameState, GreatWeaver, WeaverLane } from "./state.ts";

// The body of the Great Weaver (`greatweaver.ts`): the circles of her body and her claws, what hurts her, the lane of her rush
// and the place where she lands. The sim, the bot and the view read them.

const { climb: CLIMB, hang: HANG } = BOSS;

/** On her way home after a rush, she does not hurt for this time. */
const HOME_SECONDS = 0.7;
/** At the start of the next rush of her hunt, she turns for this time. */
const TURN_SECONDS = 0.35;

/** The point `along` her axis (more: to her head) and `across` it (more: to her right side in the figure). */
export function weaverPoint(
  { x, y, aimX, aimY }: Pick<GreatWeaver, "x" | "y" | "aimX" | "aimY">,
  along: number,
  across = 0,
): Point {
  return { x: x + aimX * along - aimY * across, y: y + aimY * along + aimX * across };
}

/** The circles of her body, from her head to the end of her back. */
export function weaverBody(boss: GreatWeaver): Circle[] {
  return BOSS.body.map(({ along, radius }) => ({ ...weaverPoint(boss, along), radius }));
}

/** True while she is near the camera: no weapon reaches her. */
export function isWeaverAloft(boss: GreatWeaver): boolean {
  return boss.air > 0.5;
}

/** True while nothing hurts her: in her entrance, in her cries and near the camera. */
export function isWeaverUntouchable(boss: GreatWeaver): boolean {
  return isShielded(boss) || isWeaverAloft(boss);
}

/** True in her weak moments: she hangs in a hole of her web, or she has no breath left. */
export function isWeaverWeak(boss: GreatWeaver): boolean {
  return boss.state === "hanging" || boss.state === "panting";
}

/**
 * After a rush she turns next to Seven: a leg or the end of her back sweeps over him. That does not hurt: he got out of her
 * lane, and he did all right.
 */
function isWeaverTurning(boss: GreatWeaver): boolean {
  return (
    boss.state === "braking" ||
    boss.state === "panting" ||
    (boss.state === "bracing" && boss.stateTicks < ticksOf(TURN_SECONDS)) ||
    (boss.state === "walking" && boss.next === null && boss.stateTicks < ticksOf(HOME_SECONDS))
  );
}

/** True while her body does not hurt Seven. */
export function isWeaverHarmless(boss: GreatWeaver): boolean {
  return (
    isWeaverUntouchable(boss) || boss.state === "hanging" || boss.air > 0.3 || isWeaverTurning(boss)
  );
}

/** The parts of her body that hurt Seven: her body, her claws in a rush, and the shock of a landing. */
export function greatWeaverBodies(boss: GreatWeaver): Circle[] {
  const body = weaverBody(boss);
  if (boss.state === "rushing") {
    const { along, across, radius } = BOSS.claws;
    return [
      ...body,
      ...[-1, 1].map((side) => ({ ...weaverPoint(boss, along, side * across), radius })),
    ];
  }
  if (boss.state === "landed" && boss.stateTicks <= 2)
    return [...body, { x: boss.x, y: boss.y, radius: CLIMB.radius }];
  return body;
}

/** The damage that she takes from a hit now. Her young on her back take a part of it. */
export function greatWeaverDamage(boss: GreatWeaver, damage: number): number {
  const { normal, young, tired, weak } = BOSS.damage;
  if (isWeaverUntouchable(boss)) return 0;
  if (boss.state === "hanging") return damage * weak;
  if (boss.state === "panting" || boss.state === "mending") return damage * tired;
  return damage * (youngOn(boss) > 0.5 ? young : normal);
}

/** How many of her young sit on her back, from 0 to 1. They come in phase 4. */
export function youngOn(boss: GreatWeaver): number {
  if (boss.phase < 4) return 0;
  return 1 - clamp(boss.youngTicks / ticksOf(0.8), 0, 1);
}

/** The length of her cry now, or null. */
export function greatWeaverCry(boss: GreatWeaver): number | null {
  if (boss.state === "roaring") return BOSS.roarSeconds;
  return boss.state === "raging" ? BOSS.rageSeconds : null;
}

/** How far she is down in a hole of her web, from 0 to 1. */
export function weaverSunk(boss: GreatWeaver): number {
  if (boss.state !== "hanging") return 0;
  const seconds = boss.stateTicks * TICK_SECONDS;
  return (
    smooth(seconds / HANG.fallSeconds) *
    (1 - smooth((seconds - HANG.seconds + HANG.upSeconds) / HANG.upSeconds))
  );
}

/** The times of her entrance: the first time, or short in a new try after a death. */
export function weaverEntrance(state: GameState) {
  return state.round.again ? BOSS.entrance.again : BOSS.entrance;
}

/** The parts of her entrance: how far the web trembles (0 to 1), and how far she is up out of the shaft (0 to 1). */
export function weaverRise(
  state: GameState,
  boss: GreatWeaver,
): { trembles: number; risen: number } {
  if (boss.state === "waiting") return { trembles: 0, risen: 0 };
  if (boss.state !== "entering") return { trembles: 0, risen: 1 };
  const { arrivalSeconds, stillSeconds, trembleSeconds, riseSeconds } = weaverEntrance(state);
  const seconds = boss.stateTicks * TICK_SECONDS - arrivalSeconds - stillSeconds;
  return {
    trembles: clamp(seconds / trembleSeconds, 0, 1),
    risen: clamp((seconds - trembleSeconds) / riseSeconds, 0, 1),
  };
}

// The lane of her rush.

/** The seconds until her rush starts. 0 while she runs. Null when no rush comes now. */
export function rushIn(boss: GreatWeaver): number | null {
  if (boss.lane === null) return null;
  if (boss.state === "bracing")
    return Math.max(BOSS.phases[boss.phase].braceSeconds - boss.stateTicks * TICK_SECONDS, 0);
  return boss.state === "rushing" ? 0 : null;
}

/** How far a place is from the middle line of a lane, and how far along it. */
export function onWeaverLane(lane: WeaverLane, at: Point): { along: number; across: number } {
  const dx = at.x - lane.x;
  const dy = at.y - lane.y;
  return {
    along: dx * lane.aimX + dy * lane.aimY,
    across: Math.abs(dx * lane.aimY - dy * lane.aimX),
  };
}

/** The line of her rush while it comes or runs: the bot gets out of it. */
export function greatWeaverLine(boss: GreatWeaver) {
  return rushIn(boss) === null ? null : boss.lane;
}

// Her drop.

/** The whole time in the air: up, the hunt of her shadow, the stop. */
export function soarSeconds(boss: GreatWeaver): number {
  return CLIMB.upSeconds + BOSS.phases[boss.phase].huntSeconds + CLIMB.stopSeconds;
}

/** The seconds until she lands, or null when she does not come down. */
export function weaverLandsIn(boss: GreatWeaver): number | null {
  if (boss.state !== "soaring") return null;
  return Math.max(soarSeconds(boss) - boss.stateTicks * TICK_SECONDS, 0);
}

/** The place of her landing is fixed: her shadow stands still. */
export function hasWeaverStopped(boss: GreatWeaver): boolean {
  return (weaverLandsIn(boss) ?? Infinity) <= CLIMB.stopSeconds;
}
