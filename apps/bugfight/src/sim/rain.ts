import { RAIN, RAINDROP, type RainGroup } from "../content/enemies.ts";
import { FIELD, TICK_SECONDS, TICKS_PER_SECOND } from "./field.ts";
import { dropPollen } from "./loot.ts";
import { random } from "./random.ts";
import { ticksOf, type Countdown } from "./enemy-helpers.ts";
import type { SimEvent } from "./events.ts";
import type { Enemy, GameState, Raindrop } from "./state.ts";

// The shower of rain ("Regenschauer"): the hazard level of the tutorial. No enemy comes. For the time of the rain,
// drops fall from the top edge, more and more. The small drops fall fast: Seven can only dodge them (they are drops,
// as the shots of the enemies, and the stones fly through them). The big drops are an enemy kind: they fall slowly, a
// few stones burst them, and each one drops pollen. Around the rain is its weather: the clouds come first, lightning
// flashes from time to time, and after the rain the sun comes out. Then the level is won.
// See `RAIN` and `RAINDROP` in `content/enemies.ts`.

/** A wave of rain has no enemies at its start: the drops come while it rains. */
export function addRaindrops(): void {
  // Nothing to add.
}

/** The seconds of rain since the wave started. */
function rainSeconds(state: GameState): number {
  return (state.tick - state.round.startTick) / TICKS_PER_SECOND;
}

/** True while the drops of the rain fall (after the calm start, the drops start to fall). */
export function isRaining(state: GameState): boolean {
  const { rain } = state.wave;
  return rain !== undefined && rainSeconds(state) < rain.seconds;
}

/** True until the sun is out again after the rain: the level is not won before. */
export function isShowerRunning(state: GameState): boolean {
  const { rain } = state.wave;
  return rain !== undefined && rainSeconds(state) < rain.seconds + RAIN.clearSeconds;
}

/** The part of the shower that is over, from 0 to 1, until the sun is out again. 0 without rain. */
export function rainPart(state: GameState): number {
  const { rain } = state.wave;
  if (rain === undefined) return 0;
  return Math.min(rainSeconds(state) / (rain.seconds + RAIN.clearSeconds), 1);
}

/** A part from 0 to 1 that grows from `from` to `to` seconds. */
function rise(seconds: number, from: number, to: number): number {
  return Math.min(Math.max((seconds - from) / (to - from), 0), 1);
}

/**
 * The clouds of the shower, from 0 (sun) to 1 (dark): they come at the start, and the sun comes out after the rain.
 * The view makes the garden darker with them, and the sound of the place fades.
 */
export function cloudsOf(state: GameState): number {
  const { rain } = state.wave;
  if (rain === undefined) return 0;
  const seconds = rainSeconds(state);
  return (
    rise(seconds, 0, RAIN.darkSeconds) *
    (1 - rise(seconds, rain.seconds, rain.seconds + RAIN.clearSeconds))
  );
}

/** The sound of the rain, from 0 to 1: it comes after the clouds, before the first drops, and it ends with the rain. */
export function rainSoundOf(state: GameState): number {
  const { rain } = state.wave;
  if (rain === undefined) return 0;
  const seconds = rainSeconds(state);
  return (
    rise(seconds, RAIN.soundFrom, RAIN.calmSeconds) *
    (1 - rise(seconds, rain.seconds, rain.seconds + RAIN.clearSeconds))
  );
}

/** The first lightning of a shower of rain. */
export function firstLightning(): Countdown {
  return { ticks: ticksOf(RAIN.lightning.firstSeconds) };
}

/** A lightning flashes from time to time while it rains, but not near the end of the rain. */
function flashLightning(state: GameState, group: RainGroup, events: SimEvent[]): void {
  const countdown = state.attacks.raindrop;
  countdown.ticks -= 1;
  if (countdown.ticks > 0) return;
  const { min, max, lastSeconds } = RAIN.lightning;
  countdown.ticks = ticksOf(min + (max - min) * random(state));
  if (rainSeconds(state) < group.seconds - lastSeconds) events.push({ type: "lightning" });
}

/** True in the first seconds of the rain: the hint shows. */
export function showsRainHint(state: GameState): boolean {
  return state.wave.rain !== undefined && rainSeconds(state) < RAIN.hintSeconds;
}

/** The time between two drops at the start of the rain and at its end. */
export type Gap = { start: number; end: number };

/** The time between two drops now: from `start` after the calm start to `end` when the rain stops. */
function gapSeconds(state: GameState, group: RainGroup, gap: Gap): number {
  const falling = group.seconds - RAIN.calmSeconds;
  const part = Math.min(Math.max((rainSeconds(state) - RAIN.calmSeconds) / falling, 0), 1);
  return gap.start + (gap.end - gap.start) * part;
}

/**
 * The chance that a new drop falls in this tick: on average, one each `gapSeconds()`. In the second half of the rain,
 * more drops fall.
 */
export function dropChance(state: GameState, group: RainGroup, gap: Gap): number {
  const more = rainSeconds(state) >= group.seconds / 2 ? RAIN.secondHalf : 1;
  return (TICK_SECONDS * more) / gapSeconds(state, group, gap);
}

/** True in this tick if a new drop falls. */
function dropsNow(state: GameState, group: RainGroup, gap: Gap): boolean {
  return random(state) < dropChance(state, group, gap);
}

/** A place over the field where a drop starts: anywhere, or (with `aimed`) over Seven. */
function dropStartX(state: GameState, aimed: boolean): number {
  const half = FIELD.width / 2 - RAIN.edge;
  const x = aimed
    ? state.player.x + (random(state) * 2 - 1) * RAIN.aimSpread
    : (random(state) * 2 - 1) * half;
  return Math.min(Math.max(x, -half), half);
}

/** A big drop under the bottom edge is gone. It does not burst: the player does not see it. */
function removeFallenDrops(state: GameState): void {
  state.enemies = state.enemies.filter(
    (enemy) => enemy.kind !== "raindrop" || enemy.y > -FIELD.height / 2 - RAINDROP.radius,
  );
}

/** A small drop falls from the top edge, fast and straight down. */
function dropSmall(state: GameState): void {
  const x = dropStartX(state, random(state) < RAIN.aimedPart);
  const y = FIELD.height / 2 + RAIN.smallRadius;
  const { min, max } = RAIN.smallSpeed;
  state.drops.push({
    x,
    y,
    prevX: x,
    prevY: y,
    speedX: 0,
    speedY: -(min + (max - min) * random(state)),
    radius: RAIN.smallRadius,
    look: "water",
  });
}

/**
 * The rain for one tick (`startAttacks` of the kind "raindrop"): a big drop under the bottom edge is gone, a lightning
 * can flash, and after the calm start and before the end of the rain, new drops fall, more and more.
 */
export function rainFalls(
  state: GameState,
  _free: Raindrop[],
  group: RainGroup,
  events: SimEvent[],
): void {
  removeFallenDrops(state);
  const seconds = rainSeconds(state);
  if (!isRaining(state) || state.over !== null) return;
  flashLightning(state, group, events);
  if (seconds < RAIN.calmSeconds) return;
  if (dropsNow(state, group, RAIN.smallEverySeconds)) dropSmall(state);
  if (bigDropSeconds(group).some((at) => at > seconds - TICK_SECONDS && at <= seconds)) {
    state.enemies.push(newRaindrop(state.nextId, dropStartX(state, false), random(state)));
    state.nextId += 1;
  }
}

/**
 * The times of the big drops (seconds of rain): from the calm start on, at the end twice as often as at the start. The
 * last one leaves the field when the rain stops: the level ends on time.
 */
export function bigDropSeconds(group: RainGroup): number[] {
  const last = group.seconds - FIELD.height / RAINDROP.fallSpeed;
  return Array.from({ length: RAIN.bigDrops }, (_, index) => {
    // The rate grows from 1 to 2 over the time p (0 to 1): the part of the drops until p is (p + p * p / 2) / 1.5.
    const part = (index + 0.5) / RAIN.bigDrops;
    return RAIN.calmSeconds + (Math.sqrt(1 + 3 * part) - 1) * (last - RAIN.calmSeconds);
  });
}

/** A new big raindrop over the top edge at x. */
function newRaindrop(id: number, x: number, look: number): Enemy {
  const y = FIELD.height / 2 + RAINDROP.radius;
  return {
    kind: "raindrop",
    id,
    x,
    y,
    prevX: x,
    prevY: y,
    hitPoints: RAINDROP.hitPoints,
    state: "falling",
    stateTicks: 0,
    delayTicks: 0,
    gasTicks: 0,
    startX: x,
    look,
  };
}

/** Moves one big raindrop for one tick: it falls and sways a little. */
export function moveRaindrop(_state: GameState, drop: Raindrop): void {
  const time = drop.stateTicks * TICK_SECONDS;
  drop.y -= RAINDROP.fallSpeed * TICK_SECONDS;
  drop.x =
    drop.startX +
    Math.sin((2 * Math.PI * time) / RAINDROP.swaySeconds + drop.look * 2 * Math.PI) *
      RAINDROP.swayDistance;
}

/**
 * A burst big raindrop always drops its pollen, near its place: shooting it pays. The number of the big drops is fixed.
 * Thus a player who bursts all of them sees the whole sum of the level fall.
 */
export function raindropDied(state: GameState, drop: Raindrop): void {
  dropPollen(state, drop.x, drop.y, RAINDROP.pollen, RAINDROP.pollenJump);
}
