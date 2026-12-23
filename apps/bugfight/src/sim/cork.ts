import { CHAMPAGNE_CORK } from "../content/weapons.ts";
import { blastEnemies, blastThings, clearShots } from "./blast-circle.ts";
import { clamp } from "./curves.ts";
import { ticksOf } from "./enemy-helpers.ts";
import { isReachable, simOf } from "./enemy-kinds.ts";
import type { SimEvent } from "./events.ts";
import { isOutside } from "./field.ts";
import { damageOf, hurt, touchesTarget } from "./hits.ts";
import type { Cork, Enemy, GameState, SpecialBurst, SpecialShot } from "./state.ts";
import { leaveFoam } from "./cork-foam.ts";
import { blastOf, hasFeature } from "./upgrades.ts";

/**
 * The champagne cork (a special weapon, from chapter 5 on): a pinball. It bounces off the edges of the field and off each enemy
 * that it hits. After a bounce, it flies to the next enemy. After its last hit or at the end of its time, it bursts.
 */

const CORK_TICKS = ticksOf(CHAMPAGNE_CORK.seconds);

/** A cork that just left the bottle. */
export function newCork(): Cork {
  return { speedX: 0, left: CHAMPAGNE_CORK.bounces, last: null };
}

/** The nearest enemy that the cork can seek. One that is very near counts only without another one. */
function nextTarget(state: GameState, { x, y }: SpecialShot, last: number | null): Enemy | null {
  const { reach, least } = CHAMPAGNE_CORK.seek;
  let best: Enemy | null = null;
  let score = Infinity;
  for (const enemy of state.enemies) {
    if (enemy.id === last || !isReachable(enemy)) continue;
    if (simOf(enemy.kind).solid?.(enemy) === true) continue;
    if (isOutside(state.field, enemy, -CHAMPAGNE_CORK.radius)) continue;
    const distance = Math.hypot(enemy.x - x, enemy.y - y);
    if (distance > reach) continue;
    const own = distance < least ? distance + reach : distance;
    if (own >= score) continue;
    score = own;
    best = enemy;
  }
  return best;
}

/** The cork flies on to its next enemy. Without one, it flies on as it is. */
function seek(state: GameState, shot: SpecialShot, cork: Cork): void {
  const target = nextTarget(state, shot, cork.last);
  if (target === null) return;
  const far = Math.max(Math.hypot(target.x - shot.x, target.y - shot.y), 1);
  cork.speedX = ((target.x - shot.x) / far) * CHAMPAGNE_CORK.speed;
  shot.speedY = ((target.y - shot.y) / far) * CHAMPAGNE_CORK.speed;
}

/** With the last step of its power, the cork leaves a cloud of foam at each bounce. */
function foamAt(state: GameState, { x, y }: SpecialShot): void {
  if (hasFeature(state.player, "cork"))
    leaveFoam(state, { x, y, ...blastOf(state.player, "cork") });
}

/** The cork bounces off the edges of the field, as a pinball does. Then it can hit its last enemy again. */
function bounceOffEdges(state: GameState, shot: SpecialShot, cork: Cork, events: SimEvent[]): void {
  const { field } = state;
  const { radius } = CHAMPAGNE_CORK;
  if (!isOutside(field, shot, -radius)) return;
  const x = clamp(shot.x, field.left + radius, field.right - radius);
  const y = clamp(shot.y, field.bottom + radius, field.top - radius);
  if (x !== shot.x) cork.speedX = Math.sign(x - shot.x) * Math.abs(cork.speedX);
  if (y !== shot.y) shot.speedY = Math.sign(y - shot.y) * Math.abs(shot.speedY);
  shot.x = x;
  shot.y = y;
  cork.last = null;
  events.push({ type: "cork-bounce", x: shot.x, y: shot.y, hit: false });
  foamAt(state, shot);
  seek(state, shot, cork);
}

/** The cork bounces off the round body of an enemy that it hit. */
function bounceOff(enemy: Enemy, shot: SpecialShot, cork: Cork): void {
  const far = Math.max(Math.hypot(shot.x - enemy.x, shot.y - enemy.y), 1);
  const awayX = (shot.x - enemy.x) / far;
  const awayY = (shot.y - enemy.y) / far;
  const into = cork.speedX * awayX + shot.speedY * awayY;
  if (into >= 0) return;
  cork.speedX -= 2 * into * awayX;
  shot.speedY -= 2 * into * awayY;
}

/**
 * The cork at its place in this tick: its bounces and its hits. Returns true if it flies on, and false if it bursts now. It hits
 * each enemy as a blast does: armor and plates do not stop it. The foam of a hit destroys the enemy shots near it.
 */
export function flyCork(
  state: GameState,
  shot: SpecialShot,
  cork: Cork,
  events: SimEvent[],
): boolean {
  bounceOffEdges(state, shot, cork, events);
  if (shot.age >= CORK_TICKS) return false;
  const { radius, damage, foamRadius } = CHAMPAGNE_CORK;
  const index = state.enemies.findIndex(
    (enemy) =>
      enemy.id !== cork.last && isReachable(enemy) && touchesTarget(enemy, shot.x, shot.y, radius),
  );
  const enemy = state.enemies[index];
  if (enemy === undefined) return true;
  const { power, size } = blastOf(state.player, "cork");
  const blow = damage * power;
  simOf(enemy.kind).push?.(enemy, shot, blow, events);
  if (hurt(state, enemy, damageOf(enemy, "blast", blow), events)) state.enemies.splice(index, 1);
  clearShots(state, { x: shot.x, y: shot.y, radius: foamRadius * size });
  events.push({ type: "cork-bounce", x: shot.x, y: shot.y, hit: true });
  foamAt(state, shot);
  cork.last = enemy.id;
  cork.left -= 1;
  if (cork.left <= 0) return false;
  bounceOff(enemy, shot, cork);
  seek(state, shot, cork);
  return true;
}

/** The cork bursts in a cloud of foam: the same damage in the whole circle. */
export function corkBurst(state: GameState, burst: SpecialBurst, events: SimEvent[]): void {
  const { blastRadius, blastDamage } = CHAMPAGNE_CORK;
  const circle = { x: burst.x, y: burst.y, radius: blastRadius * burst.size };
  blastEnemies(state, circle, () => blastDamage * burst.power, events);
  blastThings(state, circle, events);
}
