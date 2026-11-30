import { bodyOf, CATERPILLAR, EARWIG, WEAVER } from "../content/enemies.ts";
import { GAS_HITS_PER_SECOND, MUZZLE_Y, PLAYER } from "../content/tuning.ts";
import { BURNING_GLASS, DANDELION, lensOf } from "../content/weapons.ts";
import { breakArmor, hasPlates } from "./beetles.ts";
import { fuseIsOver, lightChain } from "./caterpillars.ts";
import { isWrapped } from "./cocoons.ts";
import { earwigStoneDamage, earwigTargetRadius, isArmored } from "./earwigs.ts";
import type { SimEvent } from "./events.ts";
import { FIELD, TICK_SECONDS, TICKS_PER_SECOND } from "./field.ts";
import { dropLoot } from "./loot.ts";
import { enrageWasps } from "./wasps.ts";
import { PLAYER_HIT_RADIUS, type Enemy, type GameState } from "./state.ts";
import { stinkHurts, stinkOfHurtBug } from "./stink.ts";
import { catchSeed, dropWeb, tearCell, webInBeam } from "./webs.ts";

/** A touch of the body of an enemy counts only near its center: its legs and wings do not hurt. */
const BODY_PART = 0.8;

/** True if the two points are nearer than `distance`. */
export function touch(ax: number, ay: number, bx: number, by: number, distance: number): boolean {
  const dx = ax - bx;
  const dy = ay - by;
  return dx * dx + dy * dy < distance * distance;
}

/**
 * Takes hit points from an enemy. Returns true if the enemy is dead. The caller removes it from the state.
 * A dead caterpillar bursts: `blastHits()` makes the burst in the same tick. A hurt stink bug can puff a cloud.
 */
export function hurt(state: GameState, enemy: Enemy, damage: number, events: SimEvent[]): boolean {
  // The armor of a beetle takes the damage first.
  if (enemy.kind === "beetle" && breakArmor(enemy, damage, events)) return false;
  const before = enemy.hitPoints;
  enemy.hitPoints -= damage;
  if (enemy.kind === "stinkbug") stinkOfHurtBug(state, enemy, before, events);
  if (enemy.hitPoints <= 0) {
    events.push({ type: "enemy-died", id: enemy.id, kind: enemy.kind, x: enemy.x, y: enemy.y });
    dropLoot(state, enemy.x, enemy.y);
    if (enemy.kind === "caterpillar") state.blasts.push({ x: enemy.x, y: enemy.y });
    // A broken nest makes its wasps angry.
    if (enemy.kind === "nest") enrageWasps(state, enemy.id);
    // A dead weaver leaves its web: the web tears loose.
    if (enemy.kind === "weaver") dropWeb(state, enemy.id);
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
    // The gas cannot crack the plates of a beetle. A stink bug does not care about the citronella: its own stink is
    // stronger (the user's wish).
    const shielded = (enemy.kind === "beetle" && hasPlates(enemy)) || enemy.kind === "stinkbug";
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
export function targetRadiusOf(enemy: Enemy): number {
  return enemy.kind === "earwig" ? earwigTargetRadius(enemy) : bodyOf(enemy.kind).radius;
}

/** A shot that flies until it touches an enemy: a stone or a seed of the "Pusteblume". */
type Shot = { x: number; y: number };

/** How the shots of one weapon hit. */
type ShotRules<T extends Shot> = {
  /** The radius of the shot. */
  radius: (shot: T) => number;
  /** Pushes the events of a hit on the enemy and returns the damage of the hit. */
  strike: (shot: T, enemy: Enemy) => number;
  /** True if something else catches a shot that touches no enemy: then the shot is gone too. */
  caught?: (shot: T) => boolean;
};

/**
 * Each shot hurts the first enemy that it touches. Then the shot is gone. A shot that touches no enemy stays in the
 * list, unless `caught` stops it.
 */
function shotHits<T extends Shot>(
  state: GameState,
  shots: T[],
  rules: ShotRules<T>,
  events: SimEvent[],
): void {
  let kept = 0;
  for (const shot of shots) {
    const index = state.enemies.findIndex(
      (enemy) =>
        enemy.state !== "waiting" &&
        touch(shot.x, shot.y, enemy.x, enemy.y, rules.radius(shot) + targetRadiusOf(enemy)),
    );
    const enemy = state.enemies[index];
    if (enemy === undefined) {
      if (rules.caught?.(shot) === true) continue;
      shots[kept] = shot;
      kept += 1;
      continue;
    }
    if (hurt(state, enemy, rules.strike(shot, enemy), events)) state.enemies.splice(index, 1);
  }
  shots.length = kept;
}

/**
 * A stone hurts the first enemy that it touches. Then the stone is gone. The closed wing covers of an earwig
 * take most of its force, with sparks. One stone kills an earwig with open wings. A web of an orb weaver catches a
 * stone: it sticks there and tears the web a little. A stone flies through a hole in the web.
 */
export function seedHits(state: GameState, events: SimEvent[]): void {
  shotHits(
    state,
    state.seeds,
    {
      radius: (seed) => seed.radius,
      strike: (seed, enemy) => {
        if (enemy.kind === "earwig" && isArmored(enemy)) {
          events.push({ type: "armor-hit", x: seed.x, y: seed.y });
        }
        return enemy.kind === "earwig" ? earwigStoneDamage(enemy, seed.damage) : seed.damage;
      },
      caught: (seed) => catchSeed(state, seed, events),
    },
    events,
  );
}

/**
 * A seed of the "Pusteblume" hurts the first enemy that it touches. Then the seed is gone. A seed is soft: the closed
 * wing covers of an earwig and the plates of a beetle take most of it. A seed goes through the web of an orb weaver:
 * the fine fluff slips through the mesh, as the gas does.
 */
export function fluffHits(state: GameState, events: SimEvent[]): void {
  shotHits(
    state,
    state.fluffs,
    {
      radius: () => DANDELION.radius,
      strike: (fluff, enemy) => {
        events.push({ type: "fluff-hit", x: fluff.x, y: fluff.y });
        let damage = fluff.damage;
        if (enemy.kind === "earwig" && isArmored(enemy)) damage *= EARWIG.armorFactor;
        if (enemy.kind === "beetle" && hasPlates(enemy)) damage *= DANDELION.plateShare;
        return damage;
      },
    },
    events,
  );
}

/** The beam of the "Brennglas" ends a little over the top of the field. */
const BEAM_TOP = FIELD.height / 2 + 40;

/**
 * The beam of the "Brennglas" in this tick. It goes straight up from the lens and stops at the first enemy whose
 * body touches its line. It burns this enemy some times per second. While it stays on the same enemy, the focus
 * grows and the beam burns more. A new target starts with no focus. The closed wing covers of an earwig take most
 * of the heat, as they take most of the force of a stone. The beam also stops at a web of an orb weaver and burns
 * through its threads: the focus works there too. A hole lets the beam through.
 */
export function beamHits(state: GameState, events: SimEvent[]): void {
  const { player } = state;
  if (!player.burning || state.over === "lost") {
    state.beam = null;
    return;
  }
  const lens = lensOf(player.level);
  const fromY = player.y + MUZZLE_Y;
  let index = -1;
  let toY = BEAM_TOP;
  state.enemies.forEach((enemy, candidate) => {
    const radius = targetRadiusOf(enemy);
    const inLine = Math.abs(enemy.x - player.x) < radius + lens.halfWidth;
    // The beam stops at the near edge of the body.
    const hitY = enemy.y - radius * 0.6;
    if (enemy.state === "waiting" || !inLine || enemy.y + radius < fromY || hitY >= toY) return;
    index = candidate;
    toY = Math.max(hitY, fromY);
  });
  // A web nearer than the enemy stops the beam.
  const silk = webInBeam(state, player.x, fromY);
  const web = silk !== null && silk.y < toY ? silk : null;
  if (web !== null) toY = web.y;
  const enemy = web === null ? state.enemies[index] : undefined;
  const last = state.beam;
  const target = enemy?.id ?? null;
  const webCell = web === null ? null : { web: web.web.id, cell: web.cell };
  const same =
    last !== null &&
    last.target === target &&
    last.webCell?.web === webCell?.web &&
    last.webCell?.cell === webCell?.cell;
  const focus =
    (target === null && webCell === null) || !same
      ? 0
      : Math.min(last.focus + TICK_SECONDS / lens.focusSeconds, 1);
  const burnTicks = same ? last.burnTicks - 1 : 0;
  state.beam = {
    x: player.x,
    fromY,
    toY,
    halfWidth: lens.halfWidth,
    target,
    webCell,
    focus,
    burnTicks,
  };
  if ((enemy === undefined && web === null) || burnTicks > 0) return;

  state.beam.burnTicks = Math.round(TICKS_PER_SECOND / BURNING_GLASS.burnsPerSecond);
  const share = BURNING_GLASS.coolShare + (1 - BURNING_GLASS.coolShare) * focus;
  const burn = (lens.damage * share) / BURNING_GLASS.burnsPerSecond;
  if (web !== null) {
    // Silk burns well.
    tearCell(web.web, web.cell, burn * WEAVER.beamBurn, { x: player.x, y: toY }, events);
    return;
  }
  if (enemy === undefined) return;
  const damage = enemy.kind === "earwig" ? earwigStoneDamage(enemy, burn) : burn;
  if (hurt(state, enemy, damage, events)) state.enemies.splice(index, 1);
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
  // A wrapped enemy cannot attack: its body in the silk does not hurt.
  const body = state.enemies.some(
    (enemy) =>
      enemy.state !== "waiting" &&
      !isWrapped(state, enemy) &&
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
