import { blastEnemies } from "./blast-circle.ts";
import { isReachable, isUnderWater, simOf } from "./enemy-kinds.ts";
import { bodyOf } from "../content/enemies.ts";
import { ofStep, SEED_SHOOTER } from "../content/weapons.ts";
import { isCoatProof } from "./boss.ts";
import { ticksOf } from "./enemy-helpers.ts";
import type { SimEvent } from "./events.ts";
import { TICKS_PER_SECOND } from "./field.ts";
import { hurt } from "./hits.ts";
import type { Enemy, GameState, Seed } from "./state.ts";

/**
 * What the coating of the stones leaves on an enemy (the fork of chapter 4, `SeedCoat`). It comes on top of each kind of
 * stone. Chili sets the enemy on fire: each hit adds to the fire, and the fire burns its damage in pulses until it is out.
 * With more steps, it burns stronger, and it jumps from a dead enemy to the next ones. Resin sticks the enemy and splashes
 * on the enemies near it: they move and attack slower for a short time, and stones hurt them more. `moveEnemies()` asks
 * `movesNow()`.
 */

const BURN_TICKS = ticksOf(SEED_SHOOTER.chili.seconds);
const PULSE_TICKS = Math.round(TICKS_PER_SECOND / SEED_SHOOTER.chili.pulsesPerSecond);
const STICKY_TICKS = ticksOf(SEED_SHOOTER.resin.seconds);
const SPLASH_TICKS = ticksOf(SEED_SHOOTER.resin.splashSeconds);

/**
 * A stone with chili and this damage hit the enemy: its fire gets more, and burns again for its full time. A boss does not
 * burn (the user's wish, 2026-12-10). Returns true if the enemy burns.
 */
export function ignite(state: GameState, enemy: Enemy, damage: number): boolean {
  const added = damage * ofStep(SEED_SHOOTER.chili.burn, state.player.coatStep);
  return setFire(state, enemy, added, damage);
}

/**
 * Sets the enemy on fire: the fire burns this damage. `stone` is the damage of its chili stone; a fire with 0 (of a
 * snowberry) does not jump. Returns true if the enemy burns.
 */
export function setFire(state: GameState, enemy: Enemy, added: number, stone: number): boolean {
  if (isCoatProof(enemy.kind)) return false;
  const burn = state.burns.find((candidate) => candidate.id === enemy.id);
  if (burn === undefined) {
    state.burns.push({
      id: enemy.id,
      damage: added,
      stone,
      ticks: BURN_TICKS,
      pulseTicks: PULSE_TICKS,
    });
    return true;
  }
  burn.damage += added;
  burn.stone = Math.max(burn.stone, stone);
  burn.ticks = BURN_TICKS;
  return true;
}

/**
 * An enemy died in the fire: from the step 2 of the chili on, the fire jumps to the nearest enemies that do not burn
 * yet. `hurt()` calls it for each dead enemy.
 */
export function jumpFire(state: GameState, dead: Enemy, events: SimEvent[]): void {
  const burn = state.burns.find((candidate) => candidate.id === dead.id);
  if (burn === undefined || burn.stone <= 0) return;
  const { jumps, jumpReach, jumpBurn } = SEED_SHOOTER.chili;
  const near = state.enemies
    .filter(
      (enemy, index, all) =>
        enemy.id !== dead.id &&
        enemy.hitPoints > 0 &&
        isReachable(enemy) &&
        simOf(enemy.kind).solid?.(enemy) !== true &&
        !state.burns.some(({ id }) => id === enemy.id) &&
        // While a weapon goes through the list of the enemies, one of them can stand in it two times.
        all.findIndex(({ id }) => id === enemy.id) === index,
    )
    .map((enemy) => ({ enemy, distance: Math.hypot(enemy.x - dead.x, enemy.y - dead.y) }))
    .filter(({ distance }) => distance < jumpReach)
    .sort((one, other) => one.distance - other.distance)
    .slice(0, ofStep(jumps, state.player.coatStep));
  for (const { enemy } of near) {
    if (!ignite(state, enemy, burn.stone * jumpBurn)) continue;
    events.push({ type: "fire-jump", fromX: dead.x, fromY: dead.y, x: enemy.x, y: enemy.y });
  }
}

/**
 * Resin hit the enemy: it sticks for this number of ticks, or longer if it stuck longer already. A boss does not stick
 * (the user's wish, 2026-12-10). Returns true if the enemy sticks.
 */
export function stick(state: GameState, enemy: Enemy, ticks = STICKY_TICKS): boolean {
  if (isCoatProof(enemy.kind)) return false;
  const sticky = state.sticky.find((candidate) => candidate.id === enemy.id);
  if (sticky === undefined) state.sticky.push({ id: enemy.id, ticks, carry: 0 });
  else sticky.ticks = Math.max(sticky.ticks, ticks);
  return true;
}

/** The radius of the splash of the resin: more with each step of the way. */
export function splashRadius({ player }: GameState): number {
  return ofStep(SEED_SHOOTER.resin.splash, player.coatStep);
}

/**
 * A stone with resin hit the enemy (also a boss, or an enemy that died of it): the resin splashes, and the enemies near it stick
 * a little.
 */
export function splash(state: GameState, seed: Seed, hit: Enemy, events: SimEvent[]): void {
  const radius = splashRadius(state);
  if (hit.hitPoints > 0) stick(state, hit);
  for (const enemy of state.enemies) {
    if (enemy.id === hit.id || enemy.hitPoints <= 0 || !isReachable(enemy)) continue;
    const near = Math.hypot(enemy.x - seed.x, enemy.y - seed.y);
    if (near < radius + bodyOf(enemy.kind).radius) stick(state, enemy, SPLASH_TICKS);
  }
  events.push({ type: "seed-stick", x: seed.x, y: seed.y, radius });
}

/** This many times the damage of a stone hurts the enemy: more while it sticks. */
export function stickyFactor(state: GameState, enemy: Enemy): number {
  return state.sticky.some(({ id }) => id === enemy.id)
    ? ofStep(SEED_SHOOTER.resin.more, state.player.coatStep)
    : 1;
}

/**
 * Each fire burns for one tick. At each pulse, it does a part of its damage: the damage that is left, shared over the
 * pulses that are left. A fire on a dead enemy is gone; an enemy that the fire kills is gone too. An enemy that dives into
 * the pond puts its fire out.
 */
export function burnEnemies(state: GameState, events: SimEvent[]): void {
  let kept = 0;
  for (const burn of state.burns) {
    const index = state.enemies.findIndex((enemy) => enemy.id === burn.id);
    const enemy = state.enemies[index];
    if (enemy === undefined) continue;
    // Water puts out a fire: an enemy that dives burns no more.
    if (isUnderWater(enemy)) continue;
    burn.ticks -= 1;
    burn.pulseTicks -= 1;
    if (burn.pulseTicks <= 0 || burn.ticks <= 0) {
      burn.pulseTicks = PULSE_TICKS;
      const pulses = Math.max(Math.ceil(burn.ticks / PULSE_TICKS), 1);
      const damage = burn.ticks <= 0 ? burn.damage : burn.damage / pulses;
      burn.damage -= damage;
      if (hurt(state, enemy, damage, events)) {
        state.enemies.splice(index, 1);
        continue;
      }
    }
    if (burn.ticks <= 0) continue;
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
}

/** The share of its speed that an enemy has: less while it sticks. */
export function speedShare(state: GameState, enemy: Enemy): number {
  return state.sticky.some((sticky) => sticky.id === enemy.id) ? SEED_SHOOTER.resin.slow : 1;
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
