import { THE_COUNT as BOSS, type CountPhase } from "../content/count.ts";
import { isShielded } from "./boss.ts";
import { clamp, shortestTurn } from "./curves.ts";
import { ticksOf, type Circle, type Point } from "./enemy-helpers.ts";
import { TICK_SECONDS } from "./field.ts";
import type { Count, GameState } from "./state.ts";

/**
 * The body of the Count (`count.ts`): his parts in the field (his body, his head and his wings), the damage of a hit, and
 * the parts that hurt Seven. His parts turn with his aim: at rest his head points down the screen.
 */

/** The Count in the field, or undefined. */
export function countOf(state: GameState): Count | undefined {
  return state.enemies.find((enemy): enemy is Count => enemy.kind === "count");
}

/** The phase of the Count now, with its numbers. */
export function countPhase(boss: Count): CountPhase {
  return BOSS.phases[boss.phase];
}

/** True when the time of the state is over: `seconds` after its start. */
export function countAfter(boss: Count, seconds: number): boolean {
  return boss.stateTicks >= ticksOf(seconds);
}

/** The part of the time `seconds` of the state that is over, from 0 to 1. */
export function countPart(boss: Count, seconds: number): number {
  return clamp((boss.stateTicks * TICK_SECONDS) / seconds, 0, 1);
}

/** A place of his figure in the field: `x` to his right side and `y` to his back. */
export function countToField(boss: Count, x: number, y: number): Point {
  return {
    x: boss.x - x * boss.aimY - y * boss.aimX,
    y: boss.y + x * boss.aimX - y * boss.aimY,
  };
}

/** He turns his head to the direction (`x`, `y`) at most `speed` radians per second. */
export function countTurn(boss: Count, x: number, y: number, speed: number): void {
  const now = Math.atan2(boss.aimY, boss.aimX);
  const most = speed * TICK_SECONDS;
  const angle = now + clamp(shortestTurn(now, Math.atan2(y, x)), -most, most);
  boss.aimX = Math.cos(angle);
  boss.aimY = Math.sin(angle);
}

/** His way from his place now to a point, for `moveOnWay()`. */
export function countWay(boss: Count, toX: number, toY: number): void {
  boss.fromX = boss.x;
  boss.fromY = boss.y;
  boss.toX = toX;
  boss.toY = toY;
}

type States = ReadonlySet<Count["state"]>;

/** He is out of the field, or up at the roof: no weapon reaches him, and he hurts no one. */
const AWAY: States = new Set(["shadowing", "climbing", "hanging", "loosening"]);
/** He is wrapped in his cape: stones bounce off. */
const WRAPPED: States = new Set(["wrapping", "closed"]);
/** His weak moments. */
const WEAK: States = new Set(["puzzled", "panting", "kneeling", "stunned"]);
/** His cape is open, and his chest is bare. */
const BARED: States = new Set(["sweeping", "bared"]);
/** His wings are folded: they are no target. */
const FOLDED: States = new Set(["entering", "noticing", "wrapping", "closed", "falling"]);
/** He flies through the field at high speed. */
const FAST: States = new Set(["striking", "swooping", "lunging", "falling"]);

export function isCountAway(boss: Count): boolean {
  return AWAY.has(boss.state);
}

export function isCountWrapped(boss: Count): boolean {
  return WRAPPED.has(boss.state);
}

/** True in a weak moment: he takes much more damage. */
export function isCountWeak(boss: Count): boolean {
  return WEAK.has(boss.state);
}

export function isCountFast(boss: Count): boolean {
  return FAST.has(boss.state);
}

/** True while nothing hurts him: in his entrance, his cries and his closed cape. */
export function isCountUntouchable(boss: Count): boolean {
  return isShielded(boss) || boss.state === "rising" || isCountWrapped(boss);
}

/** True while his body does not hurt Seven: in his entrance and his cries, and while he reels or lies stunned. */
export function isCountHarmless(boss: Count): boolean {
  return (
    isShielded(boss) ||
    boss.state === "rising" ||
    boss.state === "reeling" ||
    boss.state === "stunned"
  );
}

/**
 * The damage of a hit: less on a wing (`wingHit`, from the place of the hit in `countMarkHit()`), more in a weak moment.
 * Nothing in his closed cape, his entrance and his cries.
 */
export function countDamage(boss: Count, damage: number): number {
  const onWing = boss.wingHit;
  boss.wingHit = false;
  if (isCountUntouchable(boss)) return 0;
  const { body, wing, bared, weak, weakWing } = BOSS.damage;
  if (isCountWeak(boss)) return damage * (onWing ? weakWing : weak);
  if (onWing) return damage * wing;
  return damage * (BARED.has(boss.state) ? bared : body);
}

/** His head. A hit there counts as a hit on his body. */
export function countHead(boss: Count): Circle {
  return { ...countToField(boss, 0, BOSS.body.headY), radius: BOSS.body.headRadius };
}

/** The place of his nose: his cry comes out of it. */
export function countNose(boss: Count): Point {
  return countToField(boss, 0, BOSS.mouthY);
}

/** The circles of his open wings where a stone hits them. */
export function countWings(boss: Count): Circle[] {
  if (FOLDED.has(boss.state)) return [];
  return BOSS.wings.flatMap(({ x, y, radius }) => [
    { ...countToField(boss, x, y), radius },
    { ...countToField(boss, -x, y), radius },
  ]);
}

/** The places where a weapon hits him besides his body. */
export function countTargets(boss: Count): Circle[] {
  return [countHead(boss), ...countWings(boss)];
}

/** A hit at this place: it is on a wing if it is not on his body or his head (`countDamage()` reads it). */
export function countMarkHit(boss: Count, from: Point): void {
  const near = ({ x, y, radius }: Circle) => Math.hypot(from.x - x, from.y - y) < radius + 14;
  boss.wingHit = !near({ x: boss.x, y: boss.y, radius: BOSS.radius }) && !near(countHead(boss));
}

/** The radius in which he hurts Seven in his fast flight. */
const REACHES: ReadonlyMap<Count["state"], number> = new Map([
  ["striking", BOSS.strike.radius],
  ["swooping", BOSS.swoop.radius],
  ["lunging", BOSS.hunt.radius],
]);

/** The radius in which he hurts Seven in his fast flight and at his landing from the roof, or null. */
export function countReach(boss: Count): number | null {
  // He lands with his whole weight.
  if (boss.state === "kneeling" && !countAfter(boss, 0.12)) return BOSS.roof.slamRadius;
  return REACHES.get(boss.state) ?? null;
}

/** The parts of his body that hurt Seven besides the circle of his body: his head, and his wings in his fast flight. */
export function countParts(boss: Count): Circle[] {
  const reach = countReach(boss);
  const head = countHead(boss);
  return reach === null ? [head] : [head, { x: boss.x, y: boss.y, radius: reach }];
}

/** The length of his cry now, or null. */
export function countCry(boss: Count): number | null {
  if (boss.state === "roaring") return BOSS.roarSeconds;
  return boss.state === "raging" ? BOSS.rageSeconds : null;
}

/** How high he flies now, as a factor of his size: larger near the roof. */
export function countHeight(boss: Count): number {
  if (boss.state === "waiting" || boss.state === "entering" || boss.state === "noticing")
    return 1 - BOSS.entrance.sitting;
  if (boss.state === "rising") return 1 - BOSS.entrance.sitting * (1 - boss.up);
  return clamp(boss.up, 0.9, BOSS.roof.up);
}
