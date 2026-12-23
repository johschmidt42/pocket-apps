import {
  BLACK_BIKER as BOSS,
  BIKER_POST,
  type BikerAttack,
  type BikerPhase,
} from "../content/blackbiker.ts";
import { curveAhead, onRoad } from "./blackbiker-roads.ts";
import { isShielded } from "./boss.ts";
import { clamp, shortestTurn } from "./curves.ts";
import { ticksOf, type Circle, type Point } from "./enemy-helpers.ts";
import { TICK_SECONDS } from "./field.ts";
import type { BikerPost, BlackBiker, GameState } from "./state.ts";

/**
 * The body of the Black Biker (`blackbiker.ts`): its parts in the field (the head, the thorax and the abdomen in a line
 * along its aim), its hard forehead, its weak moments, and small helpers for its moves.
 */

/** The Black Biker in the field, or undefined. */
export function blackBikerOf(state: GameState): BlackBiker | undefined {
  return state.enemies.find((enemy): enemy is BlackBiker => enemy.kind === "blackbiker");
}

/** The post of the old fence in the field, or undefined after it broke. */
export function bikerPostOf(state: GameState): BikerPost | undefined {
  return state.enemies.find((enemy): enemy is BikerPost => enemy.kind === "bikerpost");
}

/** The phase of the Black Biker now, with its numbers. */
export function bikerPhase(boss: BlackBiker): BikerPhase {
  return BOSS.phases[boss.phase];
}

/** The attack that comes next in its list. */
export function nextBikerAttack(boss: BlackBiker): BikerAttack {
  const { attacks } = bikerPhase(boss);
  return attacks[boss.attacks % attacks.length] ?? "race";
}

/** True when the time of the state is over: `seconds` after its start. */
export function bikerAfter(boss: BlackBiker, seconds: number): boolean {
  return boss.stateTicks >= ticksOf(seconds);
}

/** The part of the time `seconds` of the state that is over, from 0 to 1. */
export function bikerPart(boss: BlackBiker, seconds: number): number {
  return clamp((boss.stateTicks * TICK_SECONDS) / seconds, 0, 1);
}

/** It turns its head to the direction (`x`, `y`) at most `speed` radians per second. */
export function turnBiker(boss: BlackBiker, x: number, y: number, speed: number): void {
  const now = Math.atan2(boss.aimY, boss.aimX);
  const wanted = Math.atan2(y, x);
  const gap = shortestTurn(now, wanted);
  const angle = now + clamp(gap, -speed * TICK_SECONDS, speed * TICK_SECONDS);
  boss.aimX = Math.cos(angle);
  boss.aimY = Math.sin(angle);
}

/** Its way from its place now to a point, for `moveOnWay()`. */
export function setBikerWay(boss: BlackBiker, toX: number, toY: number): void {
  boss.fromX = boss.x;
  boss.fromY = boss.y;
  boss.toX = toX;
  boss.toY = toY;
}

/** True while nothing hurts it and it hurts nobody: in its entrance and its cries. */
export function isBikerUntouchable(boss: BlackBiker): boolean {
  return isShielded(boss);
}

/** True while it is in the wood of the post: no weapon reaches it, and its body does not hurt. */
export function isBikerInside(boss: BlackBiker): boolean {
  return boss.state === "inside" || boss.state === "entering";
}

/** True in its weak moment: it lies on the ground, dizzy. */
export function isBikerOpen(boss: BlackBiker): boolean {
  return boss.state === "crashed";
}

/** Its lean into the curve, from -1 (right) to 1 (left): it starts to lean before the curve, and rises after it. */
export function bikerLean(boss: BlackBiker): number {
  if (boss.state !== "racing") return 0;
  let sum = 0;
  for (const way of [-70, -35, 0, 35, 70])
    if (boss.along + way > 0) sum += onRoad(boss.road, boss.along + way).bend;
  return sum / 5;
}

/** Its head: before its thorax, along its aim. */
export function bikerHead(boss: BlackBiker): Point {
  return { x: boss.x + boss.aimX * BOSS.body.head, y: boss.y + boss.aimY * BOSS.body.head };
}

/** The end of its abdomen: its exhaust. */
export function bikerTail(boss: BlackBiker): Point {
  const far = BOSS.body.tail - BOSS.body.tailRadius * 0.85;
  return { x: boss.x + boss.aimX * far, y: boss.y + boss.aimY * far };
}

/**
 * The places where a weapon hits it besides its thorax: its head and its abdomen. In the look out of its hole, only its
 * head and its thorax are out.
 */
export function bikerTargets(boss: BlackBiker): Circle[] {
  const { headRadius, tail, tailRadius } = BOSS.body;
  const head = { ...bikerHead(boss), radius: headRadius };
  if (boss.state === "looking") return [head];
  return [head, { x: boss.x + boss.aimX * tail, y: boss.y + boss.aimY * tail, radius: tailRadius }];
}

/** The parts that hurt Seven besides its thorax: its head, its abdomen, and the sparks of its exhaust on the road. */
export function bikerParts(boss: BlackBiker): Circle[] {
  const embers = boss.embers.map(({ x, y }) => ({ x, y, radius: BOSS.race.emberRadius }));
  return [...bikerTargets(boss), ...embers];
}

/** True while it hurts nobody: in its entrance and its cries, in the wood, and while it lies on the ground, dizzy. */
export function isBikerHarmless(boss: BlackBiker): boolean {
  return isBikerUntouchable(boss) || isBikerInside(boss) || isBikerOpen(boss);
}

/** A hit at this place: it is on the hard forehead if it is before its thorax (`bikerDamage()` reads it). */
export function markBikerHit(boss: BlackBiker, from: Point): void {
  const dx = from.x - boss.x;
  const dy = from.y - boss.y;
  const far = Math.max(Math.hypot(dx, dy), 1);
  boss.frontHit = (dx * boss.aimX + dy * boss.aimY) / far > BOSS.frontCosine;
}

/** True while its hard forehead takes the force of a stone: it races head first. */
export function isBikerHeadFirst(boss: BlackBiker): boolean {
  return boss.state === "racing" || boss.state === "ramming" || boss.state === "aiming";
}

/** True for a hit that glances off its forehead: sparks. It uses the place of the last hit. */
export function bikerSparks(boss: BlackBiker): boolean {
  return isBikerHeadFirst(boss) && boss.frontHit;
}

/** The damage of a hit: little on its forehead, more in a curve, much more while it lies dizzy. A hit in a curve makes it slip. */
export function bikerDamage(boss: BlackBiker, damage: number): number {
  if (isBikerUntouchable(boss)) return 0;
  if (isBikerOpen(boss)) return damage * BOSS.damage.open;
  if (boss.state === "looking") return damage * BOSS.damage.look;
  if (bikerSparks(boss)) return damage * BOSS.damage.front;
  if (boss.state !== "racing") return damage * BOSS.damage.body;
  // On its side in a curve, or just before it: it loses its hold.
  if (curveAhead(boss.road, boss.along, 60)) {
    boss.slip += damage;
    return damage * BOSS.damage.curve;
  }
  boss.slip += damage * 0.5;
  return damage * BOSS.damage.body;
}

/** How near it is to a skid, from 0 to 1: it wobbles more and more. */
export function bikerSlip(boss: BlackBiker): number {
  return boss.state === "racing" ? clamp(boss.slip / BOSS.race.skidAt, 0, 1) : 0;
}

/** The place `along` the post, from its middle. */
export function onPost(post: Point & { angle: number }, along: number): Point {
  return { x: post.x + Math.cos(post.angle) * along, y: post.y + Math.sin(post.angle) * along };
}

/** The place of the hole with this number in the post. */
export function holeAt(post: BikerPost, hole: number): Point {
  return onPost(post, BIKER_POST.holes[hole] ?? 0);
}

/** The length of its cry now, or null. */
export function blackBikerCry(boss: BlackBiker): number | null {
  if (boss.state === "roaring") return BOSS.roarSeconds;
  return boss.state === "raging" ? BOSS.rageSeconds : null;
}

/** How large it looks: larger in its jump over the post, smaller in its hole and on the ground. */
export function bikerHeight(boss: BlackBiker): number {
  if (boss.state === "crashed") return 0.93;
  if (boss.state === "gnawing") return 0.9;
  if (boss.state === "looking") {
    // It comes out of its hole, and goes back into it at the end.
    const { outSeconds, staySeconds, backSeconds } = BOSS.drill;
    const back = (boss.stateTicks * TICK_SECONDS - outSeconds - staySeconds) / backSeconds;
    return 0.3 + 0.62 * Math.min(bikerPart(boss, outSeconds), 1 - clamp(back, 0, 1));
  }
  return 1 + BOSS.race.leap * boss.up;
}

/** How clear it is: it fades in and out in its hole. */
export function bikerOpacity(boss: BlackBiker): number {
  if (boss.state === "looking") return clamp((bikerHeight(boss) - 0.3) / 0.25, 0, 1);
  if (boss.state === "gnawing")
    return 1 - clamp((bikerPart(boss, BOSS.drill.gnawSeconds) - 0.8) / 0.2, 0, 1);
  return isBikerInside(boss) ? 0 : 1;
}
