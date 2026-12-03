import { isLessonRunning } from "./lesson.ts";
import { CAPSULE, LOOT, MAX_LEVEL } from "../content/tuning.ts";
import type { SimEvent } from "./events.ts";
import { FIELD, TICK_SECONDS, TICKS_PER_SECOND } from "./field.ts";
import { random } from "./random.ts";
import { PLAYER_HIT_RADIUS, type GameState, type Loot } from "./state.ts";

/** The number of grains of a new clump. Most clumps are one grain. A big clump is rare. */
function grainsOf(pick: number): number {
  let rest = pick;
  for (const [grains, share] of LOOT.clumps) {
    if (rest < share) return grains;
    rest -= share;
  }
  return 1;
}

/**
 * A dead enemy drops something at its place, but not each enemy: a weapon capsule (rare),
 * or pollen (about each fourth enemy). The settings "upgrades" and "pollen" of the round make them more or less
 * often.
 */
export function dropLoot(state: GameState, x: number, y: number): void {
  const still = { x, y, prevX: x, prevY: y, bounces: 0, restTicks: 0 };
  // A capsule comes by chance, and for sure after some enemies without one. Thus no game is without capsules.
  state.sinceCapsule += 1;
  const { pollen, upgrades } = state.round;
  if (
    random(state) < CAPSULE.chance * upgrades ||
    state.sinceCapsule >= Math.round(CAPSULE.atLeastEvery / upgrades)
  ) {
    state.sinceCapsule = 0;
    state.loot.push({
      ...still,
      kind: "capsule",
      speedX: 0,
      speedY: -CAPSULE.speed,
      grains: 0,
      radius: CAPSULE.radius,
    });
    return;
  }
  if (random(state) >= LOOT.chance * pollen) return;
  const grains = grainsOf(random(state));
  state.dropped += grains;
  state.loot.push({
    ...still,
    kind: "pollen",
    // The clump pops up a little and flies to a side.
    speedX: (random(state) * 2 - 1) * LOOT.sideSpeed,
    speedY: LOOT.popSpeed,
    grains,
    radius: LOOT.radius + (grains - 1) * LOOT.radiusPerGrain,
  });
}

/**
 * A dead enemy drops a clump of pollen for sure: an aphid of a lesson, a big raindrop. The clump pops straight up.
 */
export function dropPollen(state: GameState, x: number, y: number, grains: number): void {
  state.dropped += grains;
  state.loot.push({
    kind: "pollen",
    x,
    y,
    prevX: x,
    prevY: y,
    bounces: 0,
    restTicks: 0,
    speedX: 0,
    speedY: LOOT.popSpeed,
    grains,
    radius: LOOT.radius + (grains - 1) * LOOT.radiusPerGrain,
  });
}

/**
 * A dead boss drops a shower: a weapon capsule for sure (but none in a game without capsules, as a level of the
 * campaign), and `clumps` clumps of pollen that pop up and fly to the sides. The setting "pollen" of the round makes
 * the shower bigger or smaller.
 */
export function dropShower(state: GameState, x: number, y: number, clumps: number): void {
  const still = { x, y, prevX: x, prevY: y, bounces: 0, restTicks: 0 };
  state.sinceCapsule = 0;
  if (state.round.upgrades > 0) {
    state.loot.push({
      ...still,
      kind: "capsule",
      speedX: 0,
      speedY: -CAPSULE.speed,
      grains: 0,
      radius: CAPSULE.radius,
    });
  }
  const count = Math.max(Math.round(clumps * state.round.pollen), 1);
  for (let clump = 0; clump < count; clump++) {
    const grains = grainsOf(random(state));
    state.dropped += grains;
    state.loot.push({
      ...still,
      kind: "pollen",
      speedX: (random(state) * 2 - 1) * LOOT.sideSpeed * 2.5,
      speedY: LOOT.popSpeed * (1 + random(state)),
      grains,
      radius: LOOT.radius + (grains - 1) * LOOT.radiusPerGrain,
    });
  }
}

/** Seven takes a piece of loot. Pollen is the score. A capsule makes the weapons one level stronger. */
function collect(state: GameState, piece: Loot, events: SimEvent[]): void {
  const { player } = state;
  if (piece.kind === "pollen") {
    state.score += piece.grains;
    events.push({ type: "loot-collected", x: piece.x, y: piece.y, grains: piece.grains });
    return;
  }
  // At the highest level, a capsule is worth some points.
  if (player.level >= MAX_LEVEL) state.score += CAPSULE.scoreAtMaxLevel;
  else player.level += 1;
  events.push({ type: "capsule-collected", x: piece.x, y: piece.y, level: player.level });
}

/** Moves a clump of pollen that falls: it hops at the bottom edge, each time less high, then it lies still. */
function fall(clump: Loot): void {
  const floor = -FIELD.height / 2;
  const wall = FIELD.width / 2;
  clump.speedY -= LOOT.gravity * TICK_SECONDS;
  clump.x += clump.speedX * TICK_SECONDS;
  clump.y += clump.speedY * TICK_SECONDS;
  // The side edges of the field send the clump back.
  if (Math.abs(clump.x) > wall - clump.radius) {
    clump.x = Math.sign(clump.x) * (wall - clump.radius);
    clump.speedX = -clump.speedX;
  }
  if (clump.y > floor + clump.radius || clump.speedY >= 0) return;
  clump.y = floor + clump.radius;
  clump.bounces += 1;
  if (clump.bounces >= LOOT.bounces) {
    clump.speedX = 0;
    clump.speedY = 0;
    clump.restTicks = 1;
  } else {
    clump.speedY = -clump.speedY * LOOT.bounce;
    clump.speedX *= LOOT.bounce;
  }
}

/**
 * Moves each piece of loot for one tick. Pollen falls, hops at the bottom edge some times, lies still
 * for a moment and goes away (in a lesson, it stays until Seven collects it). A capsule sinks slowly and leaves the field at the bottom.
 * Near Seven, each piece flies to him, and he collects a piece that he touches.
 */
export function moveLoot(state: GameState, events: SimEvent[]): void {
  const { player } = state;
  // A dead Seven collects nothing.
  const alive = state.over !== "lost";
  const restTicks = Math.round(LOOT.restSeconds * TICKS_PER_SECOND);
  const bottom = -FIELD.height / 2 - CAPSULE.radius * 2;

  let kept = 0;
  for (const piece of state.loot) {
    piece.prevX = piece.x;
    piece.prevY = piece.y;
    const dx = player.x - piece.x;
    const dy = player.y - piece.y;
    const distance = Math.hypot(dx, dy);

    if (alive && distance < piece.radius + PLAYER_HIT_RADIUS + LOOT.catchDistance) {
      collect(state, piece, events);
      continue;
    }
    if (alive && distance < LOOT.magnetDistance) {
      // The magnet: the piece flies straight to Seven.
      const part = Math.min((LOOT.magnetSpeed * TICK_SECONDS) / distance, 1);
      piece.x += dx * part;
      piece.y += dy * part;
    } else if (piece.kind === "capsule") {
      piece.y += piece.speedY * TICK_SECONDS;
      if (piece.y < bottom) continue;
    } else if (piece.restTicks > 0) {
      // In a lesson, pollen lies until Seven collects it: the step "collect" needs it.
      if (!isLessonRunning(state)) {
        piece.restTicks += 1;
        if (piece.restTicks > restTicks) continue;
      }
    } else {
      fall(piece);
    }
    state.loot[kept] = piece;
    kept += 1;
  }
  state.loot.length = kept;
}
