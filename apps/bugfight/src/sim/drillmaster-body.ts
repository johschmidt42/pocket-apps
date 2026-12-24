import { DRILLMASTER as BOSS, type DrillPhase } from "../content/drillmaster.ts";
import { isShielded } from "./boss.ts";
import { clamp, smooth } from "./curves.ts";
import { ticksOf, type Circle, type Point } from "./enemy-helpers.ts";
import { TICK_SECONDS } from "./field.ts";
import type { DrillHole, Drillmaster, GameState } from "./state.ts";

/**
 * The body of the Drillmaster (`drillmaster.ts`): his circles in the field, when he is in the wood or high in the air, the
 * damage of a hit, and his open holes.
 */

/** The Drillmaster in the field, or undefined. */
export function drillmasterOf(state: GameState): Drillmaster | undefined {
  return state.enemies.find((enemy): enemy is Drillmaster => enemy.kind === "drillmaster");
}

/** His phase now, with its numbers. */
export function drillPhase(boss: Drillmaster): DrillPhase {
  return BOSS.phases[boss.phase];
}

/** True when `seconds` of his state are over. */
export function drillAfter(boss: Drillmaster, seconds: number): boolean {
  return boss.stateTicks >= ticksOf(seconds);
}

/** The part of the time `seconds` of his state that is over, from 0 to 1. */
export function drillPart(boss: Drillmaster, seconds: number): number {
  return clamp((boss.stateTicks * TICK_SECONDS) / seconds, 0, 1);
}

/** The states in which he is under the bark. Nothing hits him there. */
const IN_WOOD: ReadonlySet<Drillmaster["state"]> = new Set([
  "waiting",
  "entering",
  "tunneling",
  "seaming",
  "bulging",
  "jamming",
]);

export function isInWood(boss: Drillmaster): boolean {
  return IN_WOOD.has(boss.state);
}

/** True while his drill turns in the wood: a stone in an open hole can jam it. */
export function canJam(boss: Drillmaster): boolean {
  return boss.state === "tunneling" || boss.state === "seaming" || boss.state === "bulging";
}

/** From this height on, he is out of reach. */
const HIGH = 0.5;

/** True while no weapon reaches him: in the wood, and high in the air before a dive. */
export function isDrillHidden(boss: Drillmaster): boolean {
  return isInWood(boss) || boss.air > HIGH;
}

/** True while nothing hurts him: in his entrance and in his cries. */
export function isDrillUntouchable(boss: Drillmaster): boolean {
  return isShielded(boss);
}

/** The states under the bark in which the tip of his drill cuts through it: it hurts Seven. */
export function isTipOut(boss: Drillmaster): boolean {
  return boss.state === "tunneling" || boss.state === "seaming";
}

/** True while his body does not hurt Seven. */
export function isDrillHarmless(boss: Drillmaster): boolean {
  if (isShielded(boss) || boss.air > HIGH) return true;
  return isInWood(boss) && !isTipOut(boss);
}

/** The part of a body that hurts is a little smaller than its circle (`hits.ts`): the slam counts in full. */
const SLAM_TICKS = 3;

/** The circle that hurts Seven: his chest, the tip of his drill, or the slam of his dive. */
export function drillReach(boss: Drillmaster): number {
  if (isTipOut(boss)) return BOSS.bore.tipRadius;
  const slams = boss.state === "stuck" && boss.attack === "dive" && boss.stateTicks <= SLAM_TICKS;
  return slams ? BOSS.dive.reach : BOSS.radius;
}

/** The circles of his head and of his long tail. In the wood he has none. */
export function drillCircles(boss: Drillmaster): Circle[] {
  if (isInWood(boss)) return [];
  // In the wood up to his chest, his tail does not stick out.
  const shown = isHalfIn(boss) ? BOSS.body.slice(0, 1) : BOSS.body;
  return shown.map(({ y, radius }) => ({
    x: boss.x - boss.aimX * y,
    y: boss.y - boss.aimY * y,
    radius,
  }));
}

/** True while his tail is in the wood: he drills himself in, or he sticks there. */
export function isHalfIn(boss: Drillmaster): boolean {
  return boss.state === "setting" || boss.state === "stuck";
}

/** The damage of a hit. Nothing in his entrance and in his cries. */
export function drillDamage(boss: Drillmaster, damage: number): number {
  if (isDrillUntouchable(boss)) return 0;
  const { body, setting, stuck } = BOSS.damage;
  if (boss.state === "stuck") return damage * stuck;
  return damage * (boss.state === "setting" ? setting : body);
}

/** The length of his cry now, or null. */
export function drillmasterCry(boss: Drillmaster): number | null {
  if (boss.state === "roaring") return BOSS.roarSeconds;
  return boss.state === "raging" ? BOSS.rageSeconds : null;
}

/** His holes that are open now. */
export function openHoles(boss: Drillmaster): DrillHole[] {
  return boss.holes.filter((hole) => hole.closing === 0);
}

/** The open hole at this place, or undefined. */
export function holeNear(
  boss: Drillmaster,
  at: Point,
  radius = BOSS.holes.catches,
): DrillHole | undefined {
  return openHoles(boss).find((hole) => Math.hypot(hole.x - at.x, hole.y - at.y) < radius);
}

/** His figure is larger when he is high over the deck, and it shrinks into the hole while he drills himself in. */
export function drillHeight(boss: Drillmaster): number {
  const high = 1 + 0.55 * smooth(boss.air);
  if (boss.state === "setting") {
    const seconds = boss.attack === "hops" ? BOSS.hops.setSeconds : BOSS.bore.setSeconds;
    return 1 - 0.66 * smooth((drillPart(boss, seconds) - 0.45) / 0.55);
  }
  if (boss.state === "bursting") return 0.5 + 0.5 * smooth(drillPart(boss, 0.2));
  return high;
}

/** The states in which his drill turns at full speed. */
const DRILLS: ReadonlySet<Drillmaster["state"]> = new Set([
  "setting",
  "bursting",
  "sawing",
  "loading",
  "breaking",
  "aiming",
  "diving",
]);

/** How fast his drill turns, from 0 (it sticks) to 1. */
export function drillSpin(boss: Drillmaster): number {
  if (boss.state === "stuck") return 0;
  return DRILLS.has(boss.state) ? 1 : 0.15;
}

/** How clear his figure is: in the wood it is gone, high in the air it fades a little. */
export function drillOpacity(boss: Drillmaster): number {
  if (isInWood(boss)) return 0;
  if (boss.state === "aiming") return 0;
  if (boss.state === "rising") return 1 - smooth((boss.air - 0.4) / 0.6);
  if (boss.state === "setting") {
    const seconds = boss.attack === "hops" ? BOSS.hops.setSeconds : BOSS.bore.setSeconds;
    return 1 - smooth((drillPart(boss, seconds) - 0.86) / 0.14);
  }
  return 1;
}
