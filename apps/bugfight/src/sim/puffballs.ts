import {
  PUFFBALLS,
  type Gust,
  type PuffballGroup,
  type PuffBody,
  type PuffSize,
} from "../content/puffballs.ts";
import { clamp } from "./curves.ts";
import { ABOVE_FIELD } from "./enemy-helpers.ts";
import type { SimEvent } from "./events.ts";
import { FIELD, TICK_SECONDS, TICKS_PER_SECOND } from "./field.ts";
import { dropPollen } from "./loot.ts";
import type { GameState, Puffball } from "./state.ts";

// The puffballs ("Die Boviste"): a hazard level of the forest floor. Big puffballs fly through the field in the wind. A
// shot one bursts into two smaller ones, down to the small ones. The gusts are a plain function of the time: the sim and
// the picture ask for them (`windNow()`). The level is won when no puffball is left. See `PUFFBALLS` in
// `content/puffballs.ts`.

/** The seconds since the level started. */
function puffSeconds(state: GameState): number {
  return (state.tick - state.round.startTick) / TICKS_PER_SECOND;
}

/** The numbers of a puffball of its size. */
export function puffBodyOf(size: PuffSize): PuffBody {
  return PUFFBALLS.sizes[size];
}

/** The time of the whole level, about: until the pieces of the last big puffball are gone. */
export function puffLength({ balls }: PuffballGroup): number {
  return Math.max(0, ...balls.map(({ at }) => at)) + PUFFBALLS.lastSeconds;
}

/** A wave of the puffballs has no enemies at its start: they come on time. */
export function addPuffballs(): void {
  // Nothing to add.
}

/** The first state of the level: the first big puffball is next, and none burst yet. */
export function firstPuffAttack(): GameState["attacks"]["puffball"] {
  return { next: 0, bursts: [] };
}

/** True while big puffballs are still to come, and while one just burst into its pieces: the level is not won before. */
export function arePuffballsComing(state: GameState): boolean {
  const { puffballs } = state.wave;
  if (puffballs === undefined) return false;
  const { next, bursts } = state.attacks.puffball;
  return next < puffballs.balls.length || bursts.length > 0;
}

/** The part of the level that is over, from 0 to 1, by its time. 0 without puffballs. */
export function puffPart(state: GameState): number {
  const { puffballs } = state.wave;
  return puffballs === undefined ? 0 : Math.min(puffSeconds(state) / puffLength(puffballs), 1);
}

/** True in the first seconds of the level: its hint shows. */
export function showsPuffHint(state: GameState): boolean {
  return state.wave.puffballs !== undefined && puffSeconds(state) < PUFFBALLS.hintSeconds;
}

/** The wind now: its side, how much of its warning is over, and its force, each from 0 to 1. */
export type WindNow = { side: Gust["side"]; warning: number; force: number };

/** The gust that comes or blows now, or null while the air is calm. */
export function windNow(state: GameState): WindNow | null {
  const { warnSeconds, blowSeconds, softSeconds } = PUFFBALLS.gust;
  const now = puffSeconds(state);
  for (const { at, side } of state.wave.puffballs?.gusts ?? []) {
    const blown = now - at;
    if (blown < -warnSeconds || blown >= blowSeconds) continue;
    return {
      side,
      warning: clamp(1 + blown / warnSeconds, 0, 1),
      force: clamp(Math.min(blown, blowSeconds - blown) / softSeconds, 0, 1),
    };
  }
  return null;
}

/** A new puffball at this place with this speed. */
function newPuffball(
  state: GameState,
  size: PuffSize,
  place: { x: number; y: number; speedX: number; speedY: number },
): Puffball {
  const id = state.nextId;
  state.nextId += 1;
  return {
    id,
    kind: "puffball",
    ...place,
    prevX: place.x,
    prevY: place.y,
    hitPoints: puffBodyOf(size).hitPoints,
    state: "flying",
    stateTicks: 0,
    delayTicks: 0,
    gasTicks: 0,
    size,
    // Each one starts with another side up.
    rollX: id * 1.7,
    rollY: id * 2.3,
  };
}

/** The next smaller size, or null for the smallest. */
function smallerOf(size: PuffSize): PuffSize | null {
  switch (size) {
    case "big":
      return "middle";
    case "middle":
      return "small";
    case "small":
      return null;
  }
}

/**
 * The two pieces of a puffball that burst. They fly apart across the line from Seven to it: none flies straight at
 * him. They keep a part of its speed and hop up.
 */
function piecesOf(state: GameState, ball: Puffball): Puffball[] {
  const size = smallerOf(ball.size);
  if (size === null) return [];
  const { burst } = puffBodyOf(ball.size);
  const line = Math.atan2(ball.y - state.player.y, ball.x - state.player.x);
  const across = { x: Math.sin(line), y: -Math.cos(line) };
  const gap = puffBodyOf(size).radius * 0.7;
  return [1, -1].map((side) =>
    newPuffball(state, size, {
      x: ball.x + across.x * gap * side,
      y: ball.y + across.y * gap * side,
      speedX: ball.speedX * 0.5 + across.x * burst * side,
      speedY: ball.speedY * 0.5 + across.y * burst * side + PUFFBALLS.hop,
    }),
  );
}

/**
 * The level for one tick (`startAttacks` of the kind "puffball"): a puffball under the bottom edge is gone, with its
 * pollen. The pieces of a burst puffball fly out, each big one comes on time, and each gust tells when it starts.
 */
export function puffballsFly(
  state: GameState,
  _free: Puffball[],
  group: PuffballGroup,
  events: SimEvent[],
): void {
  const bottom = -FIELD.height / 2;
  state.enemies = state.enemies.filter(
    (enemy) => enemy.kind !== "puffball" || enemy.y > bottom - puffBodyOf(enemy.size).radius,
  );
  const director = state.attacks.puffball;
  for (const ball of director.bursts) {
    events.push({ type: "puff-burst", x: ball.x, y: ball.y, size: ball.size });
    state.enemies.push(...piecesOf(state, ball));
  }
  director.bursts = [];
  if (state.over !== null) return;
  const now = puffSeconds(state);
  for (const { at, side } of group.gusts) {
    const start = at - PUFFBALLS.gust.warnSeconds;
    if (start > now - TICK_SECONDS && start <= now) events.push({ type: "gust", side });
  }
  for (;;) {
    const ball = group.balls[director.next];
    if (ball === undefined || ball.at > now) return;
    const { x, speedX } = "aim" in ball ? { x: overSeven(state), speedX: 0 } : ball;
    const speedY = -PUFFBALLS.sizes.big.fall;
    state.enemies.push(newPuffball(state, "big", { x, y: ABOVE_FIELD, speedX, speedY }));
    director.next += 1;
  }
}

/** The place over Seven at which a big puffball fits into the field. */
function overSeven(state: GameState): number {
  const most = FIELD.width / 2 - PUFFBALLS.sizes.big.radius;
  return clamp(state.player.x, -most, most);
}

/** Moves a puffball for one tick: it sinks, the wind pushes it, and it bounces off the sides of the field. */
export function movePuffball(state: GameState, ball: Puffball): void {
  const { calm, drag, gust, fastest, bounce } = PUFFBALLS;
  const { radius, fall } = puffBodyOf(ball.size);
  const wind = windNow(state);
  const push = wind === null ? 0 : wind.side * wind.force * gust.push[ball.size];
  ball.speedX += (push - ball.speedX * drag) * TICK_SECONDS;
  ball.speedX = clamp(ball.speedX, -fastest, fastest);
  ball.speedY += (-fall - ball.speedY) * calm * TICK_SECONDS;
  const most = FIELD.width / 2 - radius;
  ball.x += ball.speedX * TICK_SECONDS;
  ball.y += ball.speedY * TICK_SECONDS;
  if (Math.abs(ball.x) > most) {
    const side = Math.sign(ball.x);
    ball.x = side * most;
    ball.speedX = -side * Math.abs(ball.speedX) * bounce;
  }
  // It rolls as it flies.
  ball.rollX -= (ball.speedY * TICK_SECONDS) / radius;
  ball.rollY += (ball.speedX * TICK_SECONDS) / radius;
}

/** A shot puffball bursts: its pollen falls, and its pieces fly out in the next tick (`puffballsFly()`). */
export function puffballDied(state: GameState, ball: Puffball): void {
  const { pollen } = puffBodyOf(ball.size);
  if (pollen > 0) dropPollen(state, ball.x, ball.y, pollen);
  state.attacks.puffball.bursts.push(ball);
}
