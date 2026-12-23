import { DIVA as BOSS, DIVA_CHOIR } from "../content/diva.ts";
import {
  divaOf,
  divaPhase,
  drumCircle,
  drumGlow,
  isBroken,
  isDivaUntouchable,
} from "./diva-body.ts";
import { divaWayLength, onDivaWay } from "./diva-attacks.ts";
import { choirOf, choirRingTouches } from "./diva-choir.ts";
import { divaRingTouches, inShadow, ringSpeedOf, shieldAngle, wallRadius } from "./diva-song.ts";
import type { Point } from "./enemy-helpers.ts";
import { FIELD, TICK_SECONDS } from "./field.ts";
import type { Diva, GameState } from "./state.ts";

/**
 * How the bot (`bot.ts`) fights the Diva: it looks a moment ahead. It flies to the place from which no ring, no drop, no
 * dive and no high note hits it on the way or there. Of all safe places, it takes the one that is nearest to its aim: under
 * a drum while she sings, else under her body.
 */

/** The bot flies at this speed (`bot.ts`). */
const SPEED = 700;
/** It looks this far ahead, in these steps. */
const AHEAD_SECONDS = 1.3;
const STEP_SECONDS = 0.05;
/** It keeps this much more than the reach of a danger. */
const MARGIN = 13;
const EDGE = 40;
const DIRECTIONS = 16;
const DISTANCES = [50, 110, 190, 300, 430];
/** The height at which it fights. */
const HEIGHT = -285;

/** True if something of the fight hits this place after `seconds` from now. */
function hitsAt(state: GameState, boss: Diva, at: Point, seconds: number): boolean {
  for (const ring of boss.rings) {
    if (divaRingTouches(ring, at, ring.radius + ringSpeedOf(boss, ring) * seconds, MARGIN))
      return true;
  }
  for (const shell of choirOf(state)) {
    const grown = shell.ring > 0 ? shell.ring + DIVA_CHOIR.speed * seconds : 0;
    if (choirRingTouches(shell, at, grown, MARGIN)) return true;
    if (Math.hypot(at.x - shell.x, at.y - shell.y) < DIVA_CHOIR.radius + 25) return true;
  }
  for (const drop of state.drops) {
    const x = drop.x + drop.speedX * seconds;
    const y = drop.y + drop.speedY * seconds;
    if (Math.hypot(x - at.x, y - at.y) < drop.radius + 15 + MARGIN) return true;
  }
  return noteHits(boss, at, seconds) || bodyHits(boss, at, seconds);
}

/** True if her high note hits this place after `seconds`. */
function noteHits(boss: Diva, at: Point, seconds: number): boolean {
  if (boss.state !== "breathing" && boss.state !== "belting") return false;
  const { breathSeconds, holdSeconds } = divaPhase(boss);
  const now = boss.stateTicks * TICK_SECONDS - (boss.state === "breathing" ? breathSeconds : 0);
  const then = now + seconds;
  if (then < 0 || then > holdSeconds + 0.05) return false;
  const far = Math.hypot(at.x - boss.x, at.y - boss.y);
  return far < wallRadius(then) + 60 && !inShadow(boss, at, shieldAngle(boss, then), MARGIN);
}

/** True if her body hits this place after `seconds`: in a flight or a dive, she comes along her way. */
function bodyHits(boss: Diva, at: Point, seconds: number): boolean {
  const reach = 145;
  const { flight, tour } = BOSS;
  const now = boss.stateTicks * TICK_SECONDS + seconds;
  const onWay = (part: number) => {
    const place = onDivaWay(boss, Math.min(Math.max(part, 0), 1));
    return Math.hypot(place.x - at.x, place.y - at.y) < reach;
  };
  switch (boss.state) {
    case "lifting":
      return onWay((now - flight.liftSeconds) / flight.flySeconds);
    case "flying":
      return onWay(now / flight.flySeconds);
    case "aiming":
      // As a player, it needs a moment to see that her aim is fixed.
      if (boss.stateTicks * TICK_SECONDS < tour.aimSeconds - tour.lockSeconds + 0.08) return false;
      return onWay(((now - tour.aimSeconds) * tour.speed) / divaWayLength(boss));
    case "diving":
      return onWay((now * tour.speed) / divaWayLength(boss));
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
    case "landing":
    case "calling":
    case "dizzy":
      return Math.hypot(boss.x - at.x, boss.y - at.y) < reach + 10;
  }
}

/** The place that the bot wants when nothing is dangerous. */
function aimPlace(boss: Diva, usual: Point): Point {
  if (boss.state === "singing" || drumGlow(boss) > 0) {
    const side = isBroken(boss, 1) || (usual.x < boss.x && !isBroken(boss, -1)) ? -1 : 1;
    return { x: drumCircle(boss, side).x, y: HEIGHT };
  }
  return { x: boss.x, y: HEIGHT };
}

/** It fires while she is over it: also at the drums at her sides. */
const FIRE_WIDTH = 135;

/** What the bot wants in the fight with the Diva; `undefined` if its usual way is good. */
export function fightDiva(state: GameState, usual: Point): (Point & { fire: boolean }) | undefined {
  const boss = divaOf(state);
  if (boss === undefined || isDivaUntouchable(boss)) return undefined;
  const { player } = state;
  const want = aimPlace(boss, player);
  const costOf = (place: Point) => {
    const far = Math.hypot(place.x - player.x, place.y - player.y);
    let cost = 0;
    for (let seconds = 0; seconds <= AHEAD_SECONDS; seconds += STEP_SECONDS) {
      const part = Math.min((seconds * SPEED) / Math.max(far, 1), 1);
      const at = {
        x: player.x + (place.x - player.x) * part,
        y: player.y + (place.y - player.y) * part,
      };
      if (hitsAt(state, boss, at, seconds)) cost += 1.6 - seconds;
    }
    const wide = Math.max(Math.abs(place.x) - (FIELD.width / 2 - EDGE), 0);
    const high = Math.max(Math.abs(place.y) - (FIELD.height / 2 - EDGE), 0);
    const off = Math.abs(place.x - want.x) + Math.abs(place.y - want.y) * 0.5;
    return cost * 4000 + (wide + high) * 100 + off;
  };
  const places: Point[] = [want, { x: player.x, y: player.y }, { x: want.x, y: usual.y }];
  for (let direction = 0; direction < DIRECTIONS; direction++) {
    const angle = (direction / DIRECTIONS) * 2 * Math.PI;
    for (const far of DISTANCES)
      places.push({ x: player.x + Math.cos(angle) * far, y: player.y + Math.sin(angle) * far });
  }
  let best = want;
  let least = Infinity;
  for (const place of places) {
    const cost = costOf(place);
    if (cost >= least) continue;
    least = cost;
    best = place;
  }
  return { ...best, fire: Math.abs(player.x - boss.x) < FIRE_WIDTH };
}
