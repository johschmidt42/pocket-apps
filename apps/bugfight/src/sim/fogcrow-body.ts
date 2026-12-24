import { FOG_CROW as BOSS, type FogCrowPhase } from "../content/fogcrow.ts";
import { isShielded } from "./boss.ts";
import { clamp, shortestTurn } from "./curves.ts";
import { ticksOf, type Circle, type Point } from "./enemy-helpers.ts";
import { TICK_SECONDS } from "./field.ts";
import {
  PLAYER_HIT_RADIUS,
  type CrowBird,
  type CrowPart,
  type FogCrow,
  type GameState,
} from "./state.ts";

/**
 * The body of the Fog Crow (`fogcrow.ts`): her back, her neck, her head and her wings in the field, the parts that hurt
 * Seven, and the damage of a hit. Her parts turn with her aim.
 */

/** Over this height, only her shade is in the field: no weapon reaches her. */
const OUT_OF_REACH = 0.4;

/** The Fog Crow in the field, or undefined. */
export function fogCrowOf(state: GameState): FogCrow | undefined {
  return state.enemies.find((enemy): enemy is FogCrow => enemy.kind === "fogcrow");
}

/** The phase of the Fog Crow now, with its numbers. */
export function fogCrowPhase(boss: FogCrow): FogCrowPhase {
  return BOSS.phases[boss.phase];
}

/** True when the time of the state is over: `seconds` after its start. */
export function crowAfter(boss: FogCrow, seconds: number): boolean {
  return boss.stateTicks >= ticksOf(seconds);
}

/** The part of the time `seconds` of the state that is over, from 0 to 1. */
export function crowPart(boss: FogCrow, seconds: number): number {
  return clamp((boss.stateTicks * TICK_SECONDS) / seconds, 0, 1);
}

/** A place of her body in the field: `front` in front of its middle, `side` to the side. */
export function onCrow(boss: FogCrow, front: number, side: number): Point {
  return {
    x: boss.x + boss.aimX * front - boss.aimY * side,
    y: boss.y + boss.aimY * front + boss.aimX * side,
  };
}

/** Turns her head to a direction, at most `speed` radians per second. */
export function turnCrow(boss: FogCrow, x: number, y: number, speed: number): void {
  if (Math.hypot(x, y) < 0.5) return;
  const now = Math.atan2(boss.aimY, boss.aimX);
  const step = speed * TICK_SECONDS;
  const angle = now + clamp(shortestTurn(now, Math.atan2(y, x)), -step, step);
  boss.aimX = Math.cos(angle);
  boss.aimY = Math.sin(angle);
}

/** True while no weapon reaches her: she is high over the field, and only her shade shows. */
export function isCrowAway(boss: FogCrow): boolean {
  return boss.air > OUT_OF_REACH;
}

/** True while nothing hurts her: in her entrance and her cries, and high over the field. */
export function isCrowUntouchable(boss: FogCrow): boolean {
  return isShielded(boss) || isCrowAway(boss);
}

/** True while nothing of her hurts Seven: in her entrance and in her cries. */
export function isCrowHarmless(boss: FogCrow): boolean {
  return isShielded(boss);
}

/** True in her weak moment: she looks at a shiny thing, and her neck is bare. */
export function isCrowBare(boss: FogCrow): boolean {
  return boss.state === "craving";
}

/** True while her wings are open. */
export function isCrowSpread(boss: FogCrow): boolean {
  return boss.state === "spreading" || boss.state === "beating";
}

/** Her neck and her head: the place where she takes the most damage. */
function headCircles(boss: FogCrow): Circle[] {
  const { head, headRadius, neck, neckRadius, beak, beakRadius } = BOSS.body;
  return [
    { ...onCrow(boss, head + boss.neck, 0), radius: headRadius },
    { ...onCrow(boss, neck + boss.neck * 0.5, 0), radius: neckRadius },
    { ...onCrow(boss, beak + boss.neck, 0), radius: beakRadius },
  ];
}

/** Her wings: folded at her sides, or open. */
function wingCircles(boss: FogCrow): Circle[] {
  const circles = isCrowSpread(boss) ? BOSS.body.spread : BOSS.body.wing;
  return circles.flatMap(({ front, side, radius }) => [
    { ...onCrow(boss, front, side), radius },
    { ...onCrow(boss, front, -side), radius },
  ]);
}

/** The places where a weapon hits her besides her back. */
export function crowTargets(boss: FogCrow): Circle[] {
  return [...headCircles(boss), ...wingCircles(boss)];
}

const isIn = (from: Point, circle: Circle): boolean =>
  Math.hypot(from.x - circle.x, from.y - circle.y) < circle.radius + 14;

/** The part of her at the place of a hit: her head comes first, because it is on top. */
export function crowPartAt(boss: FogCrow, from: Point): CrowPart {
  if (headCircles(boss).some((circle) => isIn(from, circle))) return "head";
  return isIn(from, { x: boss.x, y: boss.y, radius: BOSS.radius }) ? "body" : "wing";
}

/** The damage of a hit on the part that `struck` names. Nothing in her entrance, in her cries and in the air. */
export function crowDamage(boss: FogCrow, damage: number): number {
  const { struck } = boss;
  boss.struck = "body";
  if (isCrowUntouchable(boss)) return 0;
  const { head, body, wing, bare, bareBody } = BOSS.damage;
  if (isCrowBare(boss)) return damage * (struck === "head" ? bare : bareBody);
  switch (struck) {
    case "head":
      return damage * head;
    case "body":
      return damage * body;
    case "wing":
      return damage * wing;
  }
}

/** The place of the crow of the flock in its lane now, or null before it comes and after it is gone. */
export function crowBirdAt(bird: CrowBird): Point | null {
  const { warnSeconds, speed, length } = BOSS.flock;
  const way = (bird.ticks * TICK_SECONDS - warnSeconds) * speed;
  if (way < 0 || way > length) return null;
  return { x: bird.x + bird.aimX * way, y: bird.y + bird.aimY * way };
}

/** A touch counts in this part of a body (`BODY_PART` in `hits.ts`): the circle of a blow must not shrink. */
const FULL = 1 / 0.8;

/** True while her beak is in the ground: it hurts for the first moment. */
export function isBeakDown(boss: FogCrow): boolean {
  const { strikeSeconds } = BOSS.peck;
  return (
    boss.state === "pecking" &&
    crowAfter(boss, strikeSeconds) &&
    !crowAfter(boss, strikeSeconds + 0.1)
  );
}

/** True while her fall on the ground hurts all around her. */
export function isThud(boss: FogCrow): boolean {
  return boss.state === "landed" && !crowAfter(boss, 0.1);
}

/** The parts that hurt Seven besides her back: her head in a blow, her beak in the ground, her thud, and her flock. */
export function crowBodies(boss: FogCrow): Circle[] {
  const bodies: Circle[] = [];
  if (boss.state === "pecking") bodies.push(...headCircles(boss));
  if (isBeakDown(boss))
    bodies.push({ x: boss.markX, y: boss.markY, radius: BOSS.peck.radius * FULL });
  if (isThud(boss)) bodies.push({ x: boss.x, y: boss.y, radius: BOSS.shade.thudRadius * FULL });
  for (const bird of boss.flock) {
    const at = crowBirdAt(bird);
    if (at !== null) bodies.push({ ...at, radius: BOSS.flock.radius });
  }
  return bodies;
}

/** This radius takes away the radius of Seven too: a body of this size never touches him (`BODY_PART` in `hits.ts`). */
const NO_BODY = -PLAYER_HIT_RADIUS * FULL;

/** The radius of her back that hurts Seven: none while she is in the air or looks at a shiny thing. */
export function crowBodyRadius(boss: FogCrow): number {
  return boss.air > 0.12 || isCrowBare(boss) ? NO_BODY : BOSS.radius;
}

/** The length of her cry now, or null. */
export function fogCrowCry(boss: FogCrow): number | null {
  if (boss.state === "roaring") return BOSS.roarSeconds;
  return boss.state === "raging" ? BOSS.rageSeconds : null;
}
