import { isOneOf } from "@pocket-apps/core/one-of";
import { bodyOf } from "../content/enemies.ts";
import { POISON, POISON_PESTS, type PoisonGroup } from "../content/poison.ts";
import { clearShots } from "./blast-circle.ts";
import { clamp } from "./curves.ts";
import { ticksOf, type Point } from "./enemy-helpers.ts";
import { isReachable } from "./enemy-kinds.ts";
import type { SimEvent } from "./events.ts";
import { FIELD, TICK_SECONDS } from "./field.ts";
import { distanceOf } from "./geometry.ts";
import type { GasCan, PestControl } from "./greenhouse-hazards-state.ts";
import {
  areGuestsGone,
  bringGuests,
  firstBook,
  payDeadGuests,
  payGuest,
  sendGrains,
} from "./guests.ts";
import { hurt } from "./hits.ts";
import type { LessonHint } from "./lesson.ts";
import { isPollenFlying } from "./loot.ts";
import { random } from "./random.ts";
import type { Enemy, GameState } from "./state.ts";

// "Pest Control" ("Schädlingsbekämpfung"): a hazard level in the tomato house. Seven carries the sprayer of the gardener. A pest
// that his gas touches gets sick, bursts, and makes its neighbors sick: a chain. See `POISON` in `content/poison.ts`.

const HALF_HEIGHT = FIELD.height / 2;
/** The damage that kills each pest at once. */
const DEADLY = 1e9;
/** A can comes in from this far over the top edge, and it is gone this far under the bottom edge. */
const OUTSIDE = 60;

/** The first state of the level: no pest came yet. */
export function firstPestControl(): PestControl {
  return {
    ...{ clock: 0, book: firstBook(), nextCan: 0, cans: [], sick: [], clouds: [] },
    ...{ chain: 0, chainPause: 0, lastChain: 0, wordTicks: 0, poisoned: 0, endTicks: null },
  };
}

/** The level of the poison, or null in other levels. */
export function pestControlOf(state: GameState): PestControl | null {
  return state.wave.poison === undefined ? null : state.attacks.sprayer;
}

/** True for a pest that can get sick now. */
function isPest(enemy: Enemy): boolean {
  return isOneOf(POISON_PESTS, enemy.kind) && enemy.hitPoints > 0 && isReachable(enemy);
}

/** True if this enemy is sick now. */
export function isSick(control: PestControl, id: number): boolean {
  return control.sick.some((one) => one.id === id);
}

/** In this level, Seven has only the sprayer: no key takes his "Kernspucker". */
export function takeSprayer(state: GameState): void {
  if (pestControlOf(state) !== null)
    Object.assign(state.player, { weapon: "spray", hasGas: false });
}

/**
 * The level for one tick: the pests and the cans come; the gas makes pests sick; the sick ones
 * burst and make others sick; the chain is counted. The guests that died by other means pay their pollen first.
 */
export function poisonPlay(state: GameState, events: SimEvent[]): void {
  const control = pestControlOf(state);
  const group = state.wave.poison;
  if (control === null || group === undefined) return;
  payDeadGuests(state, control.book, events);
  control.wordTicks = Math.max(control.wordTicks - 1, 0);
  const busy = state.enemies.some((enemy) => enemy.guest === true);
  control.clock += TICK_SECONDS * (busy ? 1 : POISON.rush);
  bringGuests(state, group.guests, control.book, control.clock);
  bringCans(state, control, group);
  for (const enemy of state.enemies) {
    // The gas makes them sick. It does not hurt them as in the other levels: a dead pest makes no chain.
    if (isPest(enemy)) enemy.gasTicks = 2;
  }
  sprayPests(state, control, events);
  moveCans(state, control, events);
  burstSick(state, control, events);
  for (const cloud of control.clouds) cloud.ticks += 1;
  control.clouds = control.clouds.filter(
    ({ ticks, large }) => ticks < ticksOf(POISON.sick.cloudSeconds * (large ? 1.6 : 1)),
  );
  endChain(control, events);
  endLevel(state, control, group, events);
}

/** The next cans of gas come when their time is there. */
function bringCans(state: GameState, control: PestControl, { cans }: PoisonGroup): void {
  const next = cans[control.nextCan];
  if (next === undefined || next.at > control.clock) return;
  control.nextCan += 1;
  const y = HALF_HEIGHT + OUTSIDE;
  control.cans.push({
    ...{ id: state.nextId, homeX: next.x, x: next.x, y, prevX: next.x, prevY: y },
    ...{ ticks: 0, fuse: null },
  });
  state.nextId += 1;
}

/** A pest gets sick, if it is not sick yet. */
function infect(state: GameState, control: PestControl, enemy: Enemy): boolean {
  if (!isPest(enemy) || isSick(control, enemy.id)) return false;
  const { seconds, spread } = POISON.sick;
  const wait = seconds + (random(state) * 2 - 1) * spread;
  control.sick.push({ id: enemy.id, ticks: 0, burstTicks: ticksOf(wait) });
  return true;
}

/** The gas of Seven makes the pests in it sick, and it sets the cans off. */
function sprayPests(state: GameState, control: PestControl, events: SimEvent[]): void {
  if (state.puffs.length === 0) return;
  const touched = (at: Point, radius: number) =>
    state.puffs.some((puff) => distanceOf(puff, at) < puff.radius + radius);
  for (const enemy of state.enemies) {
    if (!isPest(enemy) || isSick(control, enemy.id)) continue;
    if (touched(enemy, bodyOf(enemy.kind).radius * 0.7) && infect(state, control, enemy))
      events.push({ type: "pest-infected", x: enemy.x, y: enemy.y });
  }
  for (const can of control.cans) if (touched(can, POISON.can.radius)) light(can);
}

/** The can bursts in a moment. */
function light(can: GasCan): void {
  can.fuse ??= ticksOf(POISON.can.fuseSeconds);
}

/** What a cloud does at its burst: the pests in it get sick, and the cans in it go off. */
function spread(state: GameState, control: PestControl, at: Point, reach: number): void {
  for (const enemy of state.enemies)
    if (distanceOf(enemy, at) < reach) infect(state, control, enemy);
  for (const can of control.cans) if (distanceOf(can, at) < reach) light(can);
}

/** The cans float down. A can with a fuse that is over bursts into a large cloud. */
function moveCans(state: GameState, control: PestControl, events: SimEvent[]): void {
  const { fall, sway, swaySeconds, reach } = POISON.can;
  const bursting: GasCan[] = [];
  control.cans = control.cans.filter((can) => {
    can.prevX = can.x;
    can.prevY = can.y;
    can.ticks += 1;
    can.y -= fall * TICK_SECONDS;
    can.x = can.homeX + Math.sin((2 * Math.PI * can.ticks * TICK_SECONDS) / swaySeconds) * sway;
    if (can.fuse !== null) {
      can.fuse -= 1;
      if (can.fuse <= 0) {
        bursting.push(can);
        return false;
      }
    }
    return can.y > -HALF_HEIGHT - OUTSIDE;
  });
  for (const { id, x, y } of bursting) {
    control.clouds.push({ id, x, y, ticks: 0, large: true });
    clearShots(state, { x, y, radius: reach });
    events.push({ type: "gas-can", x, y });
    spread(state, control, { x, y }, reach);
  }
}

/** The sick pests whose time is over burst, and make their neighbors sick. */
function burstSick(state: GameState, control: PestControl, events: SimEvent[]): void {
  const over = new Set<number>();
  for (const one of control.sick) {
    one.ticks += 1;
    if (one.ticks >= one.burstTicks) over.add(one.id);
  }
  // A sick pest that died by other means is gone too.
  const alive = new Set(state.enemies.map(({ id }) => id));
  control.sick = control.sick.filter(({ id }) => !over.has(id) && alive.has(id));
  if (over.size === 0) return;
  const places: Point[] = [];
  state.enemies = state.enemies.filter((enemy) => {
    if (!over.has(enemy.id) || !hurt(state, enemy, DEADLY, events)) return true;
    const { id, x, y } = enemy;
    control.chain += 1;
    control.poisoned += 1;
    control.clouds.push({ id, x, y, ticks: 0, large: false });
    events.push({ type: "pest-poisoned", x, y, number: control.chain });
    payGuest(state, control.book, id, enemy, control.chain >= POISON.chain.double);
    places.push({ x, y });
    return false;
  });
  for (const place of places) spread(state, control, place, POISON.sick.reach);
}

/** When no pest is sick for a moment, the chain is over. A long one gets its words. */
function endChain(control: PestControl, events: SimEvent[]): void {
  if (control.sick.length > 0) {
    control.chainPause = 0;
    return;
  }
  if (control.chain === 0) return;
  control.chainPause += 1;
  if (control.chainPause < ticksOf(POISON.chain.pauseSeconds)) return;
  if (control.chain >= POISON.chain.good) {
    control.lastChain = control.chain;
    control.wordTicks = ticksOf(POISON.chain.wordSeconds);
    events.push({ type: "pest-chain", x: 0, y: 0, number: control.chain });
  }
  control.chain = 0;
  control.chainPause = 0;
}

/** When the last pest is gone, the end gives its pollen. */
function endLevel(
  state: GameState,
  control: PestControl,
  { guests }: PoisonGroup,
  events: SimEvent[],
): void {
  if (control.endTicks !== null) {
    control.endTicks += 1;
    return;
  }
  if (!areGuestsGone(state, guests, control.book)) return;
  control.endTicks = 0;
  const at = { x: 0, y: HALF_HEIGHT * 0.3 };
  sendGrains(state, at, POISON.pollen.end);
  events.push({ type: "pests-gone", ...at });
}

/** True until the last picture is over and Seven has his pollen. */
export function isPoisonRunning(state: GameState): boolean {
  const control = pestControlOf(state);
  if (control === null) return false;
  const { endTicks } = control;
  return endTicks === null || endTicks < ticksOf(POISON.endSeconds) || isPollenFlying(state);
}

/** The time of the level on its clock, about: its last crowd and some seconds for it. */
export function poisonLength({ guests }: Pick<PoisonGroup, "guests">): number {
  return Math.max(0, ...guests.map(({ at }) => at)) + 8;
}

/** The part of the level that is over, from 0 to 1. */
export function poisonPart(state: GameState): number {
  const control = pestControlOf(state);
  const group = state.wave.poison;
  if (control === null || group === undefined) return 0;
  if (control.endTicks !== null) return 1;
  return clamp(control.clock / poisonLength(group), 0, 0.97);
}

/** The hint of the level now: at the start, after a long chain, and when the last pest is gone. */
export function poisonHint(state: GameState): LessonHint | null {
  const control = pestControlOf(state);
  if (control === null) return null;
  if (control.endTicks !== null) return "pestsGone";
  if (control.wordTicks > 0)
    return control.lastChain >= POISON.chain.great ? "greatPlague" : "plague";
  return state.tick * TICK_SECONDS < POISON.hintSeconds ? "poison" : null;
}
