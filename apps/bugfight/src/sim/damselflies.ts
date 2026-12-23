import { ownStones } from "./friend-shots.ts";
import type { FieldView } from "../content/field-view.ts";
import { DAMSELFLY, type DamselflyGroup } from "../content/dancers.ts";
import { clamp, smooth } from "./curves.ts";
import {
  aimAt,
  RETRY_SECONDS,
  setState,
  ticksOf,
  type Countdown,
  type Heading,
  type Point,
} from "./enemy-helpers.ts";
import type { SimEvent } from "./events.ts";
import { acrossOf, depthOf, FRONT_FIELD, SIDE_FIELD, TICK_SECONDS, type Field } from "./field.ts";
import { alongPath, pathLength, samplePath } from "./paths.ts";
import { random } from "./random.ts";
import type { Damselfly, Enemy, GameState, Side } from "./state.ts";
import { aimPointOf } from "./target.ts";

// The damselflies of the pond. They hang and jerk, and step aside from a stone (`stepAside()`): each stone costs a breath.
// Without breath, they hang still and take double damage. Two of them draw a wheel in the air, then they dart in mirror
// pictures through the field. See `DAMSELFLY` in `content/dancers.ts`.

/** They wait this far over the side edges. */
const OUTSIDE = 90;
/** The tries for a new place that is not near another one. */
const TRIES = 12;
/** The middle of the wheel and the lines of the dart keep this distance from the side edges. */
const EDGE = 40;

/** A random number between two numbers. */
function between(state: GameState, [from = 0, to = 0]: readonly number[]): number {
  return from + (to - from) * random(state);
}

/** The place number `slot` of `count` at the start: spread over the width, by turns high and low. */
function firstPlace(slot: number, { count, top }: DamselflyGroup, field: Field): Point {
  const { area } = DAMSELFLY;
  return {
    x: count <= 1 ? 0 : ((slot / (count - 1)) * 2 - 1) * acrossOf(field, area.x) * 0.85,
    y: top - depthOf(field, area.down) * (slot % 2 === 0 ? 0.15 : 0.6),
  };
}

/** Adds the damselflies of a wave. They wait out of the field, each one at the side of its place. */
export function addDamselflies(
  group: DamselflyGroup,
  enemies: Enemy[],
  field: Field = FRONT_FIELD,
): void {
  for (let slot = 0; slot < group.count; slot++) {
    const goal = firstPlace(slot, group, field);
    const side: Side = goal.x < 0 ? -1 : 1;
    const x = side * (field.right + OUTSIDE);
    const y = goal.y + 60;
    enemies.push({
      kind: "damselfly",
      id: enemies.length + 1,
      x,
      y,
      prevX: x,
      prevY: y,
      hitPoints: DAMSELFLY.hitPoints,
      state: "waiting",
      stateTicks: 0,
      delayTicks: ticksOf(slot * DAMSELFLY.entryGapSeconds),
      gasTicks: 0,
      fromX: x,
      fromY: y,
      goalX: goal.x,
      goalY: goal.y,
      lastTicks: 0,
      breath: DAMSELFLY.breaths,
      restTicks: 0,
      side,
      wheelX: 0,
      wheelY: 0,
      aside: 0,
      aimX: 0,
      aimY: -1,
    });
  }
}

/** It starts a way from its place to a goal. */
function setOff(fly: Damselfly, goal: Point, state: Damselfly["state"]): void {
  fly.fromX = fly.x;
  fly.fromY = fly.y;
  fly.goalX = goal.x;
  fly.goalY = goal.y;
  setState(fly, state);
}

/** Its point on its way now: `part` from 0 (the start) to 1 (the goal). */
function onWay(fly: Damselfly, part: number): void {
  fly.x = fly.fromX + (fly.goalX - fly.fromX) * part;
  fly.y = fly.fromY + (fly.goalY - fly.fromY) * part;
}

/** The part of its time in this state. */
const partOf = (fly: Damselfly, seconds: number): number =>
  Math.min(fly.stateTicks / ticksOf(seconds), 1);

/** Fast at first, soft at the end: it stands at once. */
const brake = (part: number): number => 1 - (1 - part) ** 3;

/** It hangs at its place for a time. */
function hang(state: GameState, fly: Damselfly): void {
  fly.lastTicks = ticksOf(between(state, DAMSELFLY.hangSeconds));
  setState(fly, "hanging");
}

/** A new place: in its area, in the distance of a jerk, not near the place of another one. */
function nextPlace(state: GameState, fly: Damselfly, top: number): Point {
  const { area, jerk } = DAMSELFLY;
  const wide = acrossOf(state.field, area.x);
  const down = depthOf(state.field, area.down);
  const others = state.enemies.filter(
    (enemy): enemy is Damselfly => enemy.kind === "damselfly" && enemy.id !== fly.id,
  );
  let goal = { x: fly.x, y: fly.y };
  for (let tried = 0; tried < TRIES; tried++) {
    const angle = random(state) * 2 * Math.PI;
    const reach = between(state, [jerk.least, jerk.most]);
    goal = {
      x: clamp(fly.x + Math.cos(angle) * reach, -wide, wide),
      y: clamp(fly.y + Math.sin(angle) * reach * 0.7, top - down, top),
    };
    const { x, y } = goal;
    const free = others.every((other) => Math.hypot(other.goalX - x, other.goalY - y) > area.apart);
    if (free && Math.hypot(x - fly.x, y - fly.y) > jerk.least * 0.7) break;
  }
  return goal;
}

/** True while it can see a stone: in the wheel and in its dart, it sees only its partner and its way. */
const isAwake = (fly: Damselfly): boolean => fly.state === "hanging" || fly.state === "jerking";

/**
 * A stone comes at it: it steps aside in a flash, to the side on which it is already. Each stone that comes at it now costs
 * one breath: thus two stones side by side cost both. The step does not look where it lands: a second stone can wait there.
 */
export function stepAside(state: GameState, fly: Damselfly, events: SimEvent[]): void {
  if (!isAwake(fly) || fly.restTicks > 0 || fly.breath <= 0) return;
  const { sight, margin, distance } = DAMSELFLY.dodge;
  let stones = 0;
  let way: Point | null = null;
  for (const shot of [...ownStones(state), ...state.fluffs]) {
    const speed = Math.hypot(shot.speedX, shot.speedY);
    if (speed === 0) continue;
    const alongX = shot.speedX / speed;
    const alongY = shot.speedY / speed;
    const dx = fly.x - shot.x;
    const dy = fly.y - shot.y;
    const ahead = dx * alongX + dy * alongY;
    const across = dx * alongY - dy * alongX;
    if (ahead < 0 || ahead > sight || Math.abs(across) > DAMSELFLY.radius + margin) continue;
    stones += 1;
    if (way !== null) continue;
    let side = across >= 0 ? 1 : -1;
    if (Math.abs(fly.x + alongY * side * distance) > state.field.right - EDGE) side = -side;
    way = { x: alongY * side * distance, y: -alongX * side * distance };
  }
  if (way === null) return;
  fly.breath = Math.max(fly.breath - stones, 0);
  const goal = { x: fly.x + way.x, y: fly.y + way.y };
  events.push({ type: "damselfly-dodge", x: fly.x, y: fly.y, toX: goal.x, toY: goal.y });
  setOff(fly, goal, "dodging");
}

/** The line of the dart for the right one, from the top of the wheel: the middle of the wheel is x = 0. */
const { half } = DAMSELFLY.dart;
const DART_POINTS: readonly Point[] = [
  { x: DAMSELFLY.wheel.radius[1] ?? 60, y: DAMSELFLY.wheel.height },
  { x: half * 0.9, y: 110 },
  { x: half, y: -20 },
  { x: half, y: -170 },
  { x: half + 6, y: -310 },
  { x: half + 90, y: -392 },
  { x: half + 250, y: -405 },
  { x: half + 420, y: -350 },
  { x: half + 560, y: -200 },
];

/** A height of the wheel or of the dart in this field: as far from the top, in the measure of the field. */
const heightIn = (field: Field, y: number): number => field.top - depthOf(field, field.top - y);

/** The line of the dart in a field. In a level from the side, it is longer, and it turns out more tightly at its end. */
function dartIn(field: Field) {
  const line = samplePath(
    DART_POINTS.map(({ x, y }) => ({
      x: x > half ? half + acrossOf(field, x - half) : x,
      y: heightIn(field, y),
    })),
  );
  return { line, seconds: pathLength(line) / DAMSELFLY.dart.speed };
}
const DARTS: Record<FieldView, ReturnType<typeof dartIn>> = {
  front: dartIn(FRONT_FIELD),
  side: dartIn(SIDE_FIELD),
};

/** The point of the line of a damselfly in the wheel, at a part of it (0 to 1). */
export function dartPoint(fly: Damselfly, part: number, view: FieldView = "front"): Point {
  const { x, y } = alongPath(DARTS[view].line, part);
  return { x: fly.wheelX + fly.side * x, y };
}

/**
 * The part of its line where it is now: 0 in the wheel while its line shows, then up to 1. Null without a line: the view
 * draws the warning with it, and the bot gets out of the way.
 */
export function dartPart(fly: Damselfly, view: FieldView = "front"): number | null {
  if (fly.state === "darting") return partOf(fly, DARTS[view].seconds);
  return fly.state === "circling" && isLocked(fly) ? 0 : null;
}

/** True when the wheel does not follow Seven any more: its lines show. */
const isLocked = (fly: Damselfly): boolean =>
  fly.stateTicks >= ticksOf(DAMSELFLY.wheel.seconds - DAMSELFLY.wheel.lockSeconds);

/** Its angle in the wheel at a part of it: faster and faster. It ends at its own side of the wheel. */
function wheelAngle(fly: Damselfly, part: number): number {
  const { turns } = DAMSELFLY.wheel;
  const left = turns * 2 * Math.PI * (1 - part ** 1.5);
  return (fly.side === 1 ? 0 : Math.PI) + left;
}

/** Its point in the wheel at a part of its time. */
function inWheel(fly: Damselfly, part: number): Point {
  const [wide = 0, tight = 0] = DAMSELFLY.wheel.radius;
  const radius = wide + (tight - wide) * part;
  const angle = wheelAngle(fly, part);
  return {
    x: fly.wheelX + Math.cos(angle) * radius,
    y: fly.wheelY + Math.sin(angle) * radius,
  };
}

/** The wheel follows Seven to the sides: one of its two lines goes through his place. */
function follow(state: GameState, fly: Damselfly): void {
  const most = state.field.right - EDGE - half;
  const wanted = clamp(aimPointOf(state, fly).x + fly.aside, -most, most);
  const step = DAMSELFLY.wheel.follow * TICK_SECONDS;
  fly.wheelX += clamp(wanted - fly.wheelX, -step, step);
}

/** Moves one damselfly for one tick. */
export function moveDamselfly(
  state: GameState,
  fly: Damselfly,
  group: DamselflyGroup,
  events: SimEvent[],
): void {
  if (fly.restTicks > 0) fly.restTicks -= 1;
  stepAside(state, fly, events);
  switch (fly.state) {
    case "waiting":
      if (fly.stateTicks >= fly.delayTicks) setState(fly, "entering");
      return;
    case "entering": {
      // In jerks: in each one it is fast, then it stands for a moment.
      const { entryJerks, entrySeconds } = DAMSELFLY;
      const jerks = partOf(fly, entrySeconds) * entryJerks;
      const done = Math.min(Math.floor(jerks), entryJerks - 1);
      onWay(fly, (done + smooth((jerks - done) * 1.6)) / entryJerks);
      if (fly.stateTicks >= ticksOf(entrySeconds)) hang(state, fly);
      return;
    }
    case "hanging":
      if (fly.stateTicks >= fly.lastTicks) setOff(fly, nextPlace(state, fly, group.top), "jerking");
      return;
    case "jerking":
      onWay(fly, brake(partOf(fly, DAMSELFLY.jerk.seconds)));
      if (fly.stateTicks >= ticksOf(DAMSELFLY.jerk.seconds)) hang(state, fly);
      return;
    case "dodging":
      onWay(fly, brake(partOf(fly, DAMSELFLY.dodge.seconds)));
      if (fly.stateTicks < ticksOf(DAMSELFLY.dodge.seconds)) return;
      fly.restTicks = ticksOf(DAMSELFLY.dodge.restSeconds);
      if (fly.breath > 0) hang(state, fly);
      else setState(fly, "winded");
      return;
    case "winded":
      if (fly.stateTicks < ticksOf(DAMSELFLY.winded.seconds)) return;
      fly.breath = DAMSELFLY.breaths;
      setOff(fly, nextPlace(state, fly, group.top), "jerking");
      return;
    case "joining": {
      follow(state, fly);
      const at = inWheel(fly, 0);
      fly.goalX = at.x;
      fly.goalY = at.y;
      onWay(fly, smooth(partOf(fly, DAMSELFLY.wheel.joinSeconds)));
      if (fly.stateTicks >= ticksOf(DAMSELFLY.wheel.joinSeconds)) setState(fly, "circling");
      return;
    }
    case "circling": {
      if (!isLocked(fly)) follow(state, fly);
      const part = partOf(fly, DAMSELFLY.wheel.seconds);
      const at = inWheel(fly, part);
      // Its head follows its circle.
      aimAt(fly, inWheel(fly, part + 0.02));
      fly.x = at.x;
      fly.y = at.y;
      if (part >= 1) setState(fly, "darting");
      return;
    }
    case "darting": {
      const part = partOf(fly, DARTS[state.field.view].seconds);
      aimAt(fly, dartPoint(fly, Math.min(part + 0.04, 1), state.field.view));
      const at = dartPoint(fly, part, state.field.view);
      fly.x = at.x;
      fly.y = at.y;
      if (part < 1) return;
      setOff(fly, nextHome(state, fly, group), "returning");
      return;
    }
    case "returning":
      onWay(fly, smooth(partOf(fly, DAMSELFLY.dart.returnSeconds)));
      if (fly.stateTicks < ticksOf(DAMSELFLY.dart.returnSeconds)) return;
      fly.aimX = 0;
      fly.aimY = -1;
      hang(state, fly);
      return;
  }
}

/** After a dart, it flies up to a place at its side of the field. */
function nextHome(state: GameState, fly: Damselfly, group: DamselflyGroup): Point {
  const { area } = DAMSELFLY;
  const side = fly.x < 0 ? -1 : 1;
  return {
    x: side * acrossOf(state.field, area.x) * between(state, [0.35, 1]),
    y: group.top - depthOf(state.field, area.down) * random(state) * 0.8,
  };
}

/** A hit while it is out of breath does more. */
export function damselflyDamage(fly: Damselfly, damage: number): number {
  return fly.state === "winded" ? damage * DAMSELFLY.winded.damage : damage;
}

/** True while it attacks: in the wheel and in its dart. */
export function isWheeling(fly: Damselfly): boolean {
  return fly.state === "joining" || fly.state === "circling" || fly.state === "darting";
}

/** The line of its dart, for the turn of the figure. Null at other times. */
export function dartLine(fly: Damselfly): Heading | null {
  return fly.state === "darting" ? fly : null;
}

/** The first wheel comes after a time. */
export function firstWheel(): Countdown {
  return { ticks: ticksOf(DAMSELFLY.firstAttackSeconds) };
}

/**
 * The wheels: when it is time, the two nearest damselflies that hang or jerk fly into a wheel, one on each side. The last one
 * draws its circle alone: then its line goes through the place of Seven.
 */
export function startWheels(state: GameState, free: Damselfly[]): void {
  if (state.over !== null) return;
  const attack = state.attacks.damselfly;
  attack.ticks -= 1;
  if (attack.ticks > 0) return;
  const ready = free.filter(isAwake);
  const attacking = free.filter(isWheeling).length;
  const first = ready[Math.floor(random(state) * ready.length)];
  // A pair is better than a lonely dance: while others live, one waits for its partner.
  const alone = free.length === 1;
  if (
    first === undefined ||
    attacking > DAMSELFLY.mostAttacking - 2 ||
    (ready.length < 2 && !alone)
  ) {
    attack.ticks = ticksOf(RETRY_SECONDS);
    return;
  }
  const far = (fly: Damselfly) => Math.hypot(fly.x - first.x, fly.y - first.y);
  const pair = ready.toSorted((one, other) => far(one) - far(other)).slice(0, 2);
  // The wheel goes to the side on which the field has more room, else by the dice.
  const player = aimPointOf(state, null);
  const roomy =
    Math.abs(player.x) > acrossOf(state.field, 300)
      ? -Math.sign(player.x)
      : random(state) < 0.5
        ? -1
        : 1;
  const ordered = pair.toSorted((one, other) => one.x - other.x);
  for (const [index, fly] of ordered.entries()) {
    fly.side = alone ? (roomy === 1 ? -1 : 1) : index === 0 ? -1 : 1;
    fly.aside = roomy * half;
    fly.wheelX = clamp(
      player.x + fly.aside,
      half + EDGE - state.field.right,
      state.field.right - EDGE - half,
    );
    fly.wheelY = heightIn(state.field, DAMSELFLY.wheel.height);
    setOff(fly, inWheel(fly, 0), "joining");
  }
  attack.ticks = ticksOf(DAMSELFLY.attackEverySeconds);
}
