import { STINK, WEAVER } from "../content/enemies.ts";
import { MUZZLE_Y } from "../content/tuning.ts";
import { CHESTNUT_ROCKET, SILK_BOMB, SPECIAL } from "../content/weapons.ts";
import { wrap } from "./cocoons.ts";
import { ticksOf } from "./enemy-helpers.ts";
import type { SimEvent } from "./events.ts";
import { FIELD, TICK_SECONDS } from "./field.ts";
import { hurt, targetRadiusOf, touch } from "./hits.ts";
import type { GameState, SpecialBurst, SpecialShot } from "./state.ts";
import { mendPlaceOf, tearCell } from "./webs.ts";

/**
 * The special weapons: the chestnut rocket and the silk bomb. Seven fires one charge per press. He has only a few
 * charges: `player.charges`. A new wave fills them again (`refillCharges()`).
 */

/** The flight of a silk bomb takes this number of ticks. */
export const SILK_TICKS = ticksOf(SILK_BOMB.seconds);
/** A shot that leaves the field at the top bursts there. */
const TOP = FIELD.height / 2 + 30;

/** Gives Seven all charges again. Today only the debug panel calls it. The campaign will call it at each new wave. */
export function refillCharges(state: GameState): void {
  state.player.charges = SPECIAL.charges;
}

/**
 * The special weapon for one tick. `wanted` is true in the tick of a press. A press with no charge left fires
 * nothing: the cockpit shows the empty click. After a shot, the next one waits a moment.
 */
export function fireSpecial(state: GameState, wanted: boolean, events: SimEvent[]): void {
  const { player } = state;
  if (player.specialTicks > 0) player.specialTicks -= 1;
  if (!wanted || player.specialTicks > 0) return;
  if (player.charges <= 0) {
    events.push({ type: "special-empty" });
    return;
  }
  player.charges -= 1;
  player.specialTicks = ticksOf(SPECIAL.pauseSeconds);
  const x = player.x;
  const y = player.y + MUZZLE_Y;
  const kind = player.special;
  const speedY = kind === "rocket" ? CHESTNUT_ROCKET.speed : SILK_BOMB.reach / SILK_BOMB.seconds;
  state.specials.push({ kind, x, y, prevX: x, prevY: y, startY: y, speedY, age: 0 });
  events.push({ type: "special-fired", kind, x, y });
}

/** Moves each special shot for one tick. The rocket gets faster. The silk bomb flies forward with a fixed speed. */
export function moveSpecials(state: GameState): void {
  for (const shot of state.specials) {
    shot.prevX = shot.x;
    shot.prevY = shot.y;
    shot.age += 1;
    if (shot.kind === "rocket") {
      shot.speedY = Math.min(
        shot.speedY + CHESTNUT_ROCKET.thrust * TICK_SECONDS,
        CHESTNUT_ROCKET.topSpeed,
      );
    }
    shot.y += shot.speedY * TICK_SECONDS;
  }
}

/** True if the shot is at the end of its way: the rocket at its reach, the silk bomb at the end of its arc. */
function isAtEnd(shot: SpecialShot): boolean {
  if (shot.y > TOP) return true;
  return shot.kind === "rocket"
    ? shot.y - shot.startY >= CHESTNUT_ROCKET.reach
    : shot.age >= SILK_TICKS;
}

/**
 * The special shots burst: at the first enemy that they touch, or at the end of their way. A rocket hurts all
 * enemies in a big circle. A silk bomb wraps them. Both destroy the enemy shots in their circle. Call it before
 * `blastHits()`: a caterpillar that a rocket kills bursts in the same tick.
 */
export function specialHits(state: GameState, events: SimEvent[]): void {
  let kept = 0;
  for (const shot of state.specials) {
    const radius = shot.kind === "rocket" ? CHESTNUT_ROCKET.radius : SILK_BOMB.radius;
    const hits = state.enemies.some(
      (enemy) =>
        enemy.state !== "waiting" &&
        touch(shot.x, shot.y, enemy.x, enemy.y, radius + targetRadiusOf(enemy)),
    );
    if (hits || isAtEnd(shot)) {
      state.specialBursts.push({ kind: shot.kind, x: shot.x, y: Math.min(shot.y, TOP) });
      continue;
    }
    state.specials[kept] = shot;
    kept += 1;
  }
  state.specials.length = kept;

  for (const burst of state.specialBursts) {
    if (burst.kind === "rocket") {
      rocketBurst(state, burst, events);
    } else {
      silkBurst(state, burst, events);
    }
  }
}

/**
 * The burst of a chestnut rocket. It hurts each enemy in its circle: much in the middle, less at the edge. It is a
 * blast: it hurts an earwig with armor fully, and it breaks the plates of a beetle. It destroys the enemy shots in
 * its circle, blows the stink clouds away, and tears each cell of a web in its circle open.
 */
function rocketBurst(state: GameState, burst: SpecialBurst, events: SimEvent[]): void {
  events.push({ type: "rocket-burst", x: burst.x, y: burst.y });
  const { blastRadius, centerDamage, edgeDamage } = CHESTNUT_ROCKET;
  let kept = 0;
  for (const enemy of state.enemies) {
    const distance = Math.hypot(enemy.x - burst.x, enemy.y - burst.y);
    if (enemy.state !== "waiting" && distance < blastRadius + targetRadiusOf(enemy)) {
      const part = Math.min(distance / blastRadius, 1);
      const damage = centerDamage - (centerDamage - edgeDamage) * part;
      if (hurt(state, enemy, damage, events)) continue;
    }
    state.enemies[kept] = enemy;
    kept += 1;
  }
  state.enemies.length = kept;
  clearShots(state, burst, blastRadius);
  for (const web of state.webs) {
    web.cells.forEach((_, cell) => {
      const place = mendPlaceOf(web, cell);
      if (Math.hypot(place.x - burst.x, place.y - burst.y) < blastRadius) {
        tearCell(web, cell, WEAVER.cellStrength, place, events);
      }
    });
  }
  for (const cloud of state.clouds) {
    const dx = cloud.x - burst.x;
    const dy = cloud.y - burst.y;
    const distance = Math.hypot(dx, dy);
    if (distance >= blastRadius + cloud.radius) continue;
    const away = distance < 1 ? { x: 0, y: 1 } : { x: dx / distance, y: dy / distance };
    cloud.pushX = away.x * STINK.pushMost;
    cloud.pushY = away.y * STINK.pushMost;
  }
}

/** The net of a silk bomb. It wraps each enemy in its circle in a cocoon, and catches the enemy shots in it. */
function silkBurst(state: GameState, burst: SpecialBurst, events: SimEvent[]): void {
  events.push({ type: "silk-burst", x: burst.x, y: burst.y });
  for (const enemy of state.enemies) {
    const inNet =
      enemy.state !== "waiting" &&
      touch(burst.x, burst.y, enemy.x, enemy.y, SILK_BOMB.netRadius + targetRadiusOf(enemy));
    // An orb weaver climbs out of the silk at once: silk is its own stuff (the user's wish).
    if (inNet && enemy.kind !== "weaver") wrap(state, enemy);
  }
  clearShots(state, burst, SILK_BOMB.netRadius);
}

/** Removes the drops and the stink bombs in a circle. */
function clearShots(state: GameState, burst: SpecialBurst, radius: number): void {
  state.drops = state.drops.filter(
    (drop) => !touch(drop.x, drop.y, burst.x, burst.y, radius + drop.radius),
  );
  state.stinkBombs = state.stinkBombs.filter(
    (bomb) => !touch(bomb.x, bomb.y, burst.x, burst.y, radius),
  );
}
