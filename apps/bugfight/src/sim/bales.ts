import {
  BALE_RIDERS,
  BALES,
  type BaleBody,
  type BaleGroup,
  type BaleSize,
  type BaleStart,
} from "../content/bales.ts";
import { bodyOf } from "../content/enemies.ts";
import type { Bale, BaleLane, BaleStorm } from "./bales-state.ts";
import { isBoss } from "./boss.ts";
import { clamp } from "./curves.ts";
import { isReachable } from "./enemy-kinds.ts";
import { ticksOf, type Point } from "./enemy-helpers.ts";
import type { SimEvent } from "./events.ts";
import { SIDE_FIELD, TICK_SECONDS, TICKS_PER_SECOND } from "./field.ts";
import { areGuestsGone, bringGuests, firstBook, payGuest, sendGrains } from "./guests.ts";
import { hurt } from "./hits.ts";
import type { LessonHint } from "./lesson.ts";
import { isPollenFlying } from "./loot.ts";
import { PLAYER_HIT_RADIUS, type GameState, type Wasp } from "./state.ts";
import { newWasp } from "./wasps.ts";
import { onThing } from "./thing-damage.ts";

// "Rolling Bales" ("Rollende Ballen"): a hazard level of chapter 7, from the side. The storm rolls bales of straw down the
// turned field (on the screen: from the right to the left). Lines of dust show the lane of each bale first. A bale takes the
// stones. A stone brakes it a little, and a stone off its middle turns it out of its lane. A bale that rolls to the side
// rolls over the enemies in its way: they pay two times their pollen. Many stones burst a bale. See `BALES` in
// `content/bales.ts`.

const { left: LEFT, right: RIGHT, top: TOP, bottom: BOTTOM } = SIDE_FIELD;
/** A damage that kills each enemy: what is under a bale is flat. */
const DEADLY = 1e6;
/** Seven hits the bales with his body also a little outside of them: this part of his circle counts. */
const SEVEN_PART = 0.7;
/** The riders sit this far apart on their bale, and this far behind its middle. */
const SEAT = { gap: 62, back: 12 };
/** A rider flies off when its bale is this near to the end of the field. */
const JUMP_OFF = 330;

/** The first state of the level: no wind yet. */
export function firstBaleStorm(): BaleStorm {
  return {
    ...{ bales: [], lanes: [], next: 0, book: firstBook(), bitten: false },
    ...{ burst: 0, flattened: 0, strikeTicks: 0, endTicks: null },
  };
}

/** The level of the bales, or null in other levels. */
export function baleStormOf(state: GameState): BaleStorm | null {
  return state.wave.bales === undefined ? null : state.attacks.bales;
}

/** The numbers of a bale of its size. */
export function baleBody(size: BaleSize): BaleBody {
  return BALES.sizes[size];
}

/** The seconds since the level started. */
export function baleSeconds(state: GameState): number {
  return (state.tick - state.round.startTick) / TICKS_PER_SECOND;
}

/** How far the warning of a lane is, from 0 to 1: at 1, its bale comes. */
export function lanePart({ ticks }: Pick<BaleLane, "ticks">): number {
  return clamp((ticks * TICK_SECONDS) / BALES.warn, 0, 1);
}

/** The level for one tick, after the shots and the enemies moved. */
export function balesPlay(state: GameState, events: SimEvent[]): void {
  const storm = baleStormOf(state);
  const group = state.wave.bales;
  if (storm === null || group === undefined) return;
  storm.strikeTicks = Math.max(storm.strikeTicks - 1, 0);
  for (const event of events)
    if (event.type === "enemy-died") payGuest(state, storm.book, event.id, event, false);
  bringGuests(state, group.guests, storm.book, baleSeconds(state));
  warnOnTime(state, storm, group, events);
  storm.lanes = storm.lanes.filter((lane) => {
    lane.ticks += 1;
    if (lanePart(lane) < 1) return true;
    storm.bales.push(newBale(state, storm, lane, events));
    return false;
  });
  for (const bale of storm.bales) moveBale(bale);
  knockApart(storm.bales, events);
  shotsAtBales(state, storm, events);
  for (const bale of storm.bales) ride(state, bale);
  storm.bales = storm.bales.filter((bale) => staysWhole(state, storm, bale, events));
  for (const bale of storm.bales) rollOver(state, storm, bale, events);
  storm.bitten =
    state.over === null &&
    storm.bales.some((bale) => isUnder(bale, state.player, PLAYER_HIT_RADIUS * SEVEN_PART));
  endLevel(state, storm, group, events);
}

/** The dust shows the lanes of the next bales. */
function warnOnTime(
  state: GameState,
  storm: BaleStorm,
  group: BaleGroup,
  events: SimEvent[],
): void {
  const seconds = baleSeconds(state);
  for (;;) {
    const start = group.bales[storm.next];
    if (start === undefined || start.at > seconds) return;
    storm.next += 1;
    const lane = newLane(state, start);
    storm.lanes.push(lane);
    events.push({ type: "bale-gust", x: lane.x, y: TOP - 200 });
  }
}

function newLane(state: GameState, { lane, size, riders = 0 }: BaleStart): BaleLane {
  const most = RIGHT - baleBody(size).wide / 2;
  const id = state.nextId;
  state.nextId += 1;
  const x = clamp(lane === "seven" ? state.player.x : lane, -most, most);
  return { id, x, size, riders, ticks: 0 };
}

/** The storm brings a bale over the top edge, with its riders. */
function newBale(state: GameState, storm: BaleStorm, lane: BaleLane, events: SimEvent[]): Bale {
  const { size, x } = lane;
  const { radius, speed, hitPoints } = baleBody(size);
  const y = TOP + radius + 6;
  const bale: Bale = {
    ...{ id: lane.id, size, x, y, prevX: x, prevY: y, speedX: 0, speedY: -speed, hitPoints },
    // Each bale shows another side of its straw first.
    ...{ turn: lane.id * 1.7, prevTurn: lane.id * 1.7, yaw: 0, prevYaw: 0 },
    ...{ riders: [], flattened: 0, hitTicks: 1000 },
  };
  for (let seat = 0; seat < lane.riders; seat++) {
    const wasp: Wasp = { ...newWasp(state.nextId, 0, seatOf(bale, seat, lane.riders), seat) };
    Object.assign(wasp, { state: "hovering", guest: true });
    state.nextId += 1;
    state.enemies.push(wasp);
    bale.riders.push(wasp.id);
    storm.book.guests.push({ id: wasp.id, share: BALES.riderGrains });
  }
  events.push({ type: "bale-rolls", x, y: TOP, size });
  return bale;
}

function seatOf(bale: Pick<Bale, "x" | "y">, seat: number, riders: number): Point {
  return { x: bale.x + (seat - (riders - 1) / 2) * SEAT.gap, y: bale.y + SEAT.back };
}

/** A bale for one tick: the wind brings it back to its speed, and it bounces off the sides of the field. */
function moveBale(bale: Bale): void {
  const { speed, wide, radius } = baleBody(bale.size);
  Object.assign(bale, {
    ...{ prevX: bale.x, prevY: bale.y, prevTurn: bale.turn, prevYaw: bale.yaw },
    hitTicks: bale.hitTicks + 1,
  });
  bale.speedY = Math.max(bale.speedY - BALES.wind.force * TICK_SECONDS, -speed);
  bale.speedX *= 1 - BALES.wind.drag * TICK_SECONDS;
  bale.x += bale.speedX * TICK_SECONDS;
  bale.y += bale.speedY * TICK_SECONDS;
  bale.turn += (Math.hypot(bale.speedX, bale.speedY) / radius) * TICK_SECONDS;
  const most = RIGHT - wide * 0.36;
  if (Math.abs(bale.x) > most && bale.x * bale.speedX > 0) {
    bale.x = clamp(bale.x, LEFT + wide * 0.36, most);
    bale.speedX *= -BALES.bounce;
  }
  // It points where it rolls, but it is heavy: it turns softly, and never all the way.
  const wanted = Math.atan2(bale.speedX, -bale.speedY) * 0.7;
  bale.yaw += (wanted - bale.yaw) * Math.min(6 * TICK_SECONDS, 1);
}

/** The place of a point in the measure of a bale: `across` along its length, `along` in its way. The bale can be turned. */
function placeIn(
  bale: Pick<Bale, "x" | "y" | "yaw">,
  point: Point,
): { across: number; along: number } {
  const dx = point.x - bale.x;
  const dy = point.y - bale.y;
  const cos = Math.cos(bale.yaw);
  const sin = Math.sin(bale.yaw);
  return { across: dx * cos + dy * sin, along: dy * cos - dx * sin };
}

/** True if a circle with the radius `room` is under the hard part of a bale. */
export function isUnder(
  bale: Pick<Bale, "x" | "y" | "yaw" | "size">,
  point: Point,
  room: number,
): boolean {
  const { wide, radius } = baleBody(bale.size);
  const { across, along } = placeIn(bale, point);
  return (
    Math.abs(across) < (wide / 2) * BALES.harm + room &&
    Math.abs(along) < radius * BALES.harm + room
  );
}

/** Two bales that touch push each other: the faster one gives its speed to the other one. */
function knockApart(bales: Bale[], events: SimEvent[]): void {
  bales.forEach((one, index) => {
    for (const other of bales.slice(index + 1)) {
      const a = baleBody(one.size);
      const b = baleBody(other.size);
      const dx = other.x - one.x;
      const dy = other.y - one.y;
      const overX = (a.wide + b.wide) / 2 - Math.abs(dx);
      const overY = (a.radius + b.radius) * 0.94 - Math.abs(dy);
      if (overX <= 0 || overY <= 0) continue;
      const all = a.mass + b.mass;
      if (overX < overY) {
        const way = dx < 0 ? -1 : 1;
        const nearer = (one.speedX - other.speedX) * way;
        one.x -= way * overX * (b.mass / all) * 0.2;
        other.x += way * overX * (a.mass / all) * 0.2;
        if (nearer <= 0) continue;
        const swing = (nearer * 1.6) / all;
        one.speedX -= way * swing * b.mass;
        other.speedX += way * swing * a.mass;
        if (nearer > 60)
          events.push({ type: "bale-knock", x: (one.x + other.x) / 2, y: (one.y + other.y) / 2 });
      } else {
        // One behind the other: the back one pushes the front one.
        const [front, back] = dy < 0 ? [other, one] : [one, other];
        back.y += overY * 0.2;
        if (front.speedY > back.speedY) {
          front.speedY = back.speedY;
          back.speedY *= 0.8;
        }
      }
    }
  });
}

/**
 * A hit at `from` with this damage: it brakes the bale, and off its middle it turns it to the other side. A hit at its left
 * end sends it to the right.
 */
export function pushBale(bale: Bale, from: Point, damage: number): void {
  const { mass, wide, speed } = baleBody(bale.size);
  const { brake, slowest, side, most, straight } = BALES.push;
  bale.hitPoints -= damage;
  bale.hitTicks = 0;
  const slowed = Math.min(bale.speedY + (damage * brake) / mass, -speed * slowest);
  bale.speedY = Math.max(bale.speedY, slowed);
  const off = clamp(placeIn(bale, from).across / (wide / 2), -1, 1);
  const share = Math.max(Math.abs(off) - straight, 0) / (1 - straight);
  bale.speedX = clamp(bale.speedX - Math.sign(off) * share * ((damage * side) / mass), -most, most);
}

/** The bale that a shot of this size touches. */
export function baleAt(state: GameState, shot: Point, size: number): Bale | undefined {
  return baleStormOf(state)?.bales.find((bale) => {
    const { wide, radius } = baleBody(bale.size);
    const { across, along } = placeIn(bale, shot);
    return Math.abs(across) < wide / 2 + size && Math.abs(along) < radius * 0.9 + size;
  });
}

/** The shots of this tick at the bales: a bale takes each stone. The gas goes over it. */
function shotsAtBales(state: GameState, storm: BaleStorm, events: SimEvent[]): void {
  const hits = (shot: Point, size: number, damage: number): boolean => {
    const bale = baleAt(state, shot, size);
    if (bale === undefined) return false;
    pushBale(bale, shot, onThing(state, damage));
    events.push({ type: "bale-hit", x: shot.x, y: shot.y });
    return true;
  };
  state.seeds = state.seeds.filter((seed) => !hits(seed, seed.radius, seed.damage));
  state.fluffs = state.fluffs.filter((fluff) => !hits(fluff, 8, fluff.damage));
  const { reach, damage } = BALES.burst;
  for (const burst of state.specialBursts)
    for (const bale of storm.bales)
      if (Math.hypot(bale.x - burst.x, bale.y - burst.y) < reach * burst.size)
        pushBale(bale, burst, damage * burst.size);
}

/** The enemies on a bale ride with it, until they attack, or until the bale comes to the end of the field. */
function ride(state: GameState, bale: Bale): void {
  if (bale.riders.length === 0) return;
  const riders = bale.riders.length;
  const off = bale.y < BOTTOM + JUMP_OFF;
  bale.riders = bale.riders.filter((id, seat) => {
    const rider = state.enemies.find((enemy) => enemy.id === id);
    if (rider?.kind !== BALE_RIDERS || rider.state !== "hovering") return false;
    const place = seatOf(bale, seat, riders);
    Object.assign(rider, place, homeOver(place));
    return !off;
  });
}

/** Where a rider flies when it has no bale: over the place, near the top. */
function homeOver({ x }: Point): { homeX: number; homeY: number } {
  return { homeX: clamp(x, -230, 230), homeY: 150 };
}

/** False when a bale is gone: it burst, or it rolled out of the field. */
function staysWhole(state: GameState, storm: BaleStorm, bale: Bale, events: SimEvent[]): boolean {
  if (bale.hitPoints > 0) return bale.y > BOTTOM - baleBody(bale.size).radius - 10;
  storm.burst += 1;
  events.push({ type: "bale-burst", x: bale.x, y: bale.y, size: bale.size });
  sendGrains(state, bale, baleBody(bale.size).pollen);
  // Its riders lost their seat: they are angry.
  for (const enemy of state.enemies)
    if (enemy.kind === BALE_RIDERS && bale.riders.includes(enemy.id)) enemy.angry = true;
  return false;
}

/** A bale that rolls to the side rolls over the enemies in its way, but not over its own riders. */
function rollOver(state: GameState, storm: BaleStorm, bale: Bale, events: SimEvent[]): void {
  if (Math.abs(bale.speedX) < BALES.rollOver) return;
  state.enemies = state.enemies.filter((enemy) => {
    if (enemy.hitPoints <= 0 || !isReachable(enemy) || isBoss(enemy)) return true;
    if (bale.riders.includes(enemy.id)) return true;
    if (!isUnder(bale, enemy, bodyOf(enemy.kind).radius * 0.6)) return true;
    if (!hurt(state, enemy, DEADLY, events)) return true;
    bale.flattened += 1;
    storm.flattened += 1;
    const { x, y } = enemy;
    events.push({ type: "bale-flattened", x, y, chain: bale.flattened });
    payGuest(state, storm.book, enemy.id, enemy, true);
    if (bale.flattened === BALES.strike) {
      storm.strikeTicks = ticksOf(BALES.strikeSeconds);
      events.push({ type: "strike", x, y });
    }
    return false;
  });
}

/** When the last bale and the last guest are gone, the storm is over, and the end gives its pollen. */
function endLevel(state: GameState, storm: BaleStorm, group: BaleGroup, events: SimEvent[]): void {
  if (storm.endTicks !== null) {
    storm.endTicks += 1;
    return;
  }
  const calm = storm.next >= group.bales.length && storm.lanes.length + storm.bales.length === 0;
  if (!calm || !areGuestsGone(state, group.guests, storm.book)) return;
  storm.endTicks = 0;
  const at = { x: 0, y: 0 };
  sendGrains(state, at, BALES.endPollen);
  events.push({ type: "bales-calm", ...at });
}

/** True until the storm is over and Seven has his pollen. */
export function areBalesRolling(state: GameState): boolean {
  const storm = baleStormOf(state);
  if (storm === null) return false;
  const { endTicks } = storm;
  return endTicks === null || endTicks < ticksOf(BALES.endSeconds) || isPollenFlying(state);
}

/** The time of the level, about: its last bale and the time that a bale needs to leave. */
export function balesLength({ bales }: Pick<BaleGroup, "bales">): number {
  return Math.max(0, ...bales.map(({ at }) => at)) + BALES.warn + 6;
}

/** The part of the level that is over, from 0 to 1. */
export function balesPart(state: GameState): number {
  const storm = baleStormOf(state);
  const group = state.wave.bales;
  if (storm === null || group === undefined) return 0;
  if (storm.endTicks !== null) return 1;
  return Math.min(baleSeconds(state) / balesLength(group), 0.97);
}

/** The hint of the level now: at the start, at a strike, when the first wasps ride in, and at the end. */
export function balesHint(state: GameState): LessonHint | null {
  const storm = baleStormOf(state);
  const group = state.wave.bales;
  if (storm === null || group === undefined) return null;
  if (storm.endTicks !== null) return "balesCalm";
  if (storm.strikeTicks > 0) return "baleStrike";
  const seconds = baleSeconds(state);
  if (seconds < BALES.hintSeconds) return "bales";
  const ridden = group.bales.find(({ riders }) => riders !== undefined)?.at ?? Infinity;
  return seconds >= ridden && seconds < ridden + BALES.riderHint ? "baleRiders" : null;
}

/** True if a bale rolled over Seven in this tick. */
export function balesHurt(state: GameState): boolean {
  return baleStormOf(state)?.bitten === true;
}
