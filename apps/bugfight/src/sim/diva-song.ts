import { DIVA as BOSS } from "../content/diva.ts";
import { blossomAt, divaPhase, isBroken, partOf } from "./diva-body.ts";
import { clamp, smooth, shortestTurn } from "./curves.ts";
import type { Point } from "./enemy-helpers.ts";
import { TICK_SECONDS } from "./field.ts";
import {
  PLAYER_HIT_RADIUS,
  type Diva,
  type DivaGap,
  type DivaRing,
  type GameState,
} from "./state.ts";

/**
 * The song of the Diva (`diva.ts`): the rings of her aria with their gaps, the echo, and the wall of sound of her high note.
 * The gaps move from petal to petal of her blossom by a rule (`gapPetals()`), and the petal of the next gap lights up: the
 * player needs no sound to follow the song.
 */

/** The angle from one petal to the next one. */
const PETAL = (2 * Math.PI) / BOSS.petals;

/** The direction of a petal in the field: petal 0 points straight down, petal 1 is the next one to the right. */
export function petalAngle(petal: number): number {
  return -Math.PI / 2 + petal * PETAL;
}

/** The petals of the blossom `blossom` at which a gap can come. */
export function petalsOf(blossom: number): { first: number; last: number } {
  return BOSS.gapPetals[blossom] ?? { first: 0, last: 0 };
}

/** The petal of the blossom `blossom` that points to a place, of those at which a gap can come. */
export function petalTo(blossom: number, place: Point): number {
  const at = blossomAt(blossom);
  const { first, last } = petalsOf(blossom);
  const angle = shortestTurn(-Math.PI / 2, Math.atan2(place.y - at.y, place.x - at.x));
  return clamp(Math.round(angle / PETAL), first, last);
}

/** A walk to and fro between the first and the last petal: the petal after `steps` steps from `start`. */
function toAndFro(first: number, last: number, start: number, steps: number): number {
  const span = last - first;
  const around = (((start - first + steps) % (2 * span)) + 2 * span) % (2 * span);
  return first + (around <= span ? around : 2 * span - around);
}

/**
 * The petals of the gaps at a beat of this aria: the rule that the player learns.
 * - "scale" (phase 1): one gap walks from petal to petal and turns at the end, as a singer sings a scale.
 * - "canon" (phase 2): a second gap walks as its mirror picture. They come together and cross.
 * - "run" (phase 3): two petals forward, one petal back, again and again.
 */
export function gapPetals(boss: Diva, beat: number): number[] {
  const { first, last } = petalsOf(boss.blossom);
  const { petal, way } = boss;
  switch (divaPhase(boss).tune) {
    case "scale":
      return [toAndFro(first, last, petal, beat * way)];
    case "canon": {
      const one = toAndFro(first, last, petal, beat * way);
      const other = first + last - one;
      return one === other ? [one] : [one, other];
    }
    case "run": {
      const steps = Math.floor(beat / 2) + (beat % 2 === 0 ? 0 : 2);
      return [toAndFro(first, last, petal, steps * way)];
    }
  }
}

/** A new ring of her aria: its gaps at the petals of this beat, and a hole at the side of a broken drum. */
export function newRing(boss: Diva, beat: number): DivaRing {
  const { from, gap, hole } = BOSS.song;
  const { echoEach } = divaPhase(boss);
  const gaps: DivaGap[] = gapPetals(boss, beat).map((petal) => ({
    angle: petalAngle(petal),
    half: gap,
  }));
  for (const side of [1, -1] as const) {
    if (isBroken(boss, side)) gaps.push({ angle: petalAngle(0) + side * hole.at, half: hole.half });
  }
  const returns = echoEach > 0 && beat % echoEach === echoEach - 1;
  return { x: boss.x, y: boss.y, radius: from, echo: false, returns, gaps };
}

/** Seven is about this far from her: there, the echo and the ring that it meets have their gaps at the same place. */
const HIS_DISTANCE = 430;

/** The gaps of an echo: at the gaps of the ring that it meets at the place of Seven. Thus he can fly through both. */
function echoGaps(boss: Diva, speed: number): DivaGap[] {
  const { from, speed: back, gap } = BOSS.echo;
  let nearest = Infinity;
  let gaps: DivaGap[] = [];
  for (const ring of boss.rings) {
    if (ring.echo || ring.radius >= from) continue;
    const meets = ring.radius + ((from - ring.radius) / (speed + back)) * speed;
    const far = Math.abs(meets - HIS_DISTANCE);
    if (far >= nearest) continue;
    nearest = far;
    gaps = ring.gaps;
  }
  if (gaps.length === 0) gaps = [{ angle: petalAngle(boss.petal), half: gap }];
  return gaps.map(({ angle, half }) => ({ angle, half: Math.max(half, gap) }));
}

/** The rings move for one tick. A ring that returns turns into an echo at the edge. */
export function moveDivaRings(boss: Diva): void {
  const { ringSpeed } = divaPhase(boss);
  const { echo, song } = BOSS;
  for (const ring of boss.rings) {
    ring.radius += (ring.echo ? -echo.speed : ringSpeed) * TICK_SECONDS;
    if (!ring.returns || ring.radius < echo.from) continue;
    ring.returns = false;
    ring.echo = true;
    ring.gaps = echoGaps(boss, ringSpeed);
  }
  boss.rings = boss.rings.filter((ring) =>
    ring.echo ? ring.radius > echo.to : ring.radius < song.reach,
  );
}

/** The speed of a ring: less than 0 for an echo. */
export function ringSpeedOf(boss: Diva, ring: DivaRing): number {
  return ring.echo ? -BOSS.echo.speed : divaPhase(boss).ringSpeed;
}

/** True if the line of a ring of this radius hits this place: not in a gap. `more`: a wider line, for the bot. */
export function divaRingTouches(
  ring: DivaRing,
  at: Point,
  radius = ring.radius,
  more = 0,
): boolean {
  const far = Math.hypot(at.x - ring.x, at.y - ring.y);
  if (Math.abs(far - radius) > BOSS.song.half + PLAYER_HIT_RADIUS + more) return false;
  const angle = Math.atan2(at.y - ring.y, at.x - ring.x);
  // The body of Seven must fit into the gap.
  const room = (PLAYER_HIT_RADIUS * 0.5 + more) / Math.max(far, 1);
  return !ring.gaps.some((gap) => Math.abs(shortestTurn(gap.angle, angle)) < gap.half - room);
}

/** The angle of the petal with the shelter after `seconds` of the note: it drifts to its side, and it can turn back. */
export function shieldAngle(boss: Diva, seconds: number): number {
  const { holdSeconds, drift, driftTurns } = divaPhase(boss);
  const part = clamp(seconds / holdSeconds, 0, 1);
  // With a turn, it goes to its side and comes back.
  const way = driftTurns === 0 ? smooth(part) : Math.sin(part * Math.PI) ** 2;
  return boss.shield + boss.drift * drift * way;
}

/** The angle of the shelter now. */
export function shieldNow(boss: Diva): number {
  return shieldAngle(boss, boss.state === "belting" ? boss.stateTicks * TICK_SECONDS : 0);
}

/** The place of the petal that hangs in the air. */
export function shieldAt(boss: Diva, angle = shieldNow(boss)): Point {
  const { shieldFar } = BOSS.note;
  return { x: boss.x + Math.cos(angle) * shieldFar, y: boss.y + Math.sin(angle) * shieldFar };
}

/** The half angle of the shadow behind the petal. */
export const SHADOW = Math.asin(BOSS.note.shieldHalf / BOSS.note.shieldFar);

/** True if this place is in the shadow of the petal. `more`: the place must be this far from its edge, for the bot. */
export function inShadow(boss: Diva, at: Point, angle = shieldNow(boss), more = 0): boolean {
  const far = Math.hypot(at.x - boss.x, at.y - boss.y);
  if (far < BOSS.note.shieldFar) return false;
  const off = Math.abs(shortestTurn(angle, Math.atan2(at.y - boss.y, at.x - boss.x)));
  return off < SHADOW - (PLAYER_HIT_RADIUS * 0.3 + more) / far;
}

/** The radius to which the wall of sound came after `seconds` of the note. */
export function wallRadius(seconds: number): number {
  return BOSS.song.from + BOSS.note.speed * seconds;
}

/** True while her high note hits this place. */
function noteHurts(boss: Diva, at: Point): boolean {
  if (boss.state !== "belting") return false;
  const far = Math.hypot(at.x - boss.x, at.y - boss.y);
  return far < wallRadius(boss.stateTicks * TICK_SECONDS) && !inShadow(boss, at);
}

/** True if the song of the Diva hits Seven: a ring, or her high note. */
export function divaStrikes(state: GameState): boolean {
  const { player } = state;
  return state.enemies.some((enemy) => {
    if (enemy.kind !== "diva") return false;
    return enemy.rings.some((ring) => divaRingTouches(ring, player)) || noteHurts(enemy, player);
  });
}

/** How near the note is, from 0 to 1: her breath in. For the view and for the bot. */
export function breathPart(boss: Diva): number {
  if (boss.state === "belting") return 1;
  return boss.state === "breathing" ? partOf(boss, divaPhase(boss).breathSeconds) : 0;
}
