import { GUARD, type GuardGroup } from "../content/enemies.ts";
import {
  ABOVE_FIELD,
  backFromTop,
  RETRY_SECONDS,
  rowX,
  setState,
  ticksOf,
  type Countdown,
  type Point,
} from "./enemy-helpers.ts";
import { FIELD, TICK_SECONDS } from "./field.ts";
import type { Enemy, GameState, Guard } from "./state.ts";
import { aimPointOf } from "./target.ts";

// The guard ant ("Wächterameise"): a flying ant in armor. It floats in a loose row, as the rose chafer does. Its own
// attack is the armored ball: it curls up, glints, and bounces through the field as a pinball, off the edges. See
// `GUARD` in `content/enemies.ts`.

/** Adds the guard ants of a wave to the list. They wait over the top edge, over their places. */
export function addGuards(group: GuardGroup, enemies: Enemy[]): void {
  for (let slot = 0; slot < group.count; slot++) {
    const x = rowX(group.count, GUARD.rowWidth, slot);
    enemies.push({
      kind: "guard",
      id: enemies.length + 1,
      x,
      y: ABOVE_FIELD,
      prevX: x,
      prevY: ABOVE_FIELD,
      hitPoints: GUARD.hitPoints,
      state: "waiting",
      stateTicks: 0,
      delayTicks: ticksOf(slot * GUARD.entryGapSeconds),
      gasTicks: 0,
      slot,
      speedX: 0,
      speedY: 0,
      fromX: x,
      fromY: ABOVE_FIELD,
    });
  }
}

/** The place of a guard in its row at a tick. Each one floats a little around it, in its own rhythm. */
export function guardPlaceOf(group: GuardGroup, guard: Guard, tick: number): Point {
  const time = tick * TICK_SECONDS;
  return {
    x:
      rowX(group.count, GUARD.rowWidth, guard.slot) +
      Math.sin(time * 0.6 + guard.slot * 1.7) * GUARD.floatX,
    y: group.top + Math.sin(time * 1.1 + guard.slot * 2.1) * GUARD.floatY,
  };
}

/** True while it is a ball: it curls up or rolls. Then nothing hurts it. */
export function isBall(guard: Guard): boolean {
  return guard.state === "curling" || guard.state === "rolling";
}

/** True while its body does not hurt Seven: dazed, and at the start of its way back. */
export function isGuardHarmless(guard: Guard): boolean {
  return (
    guard.state === "dazed" ||
    (guard.state === "returning" && guard.stateTicks < ticksOf(GUARD.returnHarmlessSeconds))
  );
}

/** The part of the damage of a hit that it takes: none as a ball, all when it is dazed, else what its armor lets through. */
export function guardDamage(guard: Guard, damage: number): number {
  if (isBall(guard)) return 0;
  return guard.state === "dazed" ? damage : damage * GUARD.armor;
}

/** True if one more guard may curl up: only a few roll at the same time. */
function mayRoll(state: GameState): boolean {
  let rolling = 0;
  for (const enemy of state.enemies) {
    if (enemy.kind === "guard" && isBall(enemy)) rolling += 1;
  }
  return rolling < GUARD.mostRolling;
}

/** It starts to roll: at Seven. On Seven itself, it rolls straight down. */
function startRoll(state: GameState, guard: Guard): void {
  const target = aimPointOf(state, guard);
  const dx = target.x - guard.x;
  const dy = target.y - guard.y;
  const distance = Math.hypot(dx, dy);
  guard.speedX = distance < 1 ? 0 : (dx / distance) * GUARD.rollSpeed;
  guard.speedY = distance < 1 ? -GUARD.rollSpeed : (dy / distance) * GUARD.rollSpeed;
  setState(guard, "rolling");
}

/** Its roll in one tick: straight on, and off each edge of the field it bounces, as a pinball. */
function roll(guard: Guard): void {
  guard.x += guard.speedX * TICK_SECONDS;
  guard.y += guard.speedY * TICK_SECONDS;
  const maxX = FIELD.width / 2 - GUARD.ballRadius;
  const maxY = FIELD.height / 2 - GUARD.ballRadius;
  if (Math.abs(guard.x) > maxX) {
    guard.x = Math.sign(guard.x) * maxX;
    guard.speedX = -guard.speedX;
  }
  if (Math.abs(guard.y) > maxY) {
    guard.y = Math.sign(guard.y) * maxY;
    guard.speedY = -guard.speedY;
  }
}

/** Its way back to its place, from where it was dazed: slow at first and at the end. Returns true at its place. */
function flyBack(guard: Guard, place: Point): boolean {
  const part = Math.min(guard.stateTicks / ticksOf(GUARD.returnSeconds), 1);
  const ease = part * part * (3 - 2 * part);
  guard.x = guard.fromX + (place.x - guard.fromX) * ease;
  guard.y = guard.fromY + (place.y - guard.fromY) * ease;
  return part >= 1;
}

/** Moves one guard ant for one tick. */
export function moveGuard(state: GameState, guard: Guard, group: GuardGroup): void {
  const place = guardPlaceOf(group, guard, state.tick);
  switch (guard.state) {
    case "waiting":
      if (guard.stateTicks < guard.delayTicks) return;
      setState(guard, "entering");
      if (backFromTop(guard, place, GUARD.entrySeconds)) setState(guard, "floating");
      return;
    case "entering":
      if (backFromTop(guard, place, GUARD.entrySeconds)) setState(guard, "floating");
      return;
    case "floating":
      guard.x = place.x;
      guard.y = place.y;
      return;
    case "curling":
      // It holds its place, curls up and glints.
      guard.x = place.x;
      guard.y = place.y;
      if (guard.stateTicks >= ticksOf(GUARD.curlSeconds)) startRoll(state, guard);
      return;
    case "rolling":
      roll(guard);
      if (guard.stateTicks >= ticksOf(GUARD.rollSeconds)) setState(guard, "dazed");
      return;
    case "dazed":
      // It uncurls where its roll ended, and floats there a moment.
      if (guard.stateTicks < ticksOf(GUARD.dazedSeconds)) return;
      guard.fromX = guard.x;
      guard.fromY = guard.y;
      setState(guard, "returning");
      return;
    case "returning":
      if (flyBack(guard, place)) setState(guard, "floating");
      return;
  }
}

/** The first ball of the guards comes after a time. */
export function firstGuardAttack(): Countdown {
  return { ticks: ticksOf(GUARD.firstAttackSeconds) };
}

/**
 * The guards curl up one after the other. When it is time, the floating guard nearest over Seven curls up, if not too
 * many roll. `free` are the guards that are not wrapped.
 */
export function startGuardAttacks(state: GameState, free: Guard[]): void {
  if (state.over !== null) return;
  const attack = state.attacks.guard;
  attack.ticks -= 1;
  if (attack.ticks > 0) return;
  let nearest: Guard | undefined;
  let nearestSide = Infinity;
  for (const guard of free) {
    const side = Math.abs(guard.x - state.player.x);
    if (guard.state === "floating" && side < nearestSide) {
      nearest = guard;
      nearestSide = side;
    }
  }
  if (nearest === undefined || !mayRoll(state)) {
    attack.ticks = ticksOf(RETRY_SECONDS);
    return;
  }
  setState(nearest, "curling");
  attack.ticks = ticksOf(GUARD.attackEverySeconds);
}
