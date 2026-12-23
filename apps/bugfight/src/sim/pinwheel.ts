import { isFriendShot } from "./friend-shots.ts";
import { PINWHEEL, type PinwheelGroup } from "../content/pinwheel.ts";
import { SEED_SHOOTER } from "../content/weapons.ts";
import { clamp, smooth } from "./curves.ts";
import { ticksOf, type Point } from "./enemy-helpers.ts";
import { isReachable } from "./enemy-kinds.ts";
import { bodyOf } from "../content/enemies.ts";
import type { SimEvent } from "./events.ts";
import { TICK_SECONDS, TICKS_PER_SECOND } from "./field.ts";
import { distanceOf } from "./geometry.ts";
import { areGuestsGone, bringGuests, firstBook, payGuest, sendGrains } from "./guests.ts";
import { damageOf, hurt } from "./hits.ts";
import type { LessonHint } from "./lesson.ts";
import { isPollenFlying } from "./loot.ts";

import { PLAYER_HIT_RADIUS, type GameState, type Pinwheel } from "./state.ts";

// "The Pinwheel" ("Das Windrad"): a hazard level in the sunflower field. A large toy pinwheel turns in the middle of the
// field. The stones of Seven push its sails, and its sails mow the enemies. See `PINWHEEL` in `content/pinwheel.ts`.

const QUARTER = (2 * Math.PI) / PINWHEEL.sails;

/** The first state of the level: the wheel turns slowly in a light air. */
export function firstPinwheel(): Pinwheel {
  const { turn, speed } = PINWHEEL.start;
  return {
    ...{ clock: 0, turn, prevTurn: turn, speed, bent: null, gusts: [], gustTicks: 0 },
    ...{ nextWind: 0, gale: null, book: firstBook(), struck: [], mown: 0 },
    ...{ goalTicks: null, bitten: false, endTicks: null },
  };
}

/** The time of the clock of the level, in seconds. */
export function pinwheelClock({ pinwheel }: Pick<GameState, "pinwheel">): number {
  return (pinwheel?.clock ?? 0) / TICKS_PER_SECOND;
}

/** The half width of a sail at this distance from the hub. */
export function sailHalf(radius: number): number {
  const { root, wide, tip, wideAt } = PINWHEEL.half;
  const part = radius / PINWHEEL.reach;
  if (part < wideAt) return root + (wide - root) * smooth(part / wideAt);
  return wide + (tip - wide) * smooth((part - wideAt) / (1 - wideAt));
}

/** The direction of the middle line of a sail at this distance from the hub, for a wheel with this turn. */
export function sailAngle(turn: number, sail: number, radius: number): number {
  return turn + sail * QUARTER + PINWHEEL.bend * (radius / PINWHEEL.reach);
}

/** The number of the sail that a circle touches, or null. `margin`: the circle must be this much nearer (or farther). */
export function sailAt(turn: number, at: Point, margin: number): number | null {
  const x = at.x - PINWHEEL.hub.x;
  const y = at.y - PINWHEEL.hub.y;
  const radius = Math.hypot(x, y);
  if (radius > PINWHEEL.reach + margin || radius < PINWHEEL.inner) return null;
  const angle = Math.atan2(y, x) - sailAngle(turn, 0, Math.min(radius, PINWHEEL.reach));
  const sail = Math.round(angle / QUARTER);
  const across = Math.abs(angle - sail * QUARTER) * radius;
  if (across > sailHalf(Math.min(radius, PINWHEEL.reach)) + margin) return null;
  return ((sail % PINWHEEL.sails) + PINWHEEL.sails) % PINWHEEL.sails;
}

/** How fast the wheel is, from 0 (its sails hurt nobody) to 1. */
export function pinwheelForce({ speed }: Pick<Pinwheel, "speed">): number {
  const { harmless, most } = PINWHEEL;
  return clamp((Math.abs(speed) - harmless) / (most - harmless), 0, 1);
}

/** True while the sails hurt: the wheel is fast enough, and it is still on its stick. */
export function doSailsHurt(wheel: Pick<Pinwheel, "speed" | "endTicks">): boolean {
  return Math.abs(wheel.speed) >= PINWHEEL.harmless && wheel.endTicks === null;
}

/** The radius of a ring of air after these ticks. */
export function gustRadius(ticks: number): number {
  const part = clamp(ticks / ticksOf(PINWHEEL.gust.seconds), 0, 1);
  return PINWHEEL.gust.reach * (1 - (1 - part) ** 1.6);
}

/** The wheel for one tick: the crowds come, the wind blows, the wheel turns, and it throws its rings of air. */
export function movePinwheel(state: GameState, events: SimEvent[]): void {
  const group = state.wave.pinwheel;
  if (group === undefined) {
    state.pinwheel = null;
    return;
  }
  state.pinwheel ??= firstPinwheel();
  const wheel = state.pinwheel;
  payMown(state, wheel, group, events);
  wheel.clock += state.enemies.length === 0 ? PINWHEEL.emptyClock : 1;
  bringGuests(state, group.crowds, wheel.book, pinwheelClock(state));
  if (wheel.endTicks === null) blow(state, wheel, group, events);
  else wheel.speed += Math.sign(wheel.speed || 1) * 5 * TICK_SECONDS;
  turnWheel(wheel, events);
  throwGusts(state, wheel, events);
  endPinwheel(state, wheel, group, events);
}

/** The wheel turns on, slower and slower. Its peg clacks once for each sail that goes past its stick. */
function turnWheel(wheel: Pinwheel, events: SimEvent[]): void {
  if (wheel.endTicks === null) {
    wheel.speed *= Math.exp(-PINWHEEL.friction * TICK_SECONDS);
    wheel.speed = clamp(wheel.speed, -PINWHEEL.most, PINWHEEL.most);
  }
  wheel.prevTurn = wheel.turn;
  wheel.turn += wheel.speed * TICK_SECONDS;
  if (wheel.bent !== null) {
    wheel.bent.ticks += 1;
    if (wheel.bent.ticks > ticksOf(0.4)) wheel.bent = null;
  }
  if (Math.floor(wheel.turn / QUARTER) !== Math.floor(wheel.prevTurn / QUARTER))
    events.push({ type: "pinwheel-clack", ...PINWHEEL.hub, part: pinwheelForce(wheel) });
}

/** The next wind warns, and then it blows: it takes the wheel to its own speed. The storm is the last wind. */
function blow(state: GameState, wheel: Pinwheel, group: PinwheelGroup, events: SimEvent[]): void {
  const seconds = pinwheelClock(state);
  if (wheel.gale === null) {
    const next = group.winds[wheel.nextWind];
    const storm = wheel.nextWind === group.winds.length;
    const at = storm ? PINWHEEL.storm.at : next?.at;
    if (at === undefined || seconds < at) return;
    // The storm takes the wheel on in its own direction: it never brakes the player at the end.
    const side = storm ? (wheel.speed < 0 ? -1 : 1) : (next?.side ?? 1);
    const { warn } = storm ? PINWHEEL.storm : PINWHEEL.wind;
    wheel.gale = { side, storm, ticks: -ticksOf(warn) };
    wheel.nextWind += 1;
    events.push({ type: "pinwheel-wind-warn", side, storm });
    return;
  }
  const { gale } = wheel;
  const wind = gale.storm ? PINWHEEL.storm : PINWHEEL.wind;
  gale.ticks += 1;
  if (gale.ticks < 0) return;
  if (gale.ticks === 0) events.push({ type: "pinwheel-wind", side: gale.side, storm: gale.storm });
  const wanted = gale.side * wind.speed;
  // The wind never brakes a wheel that already turns its way, and faster.
  if (wheel.speed * gale.side < wind.speed)
    wheel.speed += (wanted - wheel.speed) * (1 - Math.exp(-3.2 * TICK_SECONDS));
  if (gale.ticks > ticksOf(wind.seconds)) wheel.gale = null;
}

/** A very fast wheel throws a ring of air now and then. It blows the shots of the enemies away. */
function throwGusts(state: GameState, wheel: Pinwheel, events: SimEvent[]): void {
  const { gust, hub } = PINWHEEL;
  wheel.gustTicks = Math.max(wheel.gustTicks - 1, 0);
  if (Math.abs(wheel.speed) > gust.from && wheel.gustTicks === 0 && wheel.endTicks === null) {
    wheel.gusts.push(0);
    wheel.gustTicks = ticksOf(gust.each);
    events.push({ type: "pinwheel-gust", ...hub });
  }
  if (wheel.gusts.length === 0) return;
  wheel.gusts = wheel.gusts
    .map((ticks) => ticks + 1)
    .filter((ticks) => ticks <= ticksOf(gust.seconds));
  const reach = Math.max(0, ...wheel.gusts.map(gustRadius));
  state.drops = state.drops.filter((drop) => distanceOf(drop, hub) > reach);
}

/** The guests that died in this tick pay: two times their share if a sail hit them a moment ago. */
function payMown(
  state: GameState,
  wheel: Pinwheel,
  group: PinwheelGroup,
  events: SimEvent[],
): void {
  for (const struck of wheel.struck) struck.ticks += 1;
  for (const event of [...events]) {
    if (event.type !== "enemy-died") continue;
    const mown = wheel.struck.some(({ id }) => id === event.id);
    if (mown) wheel.mown += 1;
    payGuest(state, wheel.book, event.id, event, mown);
  }
  wheel.struck = wheel.struck.filter(({ ticks }) => ticks < ticksOf(PINWHEEL.mowKill));
  if (wheel.goalTicks !== null) wheel.goalTicks += 1;
  else if (wheel.mown >= group.goal) {
    wheel.goalTicks = 0;
    sendGrains(state, PINWHEEL.hub, PINWHEEL.pollen.goal);
    events.push({ type: "pinwheel-goal", ...PINWHEEL.hub });
  }
}

/** When the last crowd is gone, the wheel comes off its stick and flies away. */
function endPinwheel(
  state: GameState,
  wheel: Pinwheel,
  group: PinwheelGroup,
  events: SimEvent[],
): void {
  if (wheel.endTicks !== null) {
    wheel.endTicks += 1;
    return;
  }
  if (!areGuestsGone(state, group.crowds, wheel.book)) return;
  wheel.endTicks = 0;
  wheel.gale = null;
  sendGrains(state, PINWHEEL.hub, PINWHEEL.pollen.end);
  events.push({ type: "pinwheel-lifts", ...PINWHEEL.hub });
}

/**
 * The hits of the wheel for one tick, after the shots moved: the stones push its sails, and its sails hit the enemies and
 * Seven.
 */
export function pinwheelHits(state: GameState, events: SimEvent[]): void {
  const wheel = state.pinwheel;
  if (wheel === null) return;
  wheel.bitten = false;
  if (wheel.endTicks !== null) return;
  pushSails(state, wheel, events);
  if (!doSailsHurt(wheel)) return;
  mow(state, wheel, events);
  const { player } = state;
  wheel.bitten =
    state.over === null && sailAt(wheel.turn, player, PLAYER_HIT_RADIUS - PINWHEEL.mercy) !== null;
}

/** The stones that hit a sail push it: at the right of the hub to the left, at the left of it to the right. */
function pushSails(state: GameState, wheel: Pinwheel, events: SimEvent[]): void {
  const { hub, reach, push, pushPower, most } = PINWHEEL;
  const stops = (shot: Point, way: Point, size: number, damage: number): boolean => {
    const sail = sailAt(wheel.turn, shot, size);
    if (sail === null) return false;
    const far = Math.hypot(way.x, way.y) || 1;
    const lever = ((shot.x - hub.x) * way.y - (shot.y - hub.y) * way.x) / far / reach;
    const strength = push * (damage / SEED_SHOOTER.damage) ** pushPower;
    const before = wheel.speed;
    wheel.speed = clamp(before + lever * strength, -most, most);
    wheel.bent = { sail, ticks: 0 };
    events.push({ type: "pinwheel-push", x: shot.x, y: shot.y, side: lever < 0 ? -1 : 1 });
    return true;
  };
  const UP = { x: 0, y: 1 };
  state.seeds = state.seeds.filter(
    (seed) =>
      isFriendShot(seed) ||
      !stops(seed, { x: seed.speedX, y: seed.speedY }, seed.radius, seed.damage),
  );
  state.fluffs = state.fluffs.filter((fluff) => !stops(fluff, UP, 8, fluff.damage));
}

/** The sails hit the enemies in them. A fast wheel hits hard. */
function mow(state: GameState, wheel: Pinwheel, events: SimEvent[]): void {
  const { slow, fast } = PINWHEEL.damage;
  const damage = slow + (fast - slow) * pinwheelForce(wheel);
  const dead = new Set<number>();
  for (const enemy of state.enemies) {
    if (enemy.hitPoints <= 0 || !isReachable(enemy)) continue;
    const old = wheel.struck.find(({ id }) => id === enemy.id);
    if (old !== undefined && old.ticks < ticksOf(PINWHEEL.hitEach)) continue;
    if (sailAt(wheel.turn, enemy, bodyOf(enemy.kind).radius * 0.7) === null) continue;
    if (old === undefined) wheel.struck.push({ id: enemy.id, ticks: 0 });
    else old.ticks = 0;
    const killed = hurt(state, enemy, damageOf(enemy, "stone", damage), events);
    events.push({ type: "pinwheel-mow", x: enemy.x, y: enemy.y, killed });
    if (killed) dead.add(enemy.id);
  }
  if (dead.size > 0) state.enemies = state.enemies.filter(({ id }) => !dead.has(id));
}

/** True if a sail hits Seven in this tick. */
export function pinwheelHurts(state: GameState): boolean {
  return state.pinwheel?.bitten === true;
}

/** True until the wheel flew away and Seven has his pollen. */
export function isPinwheelOn(state: GameState): boolean {
  if (state.wave.pinwheel === undefined) return false;
  const endTicks = state.pinwheel?.endTicks ?? null;
  return endTicks === null || endTicks < ticksOf(PINWHEEL.endSeconds) || isPollenFlying(state);
}

/** The part of the level that is over, from 0 to 1. */
export function pinwheelPart(state: GameState): number {
  const group = state.wave.pinwheel;
  if (group === undefined) return 0;
  if ((state.pinwheel?.endTicks ?? null) !== null) return 1;
  const last = Math.max(...group.crowds.map(({ at }) => at)) + 12;
  return Math.min(pinwheelClock(state) / last, 0.97);
}

/** The hint of the level now: at the start, at the goal, in the storm, and when the wheel flies away. */
export function pinwheelHint(state: GameState): LessonHint | null {
  const wheel = state.pinwheel;
  if (state.wave.pinwheel === undefined) return null;
  if (wheel === null || pinwheelClock(state) < PINWHEEL.hintSeconds) return "pinwheel";
  if (wheel.endTicks !== null) return "pinwheelLifts";
  if (wheel.goalTicks !== null && wheel.goalTicks < ticksOf(PINWHEEL.noteSeconds))
    return "pinwheelGoal";
  const storm = wheel.gale?.storm === true && wheel.gale.ticks < ticksOf(1.6);
  return storm ? "pinwheelStorm" : null;
}
