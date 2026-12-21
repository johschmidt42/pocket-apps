import { isOneOf } from "@pocket-apps/core/one-of";
import { bodyOf } from "../content/enemies.ts";
import {
  POISON,
  POISON_PESTS,
  type PoisonGroup,
  type Puff,
  type Rail,
  type SprayPattern,
} from "../content/poison.ts";
import { clamp } from "./curves.ts";
import { isReachable } from "./enemy-kinds.ts";
import { ticksOf, type Point } from "./enemy-helpers.ts";
import type { SimEvent } from "./events.ts";
import { FIELD, TICK_SECONDS, TICKS_PER_SECOND } from "./field.ts";
import { distanceOf } from "./geometry.ts";
import type { Nozzle, PestControl, PoisonCloud } from "./greenhouse-hazards-state.ts";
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
import { PLAYER_HIT_RADIUS, type GameState } from "./state.ts";

// "Pest Control" ("Schädlingsbekämpfung"): a hazard level in the tomato house. The gardener sprays poison against the
// pests. A nozzle slides along a rail at an edge of the field, warns, and sprays clouds. The clouds drift and fade. They
// hurt Seven, and they kill the pests in them. See `POISON` in `content/poison.ts`.

const HALF = { width: FIELD.width / 2, height: FIELD.height / 2 };
/** A nozzle comes into the field at most this long before the warning of its next spray. */
const LEAD_SECONDS = 1.2;
/** The tip of the nozzle is this far in the field when it is all in. */
const REACH = 70;
/** The damage that kills each pest at once. */
const DEADLY = 1e9;

/** The first state of the level: no nozzle is in the field. */
export function firstPestControl(): PestControl {
  return {
    nozzles: [0, 1].map((hand): Nozzle => {
      const one = hand === 0 ? 0 : 1;
      const first = POISON.puffs.find((puff) => puff.hand === one);
      const rail = first?.rail ?? "top";
      const place = first?.place ?? 0;
      return {
        ...{ hand: one, rail, place, prevPlace: place, out: 0, prevOut: 0 },
        ...{ next: 0, phase: "moving", ticks: 0, pattern: first?.pattern ?? "puff" },
      };
    }),
    ...{ clouds: [], book: firstBook(), bitten: false, poisoned: 0, endTicks: null },
  };
}

/** The level of the poison, or null in other levels. */
export function pestControlOf(state: GameState): PestControl | null {
  return state.wave.poison === undefined ? null : state.attacks.sprayer;
}

/** The seconds since the level started. */
export function poisonSeconds(state: GameState): number {
  return (state.tick - state.round.startTick) / TICKS_PER_SECOND;
}

/** The sprays of one hand, in their order. */
function puffsOf({ puffs }: PoisonGroup, hand: 0 | 1): Puff[] {
  return puffs.filter((puff) => puff.hand === hand);
}

/** The way out of a rail into the field. */
export function aimOf(rail: Rail): Point {
  switch (rail) {
    case "top":
      return { x: 0, y: -1 };
    case "left":
      return { x: 1, y: 0 };
    case "right":
      return { x: -1, y: 0 };
  }
}

/** The tip of a nozzle at a place on its rail, `out` of the way in the field. */
export function tipOf(rail: Rail, place: number, out: number): Point {
  const inside = -REACH * 2 + REACH * 3 * out;
  switch (rail) {
    case "top":
      return { x: place, y: HALF.height - inside };
    case "left":
      return { x: -HALF.width + inside, y: place };
    case "right":
      return { x: HALF.width - inside, y: place };
  }
}

/** The directions of the clouds of a pattern, as angles from straight out. A sweep and a burst spray straight out. */
export function anglesOf(pattern: SprayPattern): readonly number[] {
  switch (pattern) {
    case "fan":
      return POISON.fan;
    case "wide":
      return POISON.wide;
    case "puff":
    case "burst":
    case "sweep":
      return [0];
  }
}

/** A direction turned by an angle (to the left). */
export function turned({ x, y }: Point, angle: number): Point {
  const cos = Math.cos(angle);
  const sin = Math.sin(angle);
  return { x: x * cos - y * sin, y: x * sin + y * cos };
}

/** How long a nozzle sprays with a pattern. */
function sprayTicks(pattern: SprayPattern): number {
  if (pattern === "sweep") return ticksOf(POISON.sweep.seconds);
  if (pattern === "burst") return ticksOf(POISON.burstGap * 2) + 1;
  return 1;
}

/** The spray of a nozzle now, or undefined when it has no spray left. */
export function sprayOf(group: PoisonGroup, nozzle: Nozzle): Puff | undefined {
  return puffsOf(group, nozzle.hand)[nozzle.next];
}

/**
 * The level for one tick: the guests come, the nozzles slide, warn and spray, the clouds drift and kill the pests, and
 * at the end the clouds clear. The guests that died by other means pay their pollen first.
 */
export function poisonPlay(state: GameState, events: SimEvent[]): void {
  const control = pestControlOf(state);
  const group = state.wave.poison;
  if (control === null || group === undefined) return;
  payDeadGuests(state, control.book, events);
  const seconds = poisonSeconds(state);
  bringGuests(state, group.guests, control.book, seconds);
  for (const nozzle of control.nozzles) moveNozzle(state, control, group, nozzle, seconds, events);
  moveClouds(control);
  poisonPests(state, control, events);
  control.bitten = state.over === null && isInCloud(control, state.player);
  endLevel(state, control, group, events);
}

/** A nozzle for one tick. */
function moveNozzle(
  state: GameState,
  control: PestControl,
  group: PoisonGroup,
  nozzle: Nozzle,
  seconds: number,
  events: SimEvent[],
): void {
  nozzle.prevPlace = nozzle.place;
  nozzle.prevOut = nozzle.out;
  nozzle.ticks += 1;
  const { speed, outSeconds } = POISON.rail;
  const slide = TICK_SECONDS / outSeconds;
  const spray = sprayOf(group, nozzle);
  if (spray === undefined) {
    nozzle.phase = "done";
    nozzle.out = Math.max(nozzle.out - slide, 0);
    return;
  }
  switch (nozzle.phase) {
    case "done":
    case "moving": {
      nozzle.phase = "moving";
      if (nozzle.rail !== spray.rail) {
        nozzle.out = Math.max(nozzle.out - slide, 0);
        if (nozzle.out > 0) return;
        nozzle.rail = spray.rail;
        nozzle.place = spray.place;
        nozzle.prevPlace = spray.place;
        return;
      }
      const step = speed * TICK_SECONDS;
      nozzle.place += clamp(spray.place - nozzle.place, -step, step);
      const early = seconds < spray.at - LEAD_SECONDS;
      if (!early || nozzle.out > 0) nozzle.out = Math.min(nozzle.out + slide, 1);
      const there = Math.abs(nozzle.place - spray.place) < 0.5 && nozzle.out >= 1;
      if (!there || seconds < spray.at) return;
      Object.assign(nozzle, { phase: "warning", ticks: 0, pattern: spray.pattern });
      events.push({ type: "sprayer-warn", ...tipOf(nozzle.rail, nozzle.place, 1) });
      return;
    }
    case "warning":
      if (nozzle.ticks < ticksOf(POISON.warn)) return;
      Object.assign(nozzle, { phase: "spraying", ticks: 0 });
      events.push({
        type: "sprayer-puff",
        ...tipOf(nozzle.rail, nozzle.place, 1),
        pattern: nozzle.pattern,
      });
      sprayNow(state, control, nozzle, spray);
      return;
    case "spraying":
      sprayNow(state, control, nozzle, spray);
      if (nozzle.ticks < sprayTicks(spray.pattern)) return;
      Object.assign(nozzle, { phase: "moving", ticks: 0, next: nozzle.next + 1 });
      return;
  }
}

/** The clouds of a spray in this tick: a fan at once, a burst one after the other, a sweep along the rail. */
function sprayNow(state: GameState, control: PestControl, nozzle: Nozzle, spray: Puff): void {
  const { ticks } = nozzle;
  const { pattern } = spray;
  if (pattern === "sweep") {
    const part = Math.min(ticks / ticksOf(POISON.sweep.seconds), 1);
    nozzle.place = spray.place + ((spray.to ?? spray.place) - spray.place) * part;
    if (ticks % ticksOf(POISON.sweep.gap) === 0) addCloud(state, control, nozzle, 0);
    return;
  }
  if (pattern === "burst") {
    if (ticks % ticksOf(POISON.burstGap) === 0 && ticks <= ticksOf(POISON.burstGap * 2))
      addCloud(state, control, nozzle, 0);
    return;
  }
  if (ticks === 0) for (const angle of anglesOf(pattern)) addCloud(state, control, nozzle, angle);
}

function addCloud(state: GameState, control: PestControl, nozzle: Nozzle, angle: number): void {
  const aim = aimOf(nozzle.rail);
  const way = turned(aim, angle);
  const tip = tipOf(nozzle.rail, nozzle.place, 1);
  const speed = POISON.cloud.speed[nozzle.pattern];
  const x = tip.x + aim.x * 16;
  const y = tip.y + aim.y * 16;
  const phase = (state.nextId * 0.618) % 1;
  control.clouds.push({
    ...{ id: state.nextId, x, y, prevX: x, prevY: y },
    ...{ speedX: way.x * speed, speedY: way.y * speed, ticks: 0, phase },
  });
  state.nextId += 1;
}

/** The clouds for one tick: the air slows them, and then they drift. An old cloud is gone. */
function moveClouds(control: PestControl): void {
  const { drag, drift, life } = POISON.cloud;
  const slow = Math.exp(-drag * TICK_SECONDS);
  control.clouds = control.clouds.filter((cloud) => {
    cloud.prevX = cloud.x;
    cloud.prevY = cloud.y;
    cloud.ticks += 1;
    cloud.speedX *= slow;
    cloud.speedY *= slow;
    const sway = Math.sin(cloud.ticks * TICK_SECONDS * 0.9 + cloud.phase * 6.3) * 7;
    cloud.x += (cloud.speedX + drift.x + sway) * TICK_SECONDS;
    cloud.y += (cloud.speedY + drift.y) * TICK_SECONDS;
    const away = Math.abs(cloud.x) > HALF.width + 200 || Math.abs(cloud.y) > HALF.height + 200;
    return cloud.ticks < ticksOf(life) && !away;
  });
}

/** The radius of a cloud now: it spreads. */
export function cloudRadius({ ticks }: Pick<PoisonCloud, "ticks">): number {
  const { start, end, seconds } = POISON.cloud.radius;
  return start + (end - start) * (1 - Math.exp(-(ticks * TICK_SECONDS) / seconds));
}

/** How thick a cloud is now, from 0 to 1: it thickens at its start, it fades at its end, and it clears at the end of the level. */
export function cloudThickness(control: Pick<PestControl, "endTicks">, cloud: PoisonCloud): number {
  const { life, thicken, fade } = POISON.cloud;
  const seconds = cloud.ticks * TICK_SECONDS;
  const own = Math.min(seconds / thicken, 1) * clamp((life - seconds) / fade, 0, 1);
  const clear =
    control.endTicks === null
      ? 1
      : clamp(1 - (control.endTicks * TICK_SECONDS) / POISON.clear, 0, 1);
  return own * clear;
}

/** True if Seven is in a cloud that is thick enough to hurt him. */
function isInCloud(control: PestControl, player: Point): boolean {
  const { harm, harmPart } = POISON.cloud;
  return control.clouds.some(
    (cloud) =>
      cloudThickness(control, cloud) > harm &&
      distanceOf(cloud, player) < cloudRadius(cloud) * harmPart + PLAYER_HIT_RADIUS * 0.5,
  );
}

/** The poison kills each pest in a thick cloud. Its pollen flies to Seven: two times its share. */
function poisonPests(state: GameState, control: PestControl, events: SimEvent[]): void {
  const { kill, killPart, settled } = POISON.cloud;
  const thick = control.clouds.filter(
    (cloud) =>
      cloudThickness(control, cloud) > kill && Math.hypot(cloud.speedX, cloud.speedY) < settled,
  );
  if (thick.length === 0) return;
  state.enemies = state.enemies.filter((enemy) => {
    if (!isOneOf(POISON_PESTS, enemy.kind) || enemy.hitPoints <= 0 || !isReachable(enemy))
      return true;
    const reach = bodyOf(enemy.kind).radius * 0.5;
    const cloud = thick.find((one) => distanceOf(one, enemy) < cloudRadius(one) * killPart + reach);
    if (cloud === undefined || !hurt(state, enemy, DEADLY, events)) return true;
    control.poisoned += 1;
    events.push({ type: "pest-poisoned", x: enemy.x, y: enemy.y });
    payGuest(state, control.book, enemy.id, enemy, true);
    return false;
  });
}

/** True when each nozzle has no spray left. */
function spraysOver(control: PestControl, group: PoisonGroup): boolean {
  return control.nozzles.every((nozzle) => sprayOf(group, nozzle) === undefined);
}

/** When the sprays are over and the last pest is gone, the clouds clear, and the end gives its pollen. */
function endLevel(
  state: GameState,
  control: PestControl,
  group: PoisonGroup,
  events: SimEvent[],
): void {
  if (control.endTicks !== null) {
    control.endTicks += 1;
    return;
  }
  if (!spraysOver(control, group) || !areGuestsGone(state, group.guests, control.book)) return;
  control.endTicks = 0;
  const at = { x: 0, y: HALF.height * 0.3 };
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

/** The time of the level, about: its last spray and a moment more. */
export function poisonLength({ puffs }: Pick<PoisonGroup, "puffs">): number {
  return Math.max(...puffs.map(({ at }) => at)) + POISON.warn + POISON.sweep.seconds + 1;
}

/** The part of the level that is over, from 0 to 1. */
export function poisonPart(state: GameState): number {
  const control = pestControlOf(state);
  const group = state.wave.poison;
  if (control === null || group === undefined) return 0;
  if (control.endTicks !== null) return 1;
  return Math.min(poisonSeconds(state) / poisonLength(group), 0.97);
}

/** The hint of the level now: at the start, when the second sprayer comes, and when the last pest is gone. */
export function poisonHint(state: GameState): LessonHint | null {
  const control = pestControlOf(state);
  const group = state.wave.poison;
  if (control === null || group === undefined) return null;
  if (control.endTicks !== null) return "pestsGone";
  const seconds = poisonSeconds(state);
  if (seconds < POISON.hintSeconds) return "poison";
  const second = puffsOf(group, 1)[0]?.at ?? Infinity;
  const from = second - LEAD_SECONDS;
  return seconds >= from && seconds < from + POISON.secondHint ? "sprayers" : null;
}

/** True if a cloud hurt Seven in this tick. */
export function poisonHurts(state: GameState): boolean {
  return pestControlOf(state)?.bitten === true;
}
