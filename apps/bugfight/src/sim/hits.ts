import { bodyOf, CATERPILLAR } from "../content/enemies.ts";
import { GAS_HITS_PER_SECOND, PLAYER } from "../content/tuning.ts";
import { breakArmor, hasPlates } from "./beetles.ts";
import { fuseIsOver, lightChain } from "./caterpillars.ts";
import { earwigStoneDamage, earwigTargetRadius, isArmored } from "./earwigs.ts";
import type { SimEvent } from "./events.ts";
import { TICKS_PER_SECOND } from "./field.ts";
import { dropLoot } from "./loot.ts";
import { PLAYER_HIT_RADIUS, type Enemy, type GameState } from "./state.ts";
import { stinkHurts, stinkOfHurtBug } from "./stink.ts";

/** A touch of the body of an enemy counts only near its center: its legs and wings do not hurt. */
const BODY_PART = 0.8;

function touch(ax: number, ay: number, bx: number, by: number, distance: number): boolean {
  const dx = ax - bx;
  const dy = ay - by;
  return dx * dx + dy * dy < distance * distance;
}

/**
 * Takes hit points from an enemy. Returns true if the enemy is dead. The caller removes it from the state.
 * A dead caterpillar bursts: `blastHits()` makes the burst in the same tick. A hurt stink bug can puff a cloud.
 */
function hurt(state: GameState, enemy: Enemy, damage: number, events: SimEvent[]): boolean {
  // The armor of a beetle takes the damage first.
  if (enemy.kind === "beetle" && breakArmor(enemy, damage, events)) return false;
  const before = enemy.hitPoints;
  enemy.hitPoints -= damage;
  if (enemy.kind === "stinkbug") stinkOfHurtBug(state, enemy, before, events);
  if (enemy.hitPoints <= 0) {
    events.push({ type: "enemy-died", id: enemy.id, kind: enemy.kind, x: enemy.x, y: enemy.y });
    dropLoot(state, enemy.x, enemy.y);
    if (enemy.kind === "caterpillar") state.blasts.push({ x: enemy.x, y: enemy.y });
    return true;
  }
  events.push({ type: "enemy-hit", id: enemy.id });
  return false;
}

/**
 * The gas hurts the enemies. Gas is an area of damage: an enemy in a puff takes damage some times
 * per second, and more puffs on it do not hurt more. The gas cannot crack the armor of a beetle.
 */
export function gasHits(state: GameState, events: SimEvent[]): void {
  const pause = Math.round(TICKS_PER_SECOND / GAS_HITS_PER_SECOND);
  let kept = 0;
  for (const enemy of state.enemies) {
    if (enemy.gasTicks > 0) enemy.gasTicks -= 1;
    const shielded = enemy.kind === "beetle" && hasPlates(enemy);
    if (enemy.state !== "waiting" && enemy.gasTicks === 0 && !shielded) {
      const puff = state.puffs.find((candidate) =>
        touch(candidate.x, candidate.y, enemy.x, enemy.y, candidate.radius + targetRadiusOf(enemy)),
      );
      if (puff !== undefined) {
        enemy.gasTicks = pause;
        if (hurt(state, enemy, puff.damage, events)) continue;
      }
    }
    state.enemies[kept] = enemy;
    kept += 1;
  }
  state.enemies.length = kept;
}

/** The radius in which a weapon or a burst hits an enemy. An earwig with open fans is a larger target. */
function targetRadiusOf(enemy: Enemy): number {
  return enemy.kind === "earwig" ? earwigTargetRadius(enemy) : bodyOf(enemy.kind).radius;
}

/**
 * A stone hurts the first enemy that it touches. Then the stone is gone. The closed wing covers of an earwig
 * take most of its force, with sparks. One stone kills an earwig with open wings.
 */
export function seedHits(state: GameState, events: SimEvent[]): void {
  let kept = 0;
  for (const seed of state.seeds) {
    const index = state.enemies.findIndex(
      (enemy) =>
        enemy.state !== "waiting" &&
        touch(seed.x, seed.y, enemy.x, enemy.y, seed.radius + targetRadiusOf(enemy)),
    );
    const enemy = state.enemies[index];
    if (enemy === undefined) {
      state.seeds[kept] = seed;
      kept += 1;
      continue;
    }
    if (enemy.kind === "earwig" && isArmored(enemy)) {
      events.push({ type: "armor-hit", x: seed.x, y: seed.y });
    }
    const damage = enemy.kind === "earwig" ? earwigStoneDamage(enemy, seed.damage) : seed.damage;
    if (hurt(state, enemy, damage, events)) state.enemies.splice(index, 1);
  }
  state.seeds.length = kept;
}

/**
 * The bursts of the caterpillars. A caterpillar whose fuse is over bursts now. It drops nothing, because no
 * weapon killed it. Each burst hurts all enemies near it. A caterpillar in a burst starts a short fuse:
 * a chain of bursts, one after the other.
 */
export function blastHits(state: GameState, events: SimEvent[]): void {
  let kept = 0;
  for (const enemy of state.enemies) {
    if (enemy.kind === "caterpillar" && fuseIsOver(enemy)) {
      events.push({ type: "enemy-died", id: enemy.id, kind: enemy.kind, x: enemy.x, y: enemy.y });
      state.blasts.push({ x: enemy.x, y: enemy.y });
      continue;
    }
    state.enemies[kept] = enemy;
    kept += 1;
  }
  state.enemies.length = kept;

  for (const blast of state.blasts) {
    events.push({ type: "blast", x: blast.x, y: blast.y });
    let near = 0;
    for (const enemy of state.enemies) {
      // A burst also hurts an earwig with closed armor: the player can use it against the armor.
      const inBlast =
        enemy.state !== "waiting" &&
        touch(blast.x, blast.y, enemy.x, enemy.y, CATERPILLAR.blastRadius + targetRadiusOf(enemy));
      if (inBlast && enemy.kind === "caterpillar") {
        lightChain(enemy);
      } else if (inBlast && hurt(state, enemy, CATERPILLAR.blastDamage, events)) {
        continue;
      }
      state.enemies[near] = enemy;
      near += 1;
    }
    state.enemies.length = near;
  }
}

/** The game is won when the last enemy is dead. */
export function checkWon(state: GameState, events: SimEvent[]): void {
  if (state.enemies.length > 0 || state.over !== null) return;
  state.over = "won";
  events.push({ type: "wave-cleared" });
}

/**
 * A drop or the body of an enemy (for example the sting of a mosquito) hurts Seven: he loses one spot.
 * A burst costs him more spots. Too long a time in the stink clouds costs one spot. Without spots, the game is lost.
 */
export function playerHits(state: GameState, events: SimEvent[]): void {
  const { player } = state;
  if (state.over !== null) return;
  if (player.safeTicks > 0) {
    player.safeTicks -= 1;
    return;
  }
  if (player.immortal) return;

  const drop = state.drops.findIndex((candidate) =>
    touch(candidate.x, candidate.y, player.x, player.y, candidate.radius + PLAYER_HIT_RADIUS),
  );
  const body = state.enemies.some(
    (enemy) =>
      enemy.state !== "waiting" &&
      touch(
        enemy.x,
        enemy.y,
        player.x,
        player.y,
        bodyOf(enemy.kind).radius * BODY_PART + PLAYER_HIT_RADIUS,
      ),
  );
  const blast = state.blasts.some((candidate) =>
    touch(
      candidate.x,
      candidate.y,
      player.x,
      player.y,
      CATERPILLAR.blastRadius + PLAYER_HIT_RADIUS,
    ),
  );
  const stink = stinkHurts(state);
  if (drop === -1 && !body && !blast && !stink) return;

  // The drop that hit Seven is gone.
  if (drop !== -1) state.drops.splice(drop, 1);
  // A hit costs only spots. The fire power stays: the user does not want to lose a level.
  player.spots = Math.max(player.spots - (blast ? CATERPILLAR.blastSpots : 1), 0);
  player.safeTicks = Math.round(PLAYER.safeSeconds * TICKS_PER_SECOND);
  player.stink = 0;
  events.push({ type: "player-hit" });
  if (player.spots <= 0) {
    state.over = "lost";
    player.spraying = false;
    events.push({ type: "player-died" });
  }
}
