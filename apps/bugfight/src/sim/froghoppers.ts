import { FROGHOPPER, type FroghopperGroup } from "../content/pests.ts";
import { clamp } from "./curves.ts";
import {
  aimAt,
  rowX,
  setState,
  ticksOf,
  type Circle,
  type Heading,
  type Point,
} from "./enemy-helpers.ts";
import type { SimEvent } from "./events.ts";
import { FIELD, TICK_SECONDS } from "./field.ts";
import { random } from "./random.ts";
import type { Enemy, Froghopper, GameState } from "./state.ts";
import { aimPointOf } from "./target.ts";

// The froghopper ("Schaumzikade", chapter 6). It sits still, crouches and leaps in a fast, flat arc to a new place. At its old
// place it leaves a ball of foam that stops the stones for some seconds. Now and then it pounces at the place of Seven, and
// while it sits, it can spit a blob of foam at him. See `FROGHOPPER` in `content/pests.ts`.

const { leap, pounce, spit, foam: FOAM } = FROGHOPPER;
const { area } = leap;
/** It tries this many places for its next leap, and takes the best one. */
const TRIES = 8;
/** It comes in with its first leap from this far out of a side edge. */
const OUTSIDE = FIELD.width / 2 + 70;
const FOAM_TICKS = ticksOf(FOAM.seconds);

const isHopper = (enemy: Enemy): enemy is Froghopper => enemy.kind === "froghopper";

const between = ([from = 0, to = 0]: readonly number[], part: number) => from + (to - from) * part;

/** The place of a froghopper at the start: a loose row, each second one lower. */
function homeOf(group: FroghopperGroup, slot: number): Point {
  return inArea(group, {
    x: rowX(group.count, 0.78, slot),
    y: group.top - (slot % 2 === 0 ? 0.15 : 0.6) * area.down,
  });
}

/** Adds the froghoppers of a wave to the list. Each one waits out of a side edge, and leaps in. */
export function addFroghoppers(group: FroghopperGroup, enemies: Enemy[]): void {
  for (let slot = 0; slot < group.count; slot++) {
    const home = homeOf(group, slot);
    const x = home.x < 0 ? -OUTSIDE : OUTSIDE;
    const y = home.y + 60;
    enemies.push({
      kind: "froghopper",
      id: enemies.length + 1,
      x,
      y,
      prevX: x,
      prevY: y,
      hitPoints: FROGHOPPER.hitPoints,
      state: "waiting",
      stateTicks: 0,
      delayTicks: ticksOf(0.3 + slot * FROGHOPPER.entryGapSeconds),
      gasTicks: 0,
      fromX: x,
      fromY: y,
      toX: home.x,
      toY: home.y,
      leapTicks: 1,
      sitTicks: 0,
      pounce: false,
      spat: false,
      aimX: x < 0 ? 1 : -1,
      aimY: 0,
    });
  }
}

/** The start of the attacks of the froghoppers: no foam yet. */
export function firstFroghopperAttack(): GameState["attacks"]["froghopper"] {
  return { foams: [], nextFoam: 1, pounceTicks: ticksOf(pounce.firstSeconds) };
}

/** A place in the area of the froghoppers. */
function inArea(group: FroghopperGroup, { x, y }: Point): Point {
  const lowest = Math.min(Math.max(group.top - area.down, area.lowest), group.top);
  return { x: clamp(x, -area.x, area.x), y: clamp(y, lowest, group.top) };
}

/** Its next place: far enough for a real leap, and far from the other froghoppers. */
function nextPlace(state: GameState, hopper: Froghopper, group: FroghopperGroup): Point {
  const others = state.enemies.filter(isHopper).filter(({ id }) => id !== hopper.id);
  let best: Point = inArea(group, { x: -hopper.x, y: hopper.y });
  let bestScore = -Infinity;
  for (let tried = 0; tried < TRIES; tried++) {
    const angle = random(state) * 2 * Math.PI;
    const far = between([leap.least, leap.most], random(state));
    const place = inArea(group, {
      x: hopper.x + Math.cos(angle) * far,
      y: hopper.y + Math.sin(angle) * far * 0.6,
    });
    const way = Math.hypot(place.x - hopper.x, place.y - hopper.y);
    const room = Math.min(
      leap.apart * 2,
      ...others.map((other) =>
        Math.min(
          Math.hypot(place.x - other.toX, place.y - other.toY),
          Math.hypot(place.x - other.x, place.y - other.y),
        ),
      ),
    );
    // A short leap at the edge of the area is no leap: it must go at least `least` far.
    const score = room + Math.min(way, leap.least) * 2;
    if (score > bestScore) {
      best = place;
      bestScore = score;
    }
  }
  return best;
}

/** It starts a leap from its place to its goal. */
function startLeap(hopper: Froghopper): void {
  hopper.fromX = hopper.x;
  hopper.fromY = hopper.y;
  const way = Math.hypot(hopper.toX - hopper.x, hopper.toY - hopper.y);
  hopper.leapTicks = ticksOf(clamp(way / leap.speed, leap.leastSeconds, leap.mostSeconds));
  aimAt(hopper, { x: hopper.toX, y: hopper.toY });
  setState(hopper, "leaping");
}

/** It sits on its new place for a random time. */
function sit(state: GameState, hopper: Froghopper): void {
  setState(hopper, "sitting");
  hopper.sitTicks = ticksOf(between(FROGHOPPER.sitSeconds, random(state)));
  hopper.spat = false;
  hopper.pounce = false;
}

/** It spits one blob of foam at Seven. */
function spitFoam(state: GameState, hopper: Froghopper, events: SimEvent[]): void {
  const target = aimPointOf(state, hopper);
  const dx = target.x - hopper.x;
  const dy = target.y - hopper.y;
  const length = Math.max(Math.hypot(dx, dy), 1);
  state.drops.push({
    x: hopper.x,
    y: hopper.y,
    prevX: hopper.x,
    prevY: hopper.y,
    speedX: (dx / length) * spit.speed,
    speedY: (dy / length) * spit.speed,
    radius: spit.radius,
  });
  events.push({ type: "hopper-spit", x: hopper.x, y: hopper.y });
}

/** It crouches for its leap: the goal is a new place, or the place of Seven in a pounce. */
function crouch(
  state: GameState,
  hopper: Froghopper,
  group: FroghopperGroup,
  events: SimEvent[],
): void {
  const attack = state.attacks.froghopper;
  const target = aimPointOf(state, hopper);
  hopper.pounce = attack.pounceTicks <= 0;
  const goal = hopper.pounce
    ? {
        x: clamp(target.x, -area.x, area.x),
        y: clamp(target.y, pounce.lowest, group.top),
      }
    : nextPlace(state, hopper, group);
  if (hopper.pounce) attack.pounceTicks = ticksOf(pounce.everySeconds);
  hopper.toX = goal.x;
  hopper.toY = goal.y;
  aimAt(hopper, goal);
  setState(hopper, "crouching");
  events.push({ type: "hopper-crouch", x: hopper.x, y: hopper.y, pounce: hopper.pounce });
}

/** A ball of foam at the place that it leaves. */
function leaveFoam(state: GameState, hopper: Froghopper, events: SimEvent[]): void {
  const attack = state.attacks.froghopper;
  attack.foams.push({ id: attack.nextFoam, x: hopper.x, y: hopper.y, ticks: 0 });
  attack.nextFoam += 1;
  events.push({ type: "foam-puff", x: hopper.x, y: hopper.y });
}

/** Moves one froghopper for one tick. */
export function moveFroghopper(
  state: GameState,
  hopper: Froghopper,
  group: FroghopperGroup,
  events: SimEvent[],
): void {
  switch (hopper.state) {
    case "waiting":
      if (hopper.stateTicks < hopper.delayTicks) return;
      startLeap(hopper);
      events.push({ type: "hopper-leap", x: hopper.x, y: hopper.y });
      return;
    case "sitting":
      aimAt(hopper, aimPointOf(state, hopper));
      if (!hopper.spat && hopper.stateTicks === Math.round(hopper.sitTicks * spit.at)) {
        hopper.spat = true;
        const share = Math.min(1, spit.shareFrom / state.enemies.filter(isHopper).length);
        if (random(state) < spit.chance * share) spitFoam(state, hopper, events);
      }
      if (hopper.stateTicks >= hopper.sitTicks) crouch(state, hopper, group, events);
      return;
    case "crouching":
      if (hopper.stateTicks < ticksOf(FROGHOPPER.crouchSeconds)) return;
      leaveFoam(state, hopper, events);
      startLeap(hopper);
      events.push({ type: "hopper-leap", x: hopper.x, y: hopper.y });
      return;
    case "leaping": {
      const part = Math.min(hopper.stateTicks / hopper.leapTicks, 1);
      hopper.x = hopper.fromX + (hopper.toX - hopper.fromX) * part;
      hopper.y = hopper.fromY + (hopper.toY - hopper.fromY) * part;
      if (part < 1) return;
      setState(hopper, "landing");
      events.push({ type: "hopper-land", x: hopper.x, y: hopper.y, pounce: hopper.pounce });
      return;
    }
    case "landing":
      if (hopper.stateTicks >= ticksOf(leap.landSeconds)) sit(state, hopper);
      return;
  }
}

/** The pounces come in turns; the balls of foam grow old and burst. */
export function startFroghopperAttacks(
  state: GameState,
  _free: Froghopper[],
  _group: FroghopperGroup,
  events: SimEvent[],
): void {
  const attack = state.attacks.froghopper;
  attack.pounceTicks = Math.max(attack.pounceTicks - 1, 0);
  for (const foam of attack.foams) {
    foam.ticks += 1;
    if (foam.ticks === FOAM_TICKS) events.push({ type: "foam-burst", x: foam.x, y: foam.y });
  }
  attack.foams = attack.foams.filter(({ ticks }) => ticks < FOAM_TICKS);
}

/** How high it is in its leap now, from 0 (on a leaf) to 1 (the top of the arc). `ticks` can be a part of a tick. */
export function heightOfHopper(hopper: Froghopper, ticks = hopper.stateTicks): number {
  if (hopper.state !== "leaping") return 0;
  return Math.sin(clamp(ticks / hopper.leapTicks, 0, 1) * Math.PI);
}

/** True high in its leap: it is over Seven, and its body does not hurt. */
export function isOverSeven(hopper: Froghopper): boolean {
  return heightOfHopper(hopper) > leap.over;
}

/**
 * The line of a pounce, while it crouches and in the air: from its place to its goal. The bot gets out of it. `null` for
 * the other leaps: they stay in the area of the kind, over Seven.
 */
export function lineOfHopper(hopper: Froghopper): Heading | null {
  const pounces = hopper.pounce && (hopper.state === "leaping" || hopper.state === "crouching");
  if (!pounces) return null;
  const dx = hopper.toX - hopper.x;
  const dy = hopper.toY - hopper.y;
  const far = Math.hypot(dx, dy);
  if (far < 1) return null;
  return { x: hopper.x, y: hopper.y, aimX: dx / far, aimY: dy / far };
}

/** The radius of a ball of foam now: it swells in its first moment, and shrinks a little before it bursts. */
export function foamRadius(ticks: number): number {
  const grow = clamp(ticks / ticksOf(FOAM.growSeconds), 0, 1);
  const old = clamp((ticks - FOAM_TICKS * 0.8) / (FOAM_TICKS * 0.2), 0, 1);
  return FOAM.radius * (0.35 + 0.65 * grow) * (1 - 0.2 * old);
}

/** The balls of foam that stop the stones now (for the view and the bot). */
export function foamsOf(state: GameState): readonly Circle[] {
  return state.attacks.froghopper.foams.map(({ x, y, ticks }) => ({
    x,
    y,
    radius: foamRadius(ticks),
  }));
}

/** A ball of foam catches a shot that touches it: the shot is gone. Returns true if one caught it. */
export function catchInFoam(state: GameState, shot: Circle, events: SimEvent[]): boolean {
  const caught = state.attacks.froghopper.foams.find(
    ({ x, y, ticks }) => Math.hypot(shot.x - x, shot.y - y) < foamRadius(ticks) + shot.radius,
  );
  if (caught === undefined) return false;
  events.push({ type: "foam-catch", x: shot.x, y: shot.y });
  return true;
}

/** True for a pounce in the air or on its landing place: the bot keeps away from its goal. */
export function pounceGoal(hopper: Froghopper): Point | null {
  if (!hopper.pounce) return null;
  return hopper.state === "crouching" || hopper.state === "leaping"
    ? { x: hopper.toX, y: hopper.toY }
    : null;
}

/** The time of a leap in seconds: for the view. */
export function leapSeconds(hopper: Froghopper): number {
  return hopper.leapTicks * TICK_SECONDS;
}
