import { blastEnemies } from "./blast-circle.ts";
import { isReachable, isUnderWater } from "./enemy-kinds.ts";
import { bodyOf } from "../content/enemies.ts";
import { ofStep, SEED_SHOOTER, seedsOf } from "../content/weapons.ts";
import { isCoatProof } from "./boss.ts";
import { SETTLE_TICKS } from "./cocoons.ts";
import { ticksOf } from "./enemy-helpers.ts";
import type { SimEvent } from "./events.ts";
import { hurt } from "./hits.ts";
import type { Enemy, GameState, Seed } from "./state.ts";

/**
 * What the coating of the stones leaves on an enemy (the fork of chapter 5, `SeedCoat`). It comes on top of each kind of
 * stone. Chili sets the enemy on fire: the fire burns in pulses until it is out, and a new hit only starts its time again.
 * Resin sticks the enemy and splashes on the enemies near it: they move and attack slower for a short time.
 * `moveEnemies()` asks `movesNow()`.
 */

const { chili: CHILI, resin: RESIN } = SEED_SHOOTER;
const PULSE_TICKS = ticksOf(CHILI.pulseSeconds);

/**
 * A stone with chili hit the enemy: it burns, or it burns again for the full time. A boss does not burn (the user's wish,
 * 2026-12-10). Returns true if the enemy burns.
 */
export function ignite(state: GameState, enemy: Enemy): boolean {
  const { level, coatStep } = state.player;
  // Only the strength counts: the double barrel lights the same fire as the long one.
  const stone = seedsOf(level).damage;
  const damage = stone * ofStep(CHILI.burn, coatStep);
  return setFire(
    state,
    enemy,
    damage,
    coatStep >= CHILI.flare.step ? stone * CHILI.flare.damage : damage,
  );
}

/**
 * Sets the enemy on fire: each pulse does this damage, and the last one does `last`. An enemy burns only once: a second
 * fire starts the time again, and the stronger one of the two burns on. Returns true if the enemy burns.
 */
export function setFire(state: GameState, enemy: Enemy, damage: number, last = damage): boolean {
  if (isCoatProof(enemy.kind)) return false;
  const burn = state.burns.find((candidate) => candidate.id === enemy.id);
  if (burn === undefined) {
    state.burns.push({ id: enemy.id, damage, last, left: CHILI.pulses, pulseTicks: PULSE_TICKS });
    return true;
  }
  burn.damage = Math.max(burn.damage, damage);
  burn.last = Math.max(burn.last, last);
  // The next pulse comes at its time: hits in a quick row do not hold the fire back.
  burn.left = CHILI.pulses;
  return true;
}

/**
 * Resin hit the enemy: it sticks for the time of the step, or longer if it stuck longer already. A boss does not stick
 * (the user's wish, 2026-12-10). Returns true if the enemy sticks.
 */
export function stick(state: GameState, enemy: Enemy): boolean {
  if (isCoatProof(enemy.kind)) return false;
  const ticks = ticksOf(ofStep(RESIN.seconds, state.player.coatStep));
  const sticky = state.sticky.find((candidate) => candidate.id === enemy.id);
  if (sticky === undefined) state.sticky.push({ id: enemy.id, ticks, carry: 0, hits: 0 });
  else sticky.ticks = Math.max(sticky.ticks, ticks);
  return true;
}

/** Counts a stone with resin on an enemy that sticks. With the last step, the resin gets hard at the hit `stiff.hits`. */
function stiffen(state: GameState, enemy: Enemy, events: SimEvent[]): void {
  const sticky = state.sticky.find(({ id }) => id === enemy.id);
  if (sticky === undefined || state.player.coatStep < RESIN.stiff.step) return;
  sticky.hits += 1;
  if (sticky.hits < RESIN.stiff.hits || state.stiff.some(({ id }) => id === enemy.id)) return;
  state.stiff.push({
    id: enemy.id,
    ticks: ticksOf(RESIN.stiff.seconds),
    settleTicks: SETTLE_TICKS,
  });
  events.push({ type: "resin-hard", x: enemy.x, y: enemy.y });
}

/** True while the enemy stands still in hard resin. */
export function isStiff(state: GameState, enemy: Enemy): boolean {
  return state.stiff.some(({ id, ticks }) => id === enemy.id && ticks > 0);
}

/**
 * A stone with resin hit the enemy (also a boss, or an enemy that died of it): the resin splashes, and the enemies near it stick
 * as long as the hit one.
 */
export function splash(state: GameState, seed: Seed, hit: Enemy, events: SimEvent[]): void {
  const radius = RESIN.splash;
  if (hit.hitPoints > 0 && stick(state, hit)) stiffen(state, hit, events);
  for (const enemy of state.enemies) {
    if (enemy.id === hit.id || enemy.hitPoints <= 0 || !isReachable(enemy)) continue;
    const near = Math.hypot(enemy.x - seed.x, enemy.y - seed.y);
    if (near < radius + bodyOf(enemy.kind).radius) stick(state, enemy);
  }
  events.push({ type: "seed-stick", x: seed.x, y: seed.y, radius });
}

/**
 * Each fire burns for one tick. A fire on a dead enemy is gone; an enemy that the fire kills is gone too. An enemy that
 * dives into the pond puts its fire out.
 */
export function burnEnemies(state: GameState, events: SimEvent[]): void {
  let kept = 0;
  for (const burn of state.burns) {
    const index = state.enemies.findIndex((enemy) => enemy.id === burn.id);
    const enemy = state.enemies[index];
    if (enemy === undefined) continue;
    // Water puts out a fire: an enemy that dives burns no more.
    if (isUnderWater(enemy)) continue;
    burn.pulseTicks -= 1;
    if (burn.pulseTicks <= 0 && burn.left > 0) {
      burn.pulseTicks = PULSE_TICKS;
      burn.left -= 1;
      const damage = burn.left === 0 ? burn.last : burn.damage;
      if (damage > burn.damage) events.push({ type: "fire-flare", x: enemy.x, y: enemy.y });
      if (hurt(state, enemy, damage, events)) {
        state.enemies.splice(index, 1);
        continue;
      }
    }
    if (burn.left <= 0) continue;
    state.burns[kept] = burn;
    kept += 1;
  }
  state.burns.length = kept;
}

/** The resin on each enemy dries for one tick. The resin of a dead enemy is gone. */
export function drySticky(state: GameState): void {
  let kept = 0;
  for (const sticky of state.sticky) {
    sticky.ticks -= 1;
    if (sticky.ticks <= 0) continue;
    if (!state.enemies.some((enemy) => enemy.id === sticky.id)) continue;
    state.sticky[kept] = sticky;
    kept += 1;
  }
  state.sticky.length = kept;
  // The list keeps an enemy after its time: the resin gets hard on it only once.
  state.stiff = state.stiff.filter(({ id }) => state.enemies.some((enemy) => enemy.id === id));
  for (const stiff of state.stiff) {
    if (stiff.ticks > 0) stiff.ticks -= 1;
    else stiff.settleTicks = Math.max(stiff.settleTicks - 1, 0);
  }
}

/** The share of its speed that an enemy has: less while it sticks, and none in hard resin. */
export function speedShare(state: GameState, enemy: Enemy): number {
  if (isStiff(state, enemy)) return 0;
  return state.sticky.some((sticky) => sticky.id === enemy.id) ? RESIN.slow : 1;
}

/**
 * True if the enemy moves in this tick. A sticky enemy saves its share of a move in each tick, and moves when it has a
 * full move: at half the speed, it moves in each second tick. All of it is slower: its way and its times.
 */
export function movesNow(state: GameState, enemy: Enemy): boolean {
  const sticky = state.sticky.find((candidate) => candidate.id === enemy.id);
  if (sticky === undefined) return true;
  sticky.carry += speedShare(state, enemy);
  if (sticky.carry < 1) return false;
  sticky.carry -= 1;
  return true;
}

/**
 * A blast stone of the finale drum bursts: each enemy in its radius takes `damage` times the damage of the stone, as from
 * the other blasts of Seven: a boss in its cry takes none. A kill gives the refill drum nothing: the two drums are two
 * ways.
 */
export function finaleBlast(state: GameState, seed: Seed, events: SimEvent[]): void {
  const { radius, damage } = SEED_SHOOTER.drums.finale;
  const { x, y } = seed;
  events.push({ type: "finale-blast", x, y });
  blastEnemies(state, { x, y, radius }, () => seed.damage * damage, events);
}
