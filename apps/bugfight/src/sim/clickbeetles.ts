import { CLICK_BEETLE, type ClickBeetleGroup } from "../content/hoppers.ts";
import { clamp, smooth } from "./curves.ts";
import {
  ABOVE_FIELD,
  aimAt,
  RETRY_SECONDS,
  setState,
  ticksOf,
  type Heading,
  type Point,
} from "./enemy-helpers.ts";
import type { HitBy } from "./enemy-kinds.ts";
import type { SimEvent } from "./events.ts";
import { FIELD, TICK_SECONDS } from "./field.ts";
import { random } from "./random.ts";
import type { ClickBeetle } from "./state-hoppers.ts";
import type { Enemy, GameState } from "./state.ts";
import { aimPointOf } from "./target.ts";

// The click beetle ("Schnellkäfer", chapter 7). Its back is a shield: it dives at Seven back first. When it misses, or when
// enough stones hit it, it lands on its back over Seven: then it is weak. It bends, clicks, and flips high through the air
// to a new place. The click throws a ring of shots with a gap. See `CLICK_BEETLE` in `content/hoppers.ts`.

const { hover, dive, shield, toss, lie, click, again } = CLICK_BEETLE;

/** It tries this many places for its next landing, and takes the best one. */
const TRIES = 6;
/** The places on its back and at the top keep this far from the side edges. */
const SIDE = FIELD.width / 2 - 110;
/** The ticks of the bend at which it makes its two small sounds. */
const BEND_TICKS = click.ticks.map(ticksOf);

const isClickBeetle = (enemy: Enemy): enemy is ClickBeetle => enemy.kind === "clickbeetle";

const between = ([from = 0, to = 0]: readonly number[], part: number) => from + (to - from) * part;

/** True in the warning of a dive and in the dive. */
const isAttacking = (now: ClickBeetle["state"]) => now === "aiming" || now === "diving";

/** The place of a beetle at the start: a wide row, each second one lower. */
function firstHome(group: ClickBeetleGroup, slot: number): Point {
  const reach = FIELD.width / 2 - hover.edge;
  const part = group.count === 1 ? 0.5 : slot / (group.count - 1);
  return { x: (part * 2 - 1) * reach, y: group.top - (slot % 2 === 0 ? 0 : 70) };
}

/** Adds the click beetles of a wave to the list. Each one waits over the top edge, over its place. */
export function addClickBeetles(group: ClickBeetleGroup, enemies: Enemy[]): void {
  for (let slot = 0; slot < group.count; slot++) {
    const { x, y } = firstHome(group, slot);
    enemies.push({
      kind: "clickbeetle",
      id: enemies.length + 1,
      x,
      y: ABOVE_FIELD,
      prevX: x,
      prevY: ABOVE_FIELD,
      hitPoints: CLICK_BEETLE.hitPoints,
      state: "waiting",
      stateTicks: 0,
      // From the middle out, not one after the other from the left.
      delayTicks: ticksOf(((slot * 2) % group.count) * CLICK_BEETLE.entryGapSeconds),
      gasTicks: 0,
      homeX: x,
      homeY: y,
      phase: (slot * 0.37) % 1,
      fromX: x,
      fromY: ABOVE_FIELD,
      toX: x,
      toY: y,
      wayTicks: ticksOf(CLICK_BEETLE.entrySeconds),
      force: 0,
      hurtTicks: 0,
      lieTicks: 0,
      gap: 0,
      again: false,
      aimX: 0,
      aimY: -1,
    });
  }
}

/** The start of the attacks of the click beetles. */
export function firstClickBeetleAttack(): GameState["attacks"]["clickbeetle"] {
  return { ticks: ticksOf(dive.firstSeconds) };
}

/** True while its hard back is in front: the stones bounce off. */
export function isShielded(beetle: ClickBeetle): boolean {
  switch (beetle.state) {
    case "waiting":
    case "entering":
    case "hovering":
    case "aiming":
    case "diving":
      return true;
    case "tumbling":
    case "lying":
    case "bending":
    case "flipping":
      return false;
  }
}

/** True while it lies on its back: each hit does more damage. */
export function isOnBack(beetle: ClickBeetle): boolean {
  return beetle.state === "lying" || beetle.state === "bending";
}

/** The damage of a hit: its back takes nearly all of it, and on its back, it is weak. */
export function clickBeetleDamage(beetle: ClickBeetle, _by: HitBy, damage: number): number {
  if (isShielded(beetle)) return damage * shield.share;
  return isOnBack(beetle) ? damage * lie.weak : damage;
}

/** A hit on its shield pushes it: the force adds up until it falls on its back (`moveClickBeetle()`). */
export function pushClickBeetle(beetle: ClickBeetle, damage: number): void {
  if (isShielded(beetle)) beetle.force += damage;
}

/** The length of the flinch of a hit on its soft side. */
const FLINCH_TICKS = ticksOf(0.16);

/** A hit on its soft side makes it flinch. Its shield only sparks. */
export function hurtClickBeetle(beetle: ClickBeetle): void {
  if (!isShielded(beetle)) beetle.hurtTicks = FLINCH_TICKS;
}

/** Its flinch now, from 1 (just hit) to 0. For the picture. */
export function flinchOfClickBeetle(beetle: ClickBeetle): number {
  return beetle.hurtTicks / FLINCH_TICKS;
}

/** How near it is to a fall by the hits on its shield, from 0 to 1. For the picture: it shakes more and more. */
export function shakenClickBeetle(beetle: ClickBeetle): number {
  return clamp(beetle.force / shield.topple, 0, 1);
}

/** The part of the way of its toss now, from 0 to 1. `ticks` can be a part of a tick. */
export function tossPart(beetle: ClickBeetle, ticks = beetle.stateTicks): number {
  return clamp(ticks / Math.max(beetle.wayTicks, 1), 0, 1);
}

/** How high it is over the floor in a toss, from 0 to 1 (the middle of the flip after a click). */
export function heightOfClickBeetle(beetle: ClickBeetle, ticks = beetle.stateTicks): number {
  if (beetle.state !== "tumbling" && beetle.state !== "flipping") return 0;
  const arc = Math.sin(tossPart(beetle, ticks) * Math.PI);
  // A fall after a hit is lower than a flip.
  return beetle.state === "flipping" ? arc : arc * 0.8;
}

/** True high in a toss: it is over Seven, and its body does not hurt. */
export function isClickBeetleHigh(beetle: ClickBeetle): boolean {
  return heightOfClickBeetle(beetle) > toss.over;
}

/** A place that is as far as possible from the other beetles: the best one of some tries. */
function freePlace(state: GameState, beetle: ClickBeetle, tryPlace: () => Point): Point {
  const others = state.enemies.filter(isClickBeetle).filter(({ id }) => id !== beetle.id);
  let best = tryPlace();
  let bestRoom = -Infinity;
  for (let tried = 0; tried < TRIES; tried++) {
    const place = tried === 0 ? best : tryPlace();
    const room = Math.min(
      lie.apart,
      ...others.map(({ toX, toY, x, y }) =>
        Math.min(Math.hypot(place.x - toX, place.y - toY), Math.hypot(place.x - x, place.y - y)),
      ),
    );
    if (room <= bestRoom) continue;
    best = place;
    bestRoom = room;
  }
  return best;
}

/** A toss starts: from its place through the air to `goal`. */
function startToss(
  beetle: ClickBeetle,
  goal: Point,
  seconds: number,
  how: "tumbling" | "flipping",
): void {
  beetle.fromX = beetle.x;
  beetle.fromY = beetle.y;
  beetle.toX = goal.x;
  beetle.toY = goal.y;
  beetle.wayTicks = ticksOf(seconds);
  beetle.force = 0;
  setState(beetle, how);
}

/** A place on its back over Seven, in reach of his stones. */
function placeOverSeven(state: GameState, beetle: ClickBeetle): Point {
  const seven = aimPointOf(state, beetle);
  return freePlace(state, beetle, () => ({
    x: clamp(seven.x + (random(state) * 2 - 1) * lie.aside, -SIDE, SIDE),
    y: clamp(
      seven.y + between([lie.over.from, lie.over.to], random(state)),
      lie.lowest,
      lie.highest,
    ),
  }));
}

/** Enough stones hit its shield: it falls on its back, near its place. */
function topple(state: GameState, beetle: ClickBeetle, events: SimEvent[]): void {
  const seven = aimPointOf(state, beetle);
  // The force of the stones throws it back, up and to one side. Its place must be over Seven: else no stone reaches it.
  const goal = {
    x: clamp(beetle.x + (random(state) * 2 - 1) * 110, -SIDE, SIDE),
    y: clamp(Math.max(beetle.y + 30, seven.y + lie.over.from), lie.lowest, lie.highest),
  };
  startToss(beetle, goal, toss.topple, "tumbling");
  events.push({ type: "click-topple", x: beetle.x, y: beetle.y });
}

/** It lies on its back now. */
function lieDown(state: GameState, beetle: ClickBeetle, events: SimEvent[]): void {
  setState(beetle, "lying");
  beetle.lieTicks = ticksOf(between(lie.seconds, random(state)));
  events.push({ type: "click-back", x: beetle.x, y: beetle.y });
}

/** It starts to bend: the gap of its ring is fixed now, and the player sees it. */
function bend(state: GameState, beetle: ClickBeetle): void {
  const seven = aimPointOf(state, beetle);
  const side = random(state) < 0.5 ? -1 : 1;
  const aside = side * between(click.aside, random(state));
  beetle.gap = Math.atan2(seven.y - beetle.y, seven.x - beetle.x) + aside;
  setState(beetle, "bending");
}

/** The directions of the shots of a click with its gap at `gap`. */
export function clickAngles(gap: number): number[] {
  const room = 2 * Math.PI - click.gap;
  return Array.from(
    { length: click.shots },
    (_, index) => gap + click.gap / 2 + (room * index) / (click.shots - 1),
  );
}

/** The click: a ring of shots with a gap, and the beetle flips high through the air. */
function clickNow(
  state: GameState,
  beetle: ClickBeetle,
  group: ClickBeetleGroup,
  events: SimEvent[],
): void {
  for (const angle of clickAngles(beetle.gap)) {
    state.drops.push({
      x: beetle.x + Math.cos(angle) * 20,
      y: beetle.y + Math.sin(angle) * 20,
      prevX: beetle.x,
      prevY: beetle.y,
      speedX: Math.cos(angle) * click.speed,
      speedY: Math.sin(angle) * click.speed,
      radius: click.radius,
    });
  }
  events.push({ type: "click-snap", x: beetle.x, y: beetle.y });
  const seven = aimPointOf(state, beetle);
  // Not when enough others dive already: also the ones that dive again after their flips count.
  const busy = state.enemies
    .filter(isClickBeetle)
    .filter(({ state: now, again: soon }) => isAttacking(now) || (now === "flipping" && soon));
  beetle.again = random(state) < again.chance && busy.length < dive.most;
  const goal = freePlace(state, beetle, () =>
    beetle.again
      ? {
          x: clamp(seven.x + (random(state) * 2 - 1) * 320, -SIDE, SIDE),
          y: Math.min(seven.y + again.over, group.top),
        }
      : {
          x: (random(state) * 2 - 1) * (FIELD.width / 2 - hover.edge),
          y: group.top - random(state) * 80,
        },
  );
  beetle.homeX = goal.x;
  beetle.homeY = goal.y;
  startToss(beetle, goal, toss.seconds, "flipping");
}

/** It pulls up and turns its shield to Seven: the warning of its dive. */
function aimAtSeven(state: GameState, beetle: ClickBeetle, events: SimEvent[]): void {
  aimAt(beetle, aimPointOf(state, beetle));
  setState(beetle, "aiming");
  events.push({ type: "click-aim", x: beetle.x, y: beetle.y });
}

/** The dive starts: the line is fixed. It ends a little past the place of Seven. */
function startDive(state: GameState, beetle: ClickBeetle, events: SimEvent[]): void {
  const seven = aimPointOf(state, beetle);
  aimAt(beetle, seven);
  const way = Math.hypot(seven.x - beetle.x, seven.y - beetle.y) + dive.past;
  beetle.fromX = beetle.x;
  beetle.fromY = beetle.y;
  beetle.toX = clamp(beetle.x + beetle.aimX * way, -FIELD.width / 2 + 40, FIELD.width / 2 - 40);
  beetle.toY = Math.max(beetle.y + beetle.aimY * way, -FIELD.height / 2 + 40);
  beetle.wayTicks = Math.max(
    ticksOf(Math.hypot(beetle.toX - beetle.x, beetle.toY - beetle.y) / dive.speed),
    1,
  );
  setState(beetle, "diving");
  events.push({ type: "click-dive", x: beetle.x, y: beetle.y });
}

/** Moves it along the straight line of its way. Returns true at its end. */
function alongWay(beetle: ClickBeetle, part: number): boolean {
  beetle.x = beetle.fromX + (beetle.toX - beetle.fromX) * part;
  beetle.y = beetle.fromY + (beetle.toY - beetle.fromY) * part;
  return part >= 1;
}

/** Moves one click beetle for one tick. */
export function moveClickBeetle(
  state: GameState,
  beetle: ClickBeetle,
  group: ClickBeetleGroup,
  events: SimEvent[],
): void {
  beetle.force = Math.max(beetle.force - shield.calm * TICK_SECONDS, 0);
  beetle.hurtTicks = Math.max(beetle.hurtTicks - 1, 0);
  const canTopple = isShielded(beetle) && beetle.state !== "waiting" && beetle.state !== "entering";
  if (canTopple && beetle.force >= shield.topple) {
    topple(state, beetle, events);
    return;
  }
  switch (beetle.state) {
    case "waiting":
      if (beetle.stateTicks < beetle.delayTicks) return;
      setState(beetle, "entering");
      return;
    case "entering": {
      const part = tossPart(beetle);
      aimAt(beetle, aimPointOf(state, beetle));
      if (alongWay(beetle, 1 - (1 - part) ** 2)) setState(beetle, "hovering");
      return;
    }
    case "hovering": {
      // It sways around its place. After a flip, it glides into its sway.
      const time = state.tick * TICK_SECONDS * hover.perSecond * 2 * Math.PI + beetle.phase * 6.28;
      const start = smooth(beetle.stateTicks / ticksOf(0.6));
      beetle.x = beetle.homeX + Math.sin(time) * hover.swayX * start;
      beetle.y = beetle.homeY + Math.sin(time * 1.7) * hover.swayY * start;
      aimAt(beetle, aimPointOf(state, beetle));
      return;
    }
    case "aiming": {
      const part = beetle.stateTicks / ticksOf(dive.aimSeconds);
      // It follows Seven only in the first half: then its line is fixed.
      if (part < 0.5) aimAt(beetle, aimPointOf(state, beetle));
      beetle.x -= beetle.aimX * 46 * TICK_SECONDS;
      beetle.y -= beetle.aimY * 46 * TICK_SECONDS;
      if (part >= 1) startDive(state, beetle, events);
      return;
    }
    case "diving":
      if (!alongWay(beetle, tossPart(beetle))) return;
      // It missed: it crashes on the floor behind Seven and flies back over him.
      events.push({ type: "click-crash", x: beetle.x, y: beetle.y });
      startToss(beetle, placeOverSeven(state, beetle), toss.seconds, "tumbling");
      return;
    case "tumbling":
      if (alongWay(beetle, tossPart(beetle))) lieDown(state, beetle, events);
      return;
    case "lying":
      if (beetle.stateTicks >= beetle.lieTicks) bend(state, beetle);
      return;
    case "bending":
      if (BEND_TICKS.includes(beetle.stateTicks))
        events.push({ type: "click-tick", x: beetle.x, y: beetle.y });
      if (beetle.stateTicks >= ticksOf(click.bendSeconds)) clickNow(state, beetle, group, events);
      return;
    case "flipping":
      if (!alongWay(beetle, tossPart(beetle))) return;
      aimAt(beetle, aimPointOf(state, beetle));
      if (beetle.again) aimAtSeven(state, beetle, events);
      else setState(beetle, "hovering");
      return;
  }
}

/** The beetles at their places dive one after the other. */
export function startClickBeetleAttacks(
  state: GameState,
  free: ClickBeetle[],
  _group: ClickBeetleGroup,
  events: SimEvent[],
): void {
  const attack = state.attacks.clickbeetle;
  attack.ticks -= 1;
  if (attack.ticks > 0) return;
  const busy = free.filter(({ state: now }) => isAttacking(now));
  // The one that waits longest at its place comes first.
  const next = free
    .filter(({ state: now }) => now === "hovering")
    .toSorted((one, other) => other.stateTicks - one.stateTicks)[0];
  if (next === undefined || busy.length >= dive.most) {
    attack.ticks = ticksOf(RETRY_SECONDS);
    return;
  }
  attack.ticks = ticksOf(free.length <= dive.fewFrom ? dive.fewSeconds : dive.everySeconds);
  aimAtSeven(state, next, events);
}

/** The line of its dive, also in the warning. `null` at other times. */
export function lineOfClickBeetle(beetle: ClickBeetle): Heading | null {
  return beetle.state === "aiming" || beetle.state === "diving" ? beetle : null;
}
