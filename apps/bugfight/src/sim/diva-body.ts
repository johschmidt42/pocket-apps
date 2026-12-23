import { DIVA as BOSS, type DivaLook, type DivaPhase } from "../content/diva.ts";
import { isShielded } from "./boss.ts";
import { clamp, smooth } from "./curves.ts";
import { ticksOf, type Circle, type Point } from "./enemy-helpers.ts";
import { TICK_SECONDS } from "./field.ts";
import type { Diva, DivaPart, GameState, Side } from "./state.ts";

/**
 * The body of the Diva (`diva.ts`): her parts in the field, her two drums and their beat, and the damage of a hit. Her
 * parts turn with her aim: at rest, her head points down the screen.
 */

/** The Diva in the field, or undefined. */
export function divaOf(state: GameState): Diva | undefined {
  return state.enemies.find((enemy): enemy is Diva => enemy.kind === "diva");
}

/** The phase of the Diva now, with its numbers. */
export function divaPhase(boss: Diva): DivaPhase {
  return BOSS.phases[boss.phase];
}

/** True when the time of the state is over: `seconds` after its start. */
export function after(boss: Diva, seconds: number): boolean {
  return boss.stateTicks >= ticksOf(seconds);
}

/** The part of the time `seconds` of the state that is over, from 0 to 1. */
export function partOf(boss: Diva, seconds: number): number {
  return clamp((boss.stateTicks * TICK_SECONDS) / seconds, 0, 1);
}

/** The place of the blossom with this number. */
export function blossomAt(number: number): Point {
  return BOSS.blossoms[number] ?? { x: 0, y: 0 };
}

/**
 * A place of her figure in the field: `x` to the right side of the screen and `y` to her back, while her head points down
 * the screen.
 */
export function toField(boss: Diva, x: number, y: number): Point {
  return {
    x: boss.x - x * boss.aimY - y * boss.aimX,
    y: boss.y + x * boss.aimX - y * boss.aimY,
  };
}

/** True while nothing hurts her: in her entrance and in her cries. */
export function isDivaUntouchable(boss: Diva): boolean {
  return isShielded(boss);
}

/** Her weak moments: a false note, a broken high note, and the end of her tour. */
const OPEN: ReadonlySet<Diva["state"]> = new Set(["faltering", "choking", "dizzy"]);

/** True in a weak moment: each part of her takes much more damage. */
export function isDivaOpen(boss: Diva): boolean {
  return OPEN.has(boss.state);
}

/** The states in which she is in the air, on her way through the field. */
const IN_FLIGHT: ReadonlySet<Diva["state"]> = new Set(["lifting", "flying", "diving"]);

export function isDivaInFlight(boss: Diva): boolean {
  return IN_FLIGHT.has(boss.state);
}

/** True for the pale green body: in phase 3, from the moment when she rips off her shell. */
export function isPale(boss: Diva): boolean {
  return boss.phase === 3 && (boss.state !== "raging" || after(boss, BOSS.moultSeconds));
}

/** The name of the drum on a side: 1 is at the right of the screen while she looks down. */
const drumName = (side: Side) => (side === 1 ? "right" : "left");

/** True for a drum that is broken: it sings no more. */
export function isBroken(boss: Diva, side: Side): boolean {
  return boss.drums[drumName(side)].hitPoints <= 0;
}

/** The place of a drum in the field, with its radius. */
export function drumCircle(boss: Diva, side: Side): Circle {
  const { x, y, radius } = BOSS.drum;
  return { ...toField(boss, side * x, y), radius };
}

/** The seconds since the last beat of her aria (less than 0 before the first one). */
export function sinceBeat(boss: Diva): number {
  const { beatSeconds } = divaPhase(boss);
  const seconds = boss.stateTicks * TICK_SECONDS - BOSS.song.leadSeconds;
  return seconds < 0 ? seconds : seconds % beatSeconds;
}

/** How far her drums bulge and glow now, from 0 to 1: they swell before each beat of her aria, and sink after it. */
export function drumGlow(boss: Diva): number {
  if (boss.state !== "singing") return 0;
  const { beatSeconds } = divaPhase(boss);
  const { glowBefore, glowAfter } = BOSS.song;
  const since = sinceBeat(boss);
  const rise = smooth(1 - (since < 0 ? -since : beatSeconds - since) / glowBefore);
  const fall = since < 0 ? 0 : smooth(1 - since / glowAfter);
  return Math.max(rise, fall, 0);
}

/** A drum takes its full damage from this glow on. */
const GLOWS = 0.12;

/** The circles of her head and of her belly. */
function bodyCircles(boss: Diva): Circle[] {
  const { headY, headRadius, tailY, tailRadius } = BOSS.body;
  return [
    { ...toField(boss, 0, headY), radius: headRadius },
    { ...toField(boss, 0, tailY), radius: tailRadius },
  ];
}

/** The places where a weapon hits her besides her thorax: her head, her belly and her drums. */
export function divaTargets(boss: Diva): Circle[] {
  return [...bodyCircles(boss), drumCircle(boss, 1), drumCircle(boss, -1)];
}

/** The parts of her body that hurt Seven besides her thorax. */
export function divaParts(boss: Diva): Circle[] {
  return bodyCircles(boss);
}

/** A stone hits her at this place: it hits a drum, or her body (`divaDamage()` reads it). */
export function divaMarkHit(boss: Diva, from: Point): void {
  const near = (side: Side) => {
    const drum = drumCircle(boss, side);
    return Math.hypot(from.x - drum.x, from.y - drum.y) < drum.radius + 14;
  };
  boss.struck = near(1) ? "right" : near(-1) ? "left" : "body";
}

/** The part of the damage of a hit on this part of her. */
function shareOf(boss: Diva, part: DivaPart): number {
  const { body, drum, glow, breath, flight, open } = BOSS.damage;
  if (isDivaOpen(boss)) return open;
  if (isDivaInFlight(boss)) return flight;
  if (boss.state === "breathing") return breath;
  if (part === "body") return body;
  const broken = isBroken(boss, part === "right" ? 1 : -1);
  return !broken && drumGlow(boss) > GLOWS ? glow : drum;
}

/** The damage of a hit. Nothing in her entrance and in her cries. */
export function divaDamage(boss: Diva, damage: number): number {
  if (isDivaUntouchable(boss)) return 0;
  return damage * shareOf(boss, boss.struck) * (isPale(boss) ? BOSS.damage.pale : 1);
}

/** The length of her cry now, or null. */
export function divaCry(boss: Diva): number | null {
  if (boss.state === "roaring") return BOSS.roarSeconds;
  return boss.state === "raging" ? BOSS.rageSeconds : null;
}

/** How far her belly is swollen, from 0 to 1: she breathes in for the high note and lets it go. */
function swellOf(boss: Diva): number {
  const { breathSeconds, holdSeconds } = divaPhase(boss);
  if (boss.state === "breathing") return smooth(partOf(boss, breathSeconds));
  if (boss.state === "belting") return 1 - smooth(partOf(boss, holdSeconds));
  return 0;
}

/** What the figure must know of her (`models/diva.ts`). */
export function divaLook(boss: Diva): DivaLook {
  const glow = drumGlow(boss);
  const rightBroken = isBroken(boss, 1);
  const leftBroken = isBroken(boss, -1);
  return {
    right: rightBroken ? 0 : glow,
    left: leftBroken ? 0 : glow,
    rightBroken,
    leftBroken,
    pale: isPale(boss),
    swell: swellOf(boss),
  };
}

/** How high she is over her blossom, as a factor of her size: larger in the air. */
export function divaHeight(boss: Diva): number {
  const { liftSeconds, landSeconds } = BOSS.flight;
  const high = 0.14;
  switch (boss.state) {
    case "lifting":
      return 1 + high * smooth(partOf(boss, liftSeconds));
    case "flying":
    case "diving":
      return 1 + high;
    case "landing":
      return 1 + high * (1 - smooth(partOf(boss, landSeconds * 0.5)));
    case "waiting":
    case "entering":
    case "noticing":
    case "roaring":
    case "raging":
    case "resting":
    case "singing":
    case "faltering":
    case "breathing":
    case "belting":
    case "choking":
    case "calling":
    case "aiming":
    case "dizzy":
      return 1;
  }
}
