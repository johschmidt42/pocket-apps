import { CAVE_CRICKET, type CaveCricketGroup } from "../content/cave-jumpers.ts";
import { clamp, smooth } from "./curves.ts";
import { aimAt, setState, ticksOf, type Point } from "./enemy-helpers.ts";
import type { SimEvent } from "./events.ts";
import { FIELD, TICK_SECONDS } from "./field.ts";
import { random } from "./random.ts";
import type { CaveCricket, Enemy, GameState } from "./state.ts";
import type { CaveCricketAttack } from "./state-cave-jumpers.ts";
import type { Side } from "./state-enemy-base.ts";
import { aimPointOf } from "./target.ts";

// The cave cricket ("Höhlenschrecke", chapter 8). It sits on a side wall, and its very long feelers sweep the field. Where a
// tip finds Seven, it leaps next: in a long arc through his place to the other wall. A curtain of drops falls out of the arc.
// After the leap, it clings to the wall and is weak. See `CAVE_CRICKET` in `content/cave-jumpers.ts`.

const { wall, feelers, leap, curtain, cling } = CAVE_CRICKET;
/** A cricket waits this far out of the field. */
const OUTSIDE = FIELD.width / 2 + 90;
/** It tries this many places on the other wall, and takes the one with the most room. */
const TRIES = 6;
/** The outer part of a feeler is checked at this many points. */
const TIP_POINTS = 6;
const CURTAIN_TICKS = ticksOf(curtain.everySeconds);

const isCaveCricket = (enemy: Enemy): enemy is CaveCricket => enemy.kind === "cavecricket";

const between = ([from = 0, to = 0]: readonly number[], part: number) => from + (to - from) * part;

/** Adds the cave crickets of a wave to the list: in turns at the left and at the right wall, one under the other. */
export function addCaveCrickets(group: CaveCricketGroup, enemies: Enemy[]): void {
  const rows = Math.max(Math.ceil(group.count / 2), 1);
  for (let slot = 0; slot < group.count; slot++) {
    const side: Side = slot % 2 === 0 ? -1 : 1;
    const row = Math.floor(slot / 2) + (side === 1 ? 0.5 : 0);
    const x = side * OUTSIDE;
    const y = group.top - (row / rows) * wall.down * 0.9;
    enemies.push({
      kind: "cavecricket",
      id: enemies.length + 1,
      x,
      y,
      prevX: x,
      prevY: y,
      hitPoints: CAVE_CRICKET.hitPoints,
      state: "waiting",
      stateTicks: 0,
      delayTicks: ticksOf(0.2 + slot * CAVE_CRICKET.entryGapSeconds),
      gasTicks: 0,
      side,
      phase: (slot * 0.37) % 1,
      sweepTicks: 0,
      // The first ones lose their patience one after the other.
      patienceTicks: ticksOf(leap.firstSeconds + 0.8 + slot * 0.7),
      found: false,
      fromX: x,
      fromY: y,
      cornerX: x,
      cornerY: y,
      toX: side * wall.x,
      toY: y,
      leapTicks: 1,
      aimX: -side,
      aimY: 0,
    });
  }
}

/** The start of the attacks of the cave crickets. */
export function firstCaveCricketAttack(): CaveCricketAttack {
  return { ticks: ticksOf(leap.firstSeconds) };
}

/** How far its feelers are out now, from 0 to 1. `ticks` can be a part of a tick. */
export function feelersOut(cricket: CaveCricket, ticks = cricket.stateTicks): number {
  const part = ticks / ticksOf(feelers.growSeconds);
  switch (cricket.state) {
    case "feeling":
      return smooth(part);
    case "crouching":
      // It pulls them in only at the end of its crouch: until then, they lie on the place that they found.
      return 1 - 0.8 * smooth((ticks / ticksOf(leap.crouchSeconds) - 0.55) / 0.45);
    case "waiting":
    case "entering":
    case "leaping":
    case "clinging":
      return 0;
  }
}

/** A feeler: its root, its direction (in radians), its length now, and how far its middle hangs to its side. */
export type Feeler = Point & { angle: number; length: number; bend: number };

/** The two feelers of a cricket now: the upper one and the lower one. `ticks`: since the sweep began. */
export function feelersOf(
  cricket: CaveCricket,
  ticks = cricket.sweepTicks,
  out = feelersOut(cricket),
): Feeler[] {
  const time = (ticks * TICK_SECONDS * feelers.perSecond + cricket.phase) * 2 * Math.PI;
  return [1, -1].map((which) => {
    // The two do not sweep in the same time: they cross and part.
    const swing = Math.sin(time + which * 0.55) * feelers.sweep;
    const down = feelers.down + swing - (which * feelers.apart) / 2;
    return {
      x: cricket.x - cricket.side * 22,
      y: cricket.y + which * 5,
      // From the left wall, it points to the right and down.
      angle: cricket.side === -1 ? -down : Math.PI + down,
      length: feelers.length * out,
      // The tip drags behind the sweep.
      bend: Math.cos(time + which * 0.55) * feelers.bend * cricket.side,
    };
  });
}

/** The point of a feeler at `part` of its length: it bends more and more to its tip. */
export function onFeeler({ x, y, angle, length, bend }: Feeler, part: number): Point {
  const along = length * part;
  const aside = length * bend * part * part;
  return {
    x: x + Math.cos(angle) * along - Math.sin(angle) * aside,
    y: y + Math.sin(angle) * along + Math.cos(angle) * aside,
  };
}

/** True if the outer part of a feeler touches the point. */
export function feelersFind(cricket: CaveCricket, point: Point): boolean {
  if (cricket.state !== "feeling" || feelersOut(cricket) < 1) return false;
  return feelersOf(cricket).some((feeler) => {
    let last = onFeeler(feeler, feelers.tip);
    for (let step = 1; step <= TIP_POINTS; step++) {
      const next = onFeeler(feeler, feelers.tip + ((1 - feelers.tip) * step) / TIP_POINTS);
      if (farFromLine(point, last, next) < feelers.reach) return true;
      last = next;
    }
    return false;
  });
}

/** The distance of a point from the line between two points. */
export function farFromLine(point: Point, from: Point, to: Point): number {
  const dx = to.x - from.x;
  const dy = to.y - from.y;
  const long = dx * dx + dy * dy;
  const part =
    long === 0 ? 0 : clamp(((point.x - from.x) * dx + (point.y - from.y) * dy) / long, 0, 1);
  return Math.hypot(point.x - from.x - dx * part, point.y - from.y - dy * part);
}

/** The height on the other wall with the most room to the other crickets. */
function landingHeight(state: GameState, cricket: CaveCricket, group: CaveCricketGroup): number {
  const others = state.enemies
    .filter(isCaveCricket)
    .filter(({ id, toX }) => id !== cricket.id && toX * cricket.side < 0);
  let best = 0;
  let most = -1;
  for (let tried = 0; tried < TRIES; tried++) {
    const y = group.top - random(state) * wall.down;
    const room = Math.min(wall.apart, ...others.map((other) => Math.abs(other.toY - y)));
    if (room <= most) continue;
    best = y;
    most = room;
  }
  return best;
}

/** Sets the arc of its leap: in its middle, it goes through `via`. */
function setArc(cricket: CaveCricket, via: Point): void {
  const x = clamp(via.x, -leap.viaX, leap.viaX);
  const y = Math.max(via.y, leap.lowest);
  cricket.cornerX = 2 * x - (cricket.fromX + cricket.toX) / 2;
  cricket.cornerY = 2 * y - (cricket.fromY + cricket.toY) / 2;
}

/** The place in the arc at `part` of the leap. */
export function onArc(cricket: CaveCricket, part: number): Point {
  const rest = 1 - part;
  const mix = (from: number, corner: number, to: number) =>
    rest * rest * from + 2 * rest * part * corner + part * part * to;
  return {
    x: mix(cricket.fromX, cricket.cornerX, cricket.toX),
    y: Math.max(mix(cricket.fromY, cricket.cornerY, cricket.toY), leap.lowest),
  };
}

/** The length of the arc, roughly: from point to point. */
function arcLength(cricket: CaveCricket): number {
  let long = 0;
  let last = onArc(cricket, 0);
  for (let step = 1; step <= 8; step++) {
    const next = onArc(cricket, step / 8);
    long += Math.hypot(next.x - last.x, next.y - last.y);
    last = next;
  }
  return long;
}

/** The part of its leap that is over, from 0 to 1. `ticks` can be a part of a tick. */
export function leapPart(cricket: CaveCricket, ticks = cricket.stateTicks): number {
  return clamp(ticks / cricket.leapTicks, 0, 1);
}

/** It crouches: its arc goes through the place of Seven, or somewhere over him if it only lost its patience. */
function crouch(
  state: GameState,
  cricket: CaveCricket,
  group: CaveCricketGroup,
  found: boolean,
  events: SimEvent[],
): void {
  const seven = aimPointOf(state, cricket);
  cricket.found = found;
  cricket.fromX = cricket.x;
  cricket.fromY = cricket.y;
  cricket.toX = -cricket.side * wall.x;
  cricket.toY = landingHeight(state, cricket, group);
  setArc(
    cricket,
    found ? seven : { x: (random(state) - 0.5) * 500, y: seven.y + 40 + random(state) * 230 },
  );
  state.attacks.cavecricket.ticks = ticksOf(leap.gapSeconds);
  setState(cricket, "crouching");
  events.push({
    type: found ? "cavecricket-found" : "cavecricket-crouch",
    x: cricket.x,
    y: cricket.y,
  });
}

/** It leaps along its arc, and its legs shake drops off. */
function fly(state: GameState, cricket: CaveCricket, events: SimEvent[]): void {
  const part = leapPart(cricket);
  const next = onArc(cricket, part);
  aimAt(cricket, onArc(cricket, Math.min(part + 0.03, 1)));
  cricket.x = next.x;
  cricket.y = next.y;
  if (part > 0.06 && part < 0.94 && cricket.stateTicks % CURTAIN_TICKS === 0) {
    state.drops.push({
      ...{ x: next.x, y: next.y, prevX: next.x, prevY: next.y },
      ...{ speedX: 0, speedY: -curtain.speed, radius: curtain.radius },
    });
  }
  if (part < 1) return;
  cricket.side = cricket.side === 1 ? -1 : 1;
  cricket.aimX = -cricket.side;
  cricket.aimY = 0;
  setState(cricket, "clinging");
  events.push({ type: "cavecricket-land", x: cricket.x, y: cricket.y });
}

/** Moves one cave cricket for one tick. */
export function moveCaveCricket(
  state: GameState,
  cricket: CaveCricket,
  _group: CaveCricketGroup,
  events: SimEvent[],
): void {
  switch (cricket.state) {
    case "waiting":
      if (cricket.stateTicks >= cricket.delayTicks) setState(cricket, "entering");
      return;
    case "entering": {
      const part = smooth(cricket.stateTicks / ticksOf(CAVE_CRICKET.entrySeconds));
      cricket.x = cricket.fromX + (cricket.toX - cricket.fromX) * part;
      if (part >= 1) setState(cricket, "feeling");
      return;
    }
    case "feeling":
      cricket.sweepTicks += 1;
      return;
    case "crouching":
      if (cricket.found && cricket.stateTicks < ticksOf(leap.crouchSeconds * leap.aimPart))
        setArc(cricket, aimPointOf(state, cricket));
      if (cricket.stateTicks < ticksOf(leap.crouchSeconds)) return;
      cricket.leapTicks = Math.max(ticksOf(arcLength(cricket) / leap.speed), 1);
      setState(cricket, "leaping");
      events.push({ type: "cavecricket-leap", x: cricket.x, y: cricket.y });
      return;
    case "leaping":
      fly(state, cricket, events);
      return;
    case "clinging":
      if (cricket.stateTicks < ticksOf(cling.seconds)) return;
      cricket.patienceTicks = ticksOf(between(leap.patienceSeconds, random(state)));
      setState(cricket, "feeling");
      return;
  }
}

const isBusy = ({ state: now }: CaveCricket) => now === "crouching" || now === "leaping";

/** The next leap: the cricket whose feelers find Seven, or one that lost its patience. */
export function startCaveCricketAttacks(
  state: GameState,
  free: CaveCricket[],
  group: CaveCricketGroup,
  events: SimEvent[],
): void {
  const attack = state.attacks.cavecricket;
  attack.ticks -= 1;
  if (attack.ticks > 0 || free.filter(isBusy).length >= leap.most) return;
  const seven = aimPointOf(state, null);
  const finder = free.find((cricket) => feelersFind(cricket, seven));
  if (finder !== undefined) {
    crouch(state, finder, group, true, events);
    return;
  }
  // With few left, they lose their patience sooner.
  const hurry = free.length <= leap.fewFrom ? 0.6 : 1;
  const bored = free.find(
    (cricket) => cricket.state === "feeling" && cricket.stateTicks >= cricket.patienceTicks * hurry,
  );
  if (bored === undefined) return;
  crouch(state, bored, group, false, events);
}

/** The damage of a hit: while it clings to the wall after its leap, it is weak. */
export function caveCricketDamage(cricket: CaveCricket, damage: number): number {
  return cricket.state === "clinging" ? damage * cling.damage : damage;
}
