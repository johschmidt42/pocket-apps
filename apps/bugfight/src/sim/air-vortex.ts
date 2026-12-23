import { AIR_VORTEX } from "../content/weapons.ts";
import { blastEnemies, blastThings } from "./blast-circle.ts";
import { isBoss } from "./boss.ts";
import { cocoonOf } from "./cocoons.ts";
import { ticksOf } from "./enemy-helpers.ts";
import { isReachable, simOf } from "./enemy-kinds.ts";
import { isShot } from "./enemy-shots.ts";
import type { SimEvent } from "./events.ts";
import { TICK_SECONDS } from "./field.ts";
import { damageOf, hurt, targetRadiusOf } from "./hits.ts";
import type { Drop, Enemy, GameState, SpecialBurst, Vortex } from "./state.ts";
import { hasFeature } from "./upgrades.ts";

// PROTOTYPE (2026-12-21): the air vortex, a special weapon (`AIR_VORTEX` in `content/weapons.ts`). It pulls as a
// gravity. The enemy shots in it fall fast into its eye, on a spiral, and are gone there. The enemies in it are held (a
// cocoon with `held`): they circle around the eye and take damage. When the vortex is over, they glide back to their path
// (`settleShare()` in `sim/cocoons.ts`). A boss does not circle: near the eye, it takes the damage.

export const VORTEX_TICKS = ticksOf(AIR_VORTEX.staySeconds);
/** The vortex hurts its enemies in steps of this time: one hit at each step, not one in each tick. */
const BITE_TICKS = ticksOf(AIR_VORTEX.biteSeconds);
const SETTLE_TICKS = ticksOf(0.5);
/** The last step of the vortex: it pulls its enemies into the eye in this time before its end. */
const PULL_TICKS = ticksOf(AIR_VORTEX.implosion.pullSeconds);

/** How far the vortex with the last step is in its last pull: 0 before it, 1 at the burst. */
export function implosionPart(state: Pick<GameState, "player">, age: number): number {
  if (!hasFeature(state.player, "vortex")) return 0;
  return Math.min(Math.max(1 - (VORTEX_TICKS - age) / PULL_TICKS, 0), 1);
}

/** The vortex bursts in its eye (its last step). */
function implode(state: GameState, { x, y, size, power }: Vortex, events: SimEvent[]): void {
  const { radius, damage } = AIR_VORTEX.implosion;
  events.push({ type: "vortex-imploded", x, y, size });
  const circle = { x, y, radius: radius * size };
  blastEnemies(state, circle, () => damage * power, events);
  blastThings(state, circle, events);
}

/** The gust lands: a vortex opens at the place of its burst. */
export function openVortex(state: GameState, { x, y, size, power }: SpecialBurst): void {
  state.vortices.push({ x, y, age: 0, size, power });
}

/** The enemy is caught in the vortex: it is held until the vortex is over. Silk on it stays silk. */
function hold(state: GameState, enemy: Enemy, ticks: number): void {
  const cocoon = cocoonOf(state, enemy.id);
  if (cocoon === undefined) {
    state.cocoons.push({ id: enemy.id, wrapTicks: ticks, settleTicks: SETTLE_TICKS, held: true });
    return;
  }
  cocoon.wrapTicks = Math.max(cocoon.wrapTicks, ticks);
}

/**
 * The pull of the vortex on an enemy shot: it falls to the eye, faster near it, and turns around it. Returns false if
 * the shot is in the eye: then it is gone. A drop that is not a shot (`isShot()`) and a shot out of the pull stay as
 * they are.
 */
function pullShot(vortex: Vortex, drop: Drop): boolean {
  if (!isShot(drop)) return true;
  const dx = vortex.x - drop.x;
  const dy = vortex.y - drop.y;
  const distance = Math.hypot(dx, dy);
  const reach = AIR_VORTEX.pullRadius * vortex.size;
  if (distance >= reach) return true;
  if (distance < AIR_VORTEX.eye) return false;
  const near = 1 - distance / reach;
  const fall = AIR_VORTEX.fall * (1 + 2 * near);
  const spin = AIR_VORTEX.spin * (0.5 + near);
  const inX = dx / distance;
  const inY = dy / distance;
  // To the eye, and a quarter turn from there: the vortex turns against the clock (+y is up), as the enemies do.
  drop.speedX = inX * fall + inY * spin;
  drop.speedY = inY * fall - inX * spin;
  return true;
}

/** One enemy in one vortex for one tick: it circles and takes damage. True if it died. */
function swirl(
  state: GameState,
  vortex: Vortex,
  enemy: Enemy,
  left: number,
  bite: number | null,
  events: SimEvent[],
): boolean {
  const dx = enemy.x - vortex.x;
  const dy = enemy.y - vortex.y;
  const distance = Math.hypot(dx, dy);
  if (isBoss(enemy)) {
    const near = distance < AIR_VORTEX.bossRadius * vortex.size + targetRadiusOf(enemy);
    return near && bite !== null && hurt(state, enemy, damageOf(enemy, "blast", bite), events);
  }
  if (distance >= AIR_VORTEX.pullRadius * vortex.size) return false;
  if (simOf(enemy.kind).rooted)
    return bite !== null && hurt(state, enemy, damageOf(enemy, "blast", bite), events);
  hold(state, enemy, left);
  // It goes to its circle and turns on it.
  const pull = implosionPart(state, vortex.age);
  const orbit = AIR_VORTEX.orbit * vortex.size * (1 - 0.85 * pull ** 2);
  const step = AIR_VORTEX.slideSpeed * TICK_SECONDS * (pull > 0 ? 2 : 1);
  const radius =
    distance > orbit ? Math.max(distance - step, orbit) : Math.min(distance + step, orbit);
  const angle = Math.atan2(dy, dx) + (AIR_VORTEX.orbitSpeed * TICK_SECONDS) / Math.max(radius, 30);
  enemy.x = vortex.x + Math.cos(angle) * radius;
  enemy.y = vortex.y + Math.sin(angle) * radius;
  return bite !== null && hurt(state, enemy, damageOf(enemy, "blast", bite), events);
}

/** The vortices for one tick: they pull the shots and the enemies, hurt the enemies, and blow out at their end. */
export function moveVortices(state: GameState, events: SimEvent[]): void {
  if (state.vortices.length === 0) return;
  for (const vortex of state.vortices) {
    vortex.age += 1;
    const left = VORTEX_TICKS - vortex.age;
    if (left <= 0) {
      if (hasFeature(state.player, "vortex")) implode(state, vortex, events);
      else events.push({ type: "vortex-closed", x: vortex.x, y: vortex.y });
      continue;
    }
    state.drops = state.drops.filter((drop) => pullShot(vortex, drop));
    const bite = vortex.age % BITE_TICKS === 0 ? AIR_VORTEX.biteDamage * vortex.power : null;
    let kept = 0;
    for (const enemy of state.enemies) {
      if (isReachable(enemy) && swirl(state, vortex, enemy, left, bite, events)) continue;
      state.enemies[kept] = enemy;
      kept += 1;
    }
    state.enemies.length = kept;
  }
  state.vortices = state.vortices.filter((vortex) => vortex.age < VORTEX_TICKS);
}
