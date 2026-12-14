import { safeTicksOf } from "./airbell.ts";
import { DRAGONFLY as BOSS, type DragonflyPhase } from "../content/dragonfly.ts";
import { isShielded } from "./boss.ts";
import { clamp } from "./curves.ts";
import { ticksOf, type Circle, type Point } from "./enemy-helpers.ts";
import { FIELD, TICK_SECONDS } from "./field.ts";
import type { Dragonfly, DropLook, GameState } from "./state.ts";

/**
 * The body of the Emperor Dragonfly (`dragonfly.ts`): what its states mean, its parts that hurt, the parts that a shot
 * finds, and the small steps that its larva and its dragonfly share.
 */

type State = Dragonfly["state"];

/** The states of the larva in which the larva can attack. The hatching is in `HATCHING`. */
const LARVA: ReadonlySet<State> = new Set([
  "waiting",
  "entering",
  "noticing",
  "roaring",
  "floating",
  "masking",
  "shooting",
  "snapping",
  "stuck",
  "reeling",
  "sucking",
  "jetting",
  "diving",
  "stalking",
  "boiling",
  "surging",
  "swimming",
  "climbing",
  "cracking",
]);

/** It climbs out of the water and out of its skin: nothing hurts it. */
const HATCHING: ReadonlySet<State> = new Set(["climbing", "cracking", "hatching", "unfolding"]);

/** The arm is out: it lies on the water, or it shoots. */
const ARM_OUT: ReadonlySet<State> = new Set(["shooting", "snapping", "stuck", "reeling"]);

/** The states in which its body hurts nobody, besides its entrance and its cries. */
const CALM: ReadonlySet<State> = new Set([
  "climbing",
  "cracking",
  "hatching",
  "unfolding",
  "starting",
  "settling",
  "swimming",
]);

/** Its weak moments: the arm lies on the water, or it cools down. */
const OPEN: ReadonlySet<State> = new Set(["stuck", "basking"]);

/** The rules of its phase now. */
export function dragonflyPhase(boss: Dragonfly): DragonflyPhase {
  return BOSS.phases[boss.phase];
}

/** The Emperor Dragonfly in the field, if there is one. */
export function dragonflyOf(state: GameState): Dragonfly | undefined {
  return state.enemies.find((enemy): enemy is Dragonfly => enemy.kind === "dragonfly");
}

/** True while it still has the body of the larva. At the start of phase 2, it rages as a larva. */
export function isLarva(boss: Dragonfly): boolean {
  if (boss.state === "raging") return boss.phase === 2;
  return LARVA.has(boss.state);
}

export function isHatching(boss: Dragonfly): boolean {
  return HATCHING.has(boss.state);
}

/** True while it is in a weak moment. */
export function isDragonflyOpen(boss: Dragonfly): boolean {
  return OPEN.has(boss.state);
}

/** True while its body does not hurt Seven. */
export function isDragonflyHarmless(boss: Dragonfly): boolean {
  return isShielded(boss) || CALM.has(boss.state);
}

/**
 * True while nothing hurts it, not the gas and not the silk: in its entrance, in its cries, and while it hatches (the user,
 * 2026-12-14: the change to the dragonfly is a scene, no moment for fire).
 */
export function isDragonflyUntouchable(boss: Dragonfly): boolean {
  return isShielded(boss) || isHatching(boss);
}

/** The part of the damage of a hit that it takes. */
export function dragonflyDamage(boss: Dragonfly, damage: number): number {
  const { larva, stuck, fly, basking } = BOSS.damage;
  if (isDragonflyUntouchable(boss)) return 0;
  if (boss.state === "stuck") return damage * stuck;
  if (boss.state === "basking") return damage * basking;
  return damage * (isLarva(boss) ? larva : fly);
}

/** The radius in which a shot finds its body. */
export function dragonflyTarget(boss: Dragonfly): number {
  return isLarva(boss) ? BOSS.radius : BOSS.flyRadius;
}

/** A touch counts in this part of a body (`BODY_PART` in `hits.ts`): a circle of a burst must not shrink. */
const FULL_BODY = 1 / 0.8;

/** The radius of its body that hurts Seven: wide while it bursts out of the water. */
export function dragonflyReach(boss: Dragonfly): number {
  const { hitSeconds, reach } = BOSS.surge;
  const bursts = boss.state === "surging" && boss.stateTicks < ticksOf(hitSeconds);
  return bursts ? reach * FULL_BODY : dragonflyTarget(boss);
}

/** The place this far in front of its middle (less than 0: behind it). */
export function alongBody(boss: Dragonfly, far: number): Point {
  return { x: boss.x + boss.aimX * far, y: boss.y + boss.aimY * far };
}

/** Its head is this far in front of its middle: the larva, the dragonfly. */
const HEAD = { larva: 62, fly: 66 };
/** The arm starts at the head. */
export const ARM_START = 70;

/** The circles of its body besides its middle: the head and the long abdomen. */
function bodyCircles(boss: Dragonfly): Circle[] {
  if (isLarva(boss)) {
    return [
      { ...alongBody(boss, HEAD.larva), radius: 50 },
      { ...alongBody(boss, -82), radius: 54 },
    ];
  }
  // On the lily pad, its abdomen points straight up: it has no length from above.
  if (boss.state === "basking") return [{ ...alongBody(boss, HEAD.fly), radius: 42 }];
  return [
    { ...alongBody(boss, HEAD.fly), radius: 42 },
    { ...alongBody(boss, -74), radius: 26 },
    { ...alongBody(boss, -128), radius: 24 },
    { ...alongBody(boss, -180), radius: 22 },
  ];
}

/** The circles along the arm: one each `gap`, and the hooks at its end. */
function armCircles(boss: Dragonfly, gap: number, radius: number, claw: number): Circle[] {
  if (!ARM_OUT.has(boss.state)) return [];
  const circles: Circle[] = [];
  for (let far = gap; far < boss.arm - gap / 2; far += gap)
    circles.push({ ...alongBody(boss, ARM_START + far), radius });
  return [...circles, { ...alongBody(boss, ARM_START + boss.arm), radius: claw }];
}

/** The end of the arm: the two hooks. */
export function clawOf(boss: Dragonfly): Point {
  return alongBody(boss, ARM_START + boss.arm);
}

/** The parts that hurt Seven besides its middle. The arm hurts only while it shoots out. */
export function dragonflyParts(boss: Dragonfly): Circle[] {
  const { half, clawRadius } = BOSS.mask;
  const arm = boss.state === "shooting" ? armCircles(boss, half, half * FULL_BODY, clawRadius) : [];
  return [...bodyCircles(boss), ...arm];
}

/** The parts where a shot hits it besides its middle: also the whole arm while it is out. */
export function dragonflyTargets(boss: Dragonfly): Circle[] {
  const { target, clawRadius } = BOSS.mask;
  return [...bodyCircles(boss), ...armCircles(boss, target * 1.6, target, clawRadius)];
}

/** How deep it is in the water. */
export function dragonflyUnder(boss: Dragonfly): number {
  return boss.deep;
}

/** The length of its cry now, or null. */
export function dragonflyCry(boss: Dragonfly): number | null {
  if (boss.state === "roaring") return BOSS.roarSeconds;
  return boss.state === "raging" ? BOSS.rageSeconds : null;
}

/** True when the time of the state is over: `seconds` after its start. */
export function after(boss: Dragonfly, seconds: number): boolean {
  return boss.stateTicks >= ticksOf(seconds);
}

/** True in the first tick after each `seconds` of its state. */
export function each(boss: Dragonfly, seconds: number): boolean {
  return boss.stateTicks > 0 && boss.stateTicks % ticksOf(seconds) === 0;
}

/** It turns its head to the direction (`x`, `y`), at most `speed` radians per second. */
export function turnTo(boss: Dragonfly, x: number, y: number, speed: number): void {
  if (Math.hypot(x, y) < 1e-6) return;
  const now = Math.atan2(boss.aimY, boss.aimX);
  const wanted = Math.atan2(y, x);
  const gap = Math.atan2(Math.sin(wanted - now), Math.cos(wanted - now));
  const angle = now + clamp(gap, -speed * TICK_SECONDS, speed * TICK_SECONDS);
  boss.aimX = Math.cos(angle);
  boss.aimY = Math.sin(angle);
}

/** Its way from its place now to a point, for `moveOnWay()`. */
export function setWay(boss: Dragonfly, toX: number, toY: number): void {
  boss.fromX = boss.x;
  boss.fromY = boss.y;
  boss.toX = toX;
  boss.toY = toY;
}

/** A drop from a place in the direction `angle` (radians). */
export function pushDrop(
  state: GameState,
  { x, y }: Point,
  angle: number,
  speed: number,
  radius: number,
  look?: DropLook,
): void {
  state.drops.push({
    x,
    y,
    prevX: x,
    prevY: y,
    speedX: Math.cos(angle) * speed,
    speedY: Math.sin(angle) * speed,
    radius,
    ...(look === undefined ? {} : { look }),
  });
}

/** `count` drops in a fan around the direction `angle`, `apart` radians from each other. */
export function pushFan(
  state: GameState,
  at: Point,
  angle: number,
  count: number,
  apart: number,
  speed: number,
  radius: number,
  look?: DropLook,
): void {
  for (let number = 0; number < count; number++) {
    const turn = (number - (count - 1) / 2) * apart;
    pushDrop(state, at, angle + turn, speed, radius, look);
  }
}

/** True if something hit Seven just before this tick. */
export function justHit(state: GameState): boolean {
  return state.player.safeTicks >= safeTicksOf(state.player) - 1;
}

/** The point on the line from `from` along (`x`, `y`) where it leaves the field (`margin` before its edge): its distance. */
export function toEdge(from: Point, x: number, y: number, margin: number): number {
  const wide = FIELD.width / 2 - margin;
  const high = FIELD.height / 2 - margin;
  const side = Math.abs(x) < 1e-6 ? Infinity : (Math.sign(x) * wide - from.x) / x;
  const height = Math.abs(y) < 1e-6 ? Infinity : (Math.sign(y) * high - from.y) / y;
  return Math.max(Math.min(side, height), 0);
}
