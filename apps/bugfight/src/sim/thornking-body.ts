import { THORN_KING as BOSS, type ThornCrest } from "../content/thornking.ts";
import { isShielded } from "./boss.ts";
import { clamp, smooth } from "./curves.ts";
import { ticksOf, type Circle, type Point } from "./enemy-helpers.ts";
import { FIELD, TICK_SECONDS } from "./field.ts";
import type { GameState, ThornHusk, ThornKing, ThornLane } from "./state.ts";

// The body of the Thorn King (`thornking.ts`): the circles of his body, his head and his nose, his spines (flat, raised, or in
// a wave), and what a hit finds. The sim, the bot and the view read them.

/** The Thorn King of the fight, if there is one. */
export function thornKingOf(state: GameState): ThornKing | undefined {
  return state.enemies.find((enemy): enemy is ThornKing => enemy.kind === "thornking");
}

/** The rules of his phase now. */
export function thornPhaseOf(boss: ThornKing) {
  return BOSS.phases[boss.phase];
}

/** The point `along` the direction `angle` from his middle. */
function thornPoint(boss: Point, angle: number, along: number): Point {
  return { x: boss.x + Math.cos(angle) * along, y: boss.y + Math.sin(angle) * along };
}

/** The direction of his body in radians. */
export function thornAxis({ aimX, aimY }: Pick<ThornKing, "aimX" | "aimY">): number {
  return Math.atan2(aimY, aimX);
}

/** True while he is deep in the heap: only his crown sticks out. */
export function isThornDug(boss: ThornKing): boolean {
  return boss.dug > 0.5;
}

/** True while he is a ball. */
export function isThornBall(boss: ThornKing): boolean {
  return boss.curl > 0.6;
}

/** True while his head is out: of the leaves, and of his ball. */
export function isSnoutOut(boss: ThornKing): boolean {
  return boss.snout > 0.6 && !isThornDug(boss) && !isThornBall(boss);
}

/** His nose. His head turns around the front of his body. */
export function thornNose(boss: ThornKing): Circle {
  const neck = thornPoint(boss, thornAxis(boss), 70);
  const far = BOSS.nose.along - 70 - 60 * (1 - boss.snout);
  return { ...thornPoint(neck, thornAxis(boss) + boss.head, far), radius: BOSS.nose.radius };
}

/** The circle of his head. */
function thornHead(boss: ThornKing): Circle {
  const neck = thornPoint(boss, thornAxis(boss), 70);
  const far = BOSS.head.along - 70;
  return { ...thornPoint(neck, thornAxis(boss) + boss.head, far), radius: BOSS.head.radius };
}

/** The circles of his back: two, one as a ball, and only his crown in the hunt. */
function thornBack(boss: ThornKing): Circle[] {
  if (isThornDug(boss)) return [{ x: boss.x, y: boss.y, radius: BOSS.hunt.radius }];
  if (isThornBall(boss)) return [{ x: boss.x, y: boss.y, radius: BOSS.ball.radius }];
  return BOSS.body.map(({ along, radius }) => ({
    ...thornPoint(boss, thornAxis(boss), along),
    radius,
  }));
}

/** The place of a husk in the picture: it flies in a high bow. `high`: how high it is, from 0 to 1. */
export function huskPlace(husk: ThornHusk): Point & { high: number } {
  const part = clamp(husk.ticks / husk.all, 0, 1);
  const high = 4 * part * (1 - part);
  return {
    x: husk.fromX + (husk.toX - husk.fromX) * part,
    y: husk.fromY + (husk.toY - husk.fromY) * part + 150 * high,
    high,
  };
}

/** True while a husk lies on its mark: it bursts. */
export function isHuskDown(husk: ThornHusk): boolean {
  return husk.ticks >= husk.all;
}

/** The parts of his body that hurt Seven: his back, his head while it is out, and his husks where they burst. */
export function thornKingBodies(boss: ThornKing): Circle[] {
  const husks = boss.husks
    .filter(isHuskDown)
    .map(({ toX, toY }) => ({ x: toX, y: toY, radius: BOSS.heave.burst }));
  if (isThornHarmlessBody(boss)) return husks;
  return [...thornBack(boss), ...(isSnoutOut(boss) ? [thornHead(boss)] : []), ...husks];
}

/** The parts of his body that a weapon hits: his back, his head, his nose, and his husks in the air. */
export function thornKingTargets(boss: ThornKing): Circle[] {
  return [
    ...boss.husks
      .filter((husk) => !isHuskDown(husk))
      .map((husk) => ({ ...huskPlace(husk), radius: BOSS.heave.radius })),
    ...(isSnoutOut(boss) ? [thornNose(boss), thornHead(boss)] : []),
    ...thornBack(boss),
  ];
}

/** The circle of his middle that a weapon hits: small in the hunt. */
export function thornKingRadius(boss: ThornKing): number {
  if (isThornDug(boss)) return BOSS.hunt.radius;
  return isThornBall(boss) ? BOSS.ball.radius : BOSS.radius;
}

/** The states in which he is open: dazed, on his back, or out of breath. */
const WEAK: ReadonlySet<ThornKing["state"]> = new Set(["dazed", "flipped", "panting"]);

/** True in his weak moments. */
export function isThornWeak(boss: ThornKing): boolean {
  return WEAK.has(boss.state);
}

/** True while nothing hurts him: in his entrance and in his cries. */
export function isThornUntouchable(boss: ThornKing): boolean {
  return isShielded(boss);
}

/** True while his body does not hurt Seven: in his entrance and his cries, and while he turns over in the air. */
function isThornHarmlessBody(boss: ThornKing): boolean {
  return isThornUntouchable(boss) || boss.state === "tumbling";
}

/** True while nothing of him hurts Seven. */
export function isThornHarmless(boss: ThornKing): boolean {
  return isThornHarmlessBody(boss) && !boss.husks.some(isHuskDown);
}

/** The length of his cry now, or null. */
export function thornKingCry(boss: ThornKing): number | null {
  if (boss.state === "roaring") return BOSS.roarSeconds;
  return boss.state === "raging" ? BOSS.rageSeconds : null;
}

/** The way of the crest over his body, in radians from his axis (more: to his left). */
export const CREST_TURN: Record<ThornCrest, number> = {
  ahead: 0,
  left: Math.PI / 2,
  back: Math.PI,
  right: -Math.PI / 2,
};

/** A wave of spines: the place of its crest over his body (-1 to 1 is his body), and its way from his axis. */
export type ThornWave = { at: number; turn: number };

/** The waves on his back now: one, or two while the next one starts before the end of the last one. */
export function thornWaves(boss: ThornKing): ThornWave[] {
  if (boss.state !== "rippling") return [];
  const { crests, crestSeconds } = thornPhaseOf(boss);
  const { way } = BOSS.crest;
  const seconds = boss.stateTicks * TICK_SECONDS;
  return crests.flatMap((crest, index) => {
    const part = (seconds - index * nextCrestAfter(boss)) / crestSeconds;
    return part < 0 || part > 1 ? [] : [{ at: way * (2 * part - 1), turn: CREST_TURN[crest] }];
  });
}

/** The time from the start of a wave to the start of the next one. */
export function nextCrestAfter(boss: ThornKing): number {
  return thornPhaseOf(boss).crestSeconds * (1 - BOSS.ripple.overlap);
}

/** How far the spines at this place of his back stand up, from 0 (flat) to 1. */
export function quillsAt(boss: ThornKing, place: Point): number {
  const dx = place.x - boss.x;
  const dy = place.y - boss.y;
  const axis = thornAxis(boss);
  let up = boss.quills;
  for (const { at, turn } of thornWaves(boss)) {
    const over = (dx * Math.cos(axis + turn) + dy * Math.sin(axis + turn)) / BOSS.crest.reach - at;
    up = Math.max(up, smooth(1 - Math.abs(over) / BOSS.crest.width));
  }
  return up;
}

/** How far a place is from the middle line of a lane, and how far along it (from its start). */
export function onThornLane(lane: ThornLane, at: Point): { along: number; across: number } {
  const dx = at.x - lane.x;
  const dy = at.y - lane.y;
  return {
    along: dx * lane.aimX + dy * lane.aimY,
    across: Math.abs(dx * lane.aimY - dy * lane.aimX),
  };
}

/** The seconds until his ball rolls along its lane: the rest of the warning. 0 while it rolls. Null without a ball. */
export function rollsIn(boss: ThornKing): number | null {
  if (boss.lane === null) return null;
  const seconds = boss.stateTicks * TICK_SECONDS;
  if (boss.state === "curling") return Math.max(thornPhaseOf(boss).curlSeconds - seconds, 0);
  if (boss.state === "bouncing") return Math.max(BOSS.ball.bounceSeconds - seconds, 0);
  return boss.state === "rolling" ? 0 : null;
}

/** The length of a lane of his ball, from its start to the edge of the field. */
export function laneLength(lane: ThornLane): number {
  const halfX = FIELD.width / 2 - BOSS.ball.radius;
  const halfY = FIELD.height / 2 - BOSS.ball.radius;
  const toX = lane.aimX === 0 ? Infinity : (Math.sign(lane.aimX) * halfX - lane.x) / lane.aimX;
  const toY = lane.aimY === 0 ? Infinity : (Math.sign(lane.aimY) * halfY - lane.y) / lane.aimY;
  return Math.max(Math.min(toX, toY), 0);
}

/** The line of his ball while it comes or runs: the bot gets out of it. Null at other times. */
export function thornKingLine(boss: ThornKing): ThornLane | null {
  return rollsIn(boss) === null ? null : boss.lane;
}

/** The bounces of his ball so far. */
function bouncesOf(boss: ThornKing): number {
  return thornPhaseOf(boss).bounces - boss.bounces;
}

/** The speed of his ball now: each bounce makes it faster. */
export function thornRollSpeed(boss: ThornKing): number {
  const { slow, faster } = BOSS.ball;
  return thornPhaseOf(boss).rollSpeed * Math.min(slow + faster * bouncesOf(boss), 1.25);
}

/** True while the teeth of the rake wait for his ball, and his ball is fast enough for them. */
export function isRakeSet(boss: ThornKing): boolean {
  return boss.rake.state === "lying" && boss.phase >= 3 && bouncesOf(boss) >= BOSS.rake.bounces;
}

/** True if his ball would catch the teeth of the rake on this lane. */
export function hitsRake(boss: ThornKing, lane: ThornLane): boolean {
  if (!isRakeSet(boss)) return false;
  const { along, across } = onThornLane(lane, boss.rake);
  return across < BOSS.rake.catch && along > 0 && along < laneLength(lane) + BOSS.ball.radius;
}

/** How far the handle of the rake is up, from 0 (it lies at the edge) to 1 (it lies on him). */
export function rakeSwing({ rake }: ThornKing): number {
  if (rake.state !== "swinging") return 0;
  const part = rake.ticks / ticksOf(BOSS.rake.swingSeconds);
  // Fast at the end. Then it falls back slowly.
  return part <= 1 ? part ** 2 : Math.max(1 - (part - 1) / 4, 0);
}
