import { isFriendShot } from "./friend-shots.ts";
import { bodyOf } from "../content/enemies.ts";
import { FEEDING } from "../content/feeding.ts";
import {
  FLYTRAP,
  type FlytrapBody,
  type FlytrapPlace,
  type FlytrapPlan,
} from "../content/flytraps.ts";
import { CHAMPAGNE_CORK } from "../content/weapons.ts";
import { hurtsBoss } from "./boss.ts";
import { ticksOf, type Point } from "./enemy-helpers.ts";
import { isReachable } from "./enemy-kinds.ts";
import type { SimEvent } from "./events.ts";
import { feedTheCount, isFeedingDone, patienceNow } from "./feeding.ts";
import { FIELD, TICK_SECONDS } from "./field.ts";
import { distanceOf } from "./geometry.ts";
import { hurt, toothFactor } from "./hits.ts";
import { random } from "./random.ts";
import { PLAYER_HIT_RADIUS, type Enemy, type Flytrap, type GameState } from "./state.ts";

// The Venus flytraps of the greenhouse (chapter 6): their way with the floor, the bend of their heads, their snaps and
// what they catch. The wave says which traps there are (`Wave.flytraps`): the sim does not know the form of the scene. A
// trap snaps at a shot on its head, and after a warning at Seven when he flies over it. In "Feeding Time", the traps get hungry and bite by themselves (`FlytrapPlan.hungry`; the swarms are in `feeding.ts`).

/** A trap comes in and goes out this far over the edge: its head comes before its pot. */
const OUTSIDE = FIELD.height / 2 + 180;
const SNAP_TICKS = ticksOf(FLYTRAP.snapSeconds);
const OPEN_TICKS = ticksOf(FLYTRAP.openSeconds);
const HUNGER_TICKS = ticksOf(FEEDING.warnSeconds);
const TOUCH_TICKS = ticksOf(FLYTRAP.touchSeconds);
/** A head over the top edge or under the bottom edge is out of sight: no stone sets it off. */
const SIGHT = FIELD.height / 2 - 12;
/** A trap that warns pulls its head this far back from its bite, and trembles this much. */
const COCK = 22;
const TREMBLE = 4;
/** The bite of a trap hurts Seven in this part of its jaws: the lobes close there. */
const BITE_PART = 0.62;

/** The numbers of the size of a trap. */
export function bodyOfTrap({ size }: Pick<Flytrap, "size">): FlytrapBody {
  return FLYTRAP.sizes[size];
}

/** The place of the head of a trap at rest: at the end of its stalk. */
export function restOf(trap: Pick<Flytrap, "x" | "y" | "turn" | "long">): Point {
  return {
    x: trap.x + Math.cos(trap.turn) * trap.long,
    y: trap.y + Math.sin(trap.turn) * trap.long,
  };
}

function trapAt(id: number, place: FlytrapPlace, long: number, plan: FlytrapPlan): Flytrap {
  const trap: Flytrap = {
    id,
    ...place,
    prevX: place.x,
    prevY: place.y,
    long,
    size: plan.size,
    headX: 0,
    headY: 0,
    prevHeadX: 0,
    prevHeadY: 0,
    phase: "open",
    ticks: 0,
    shutTicks: 0,
    aim: null,
    caught: 0,
    impatient: false,
    bitten: false,
    hunger: 0,
    // Each trap has its own patience at first: they do not all get hungry at one time.
    patience: ticksOf(FEEDING.firstPatienceSeconds + 1.7 * (id % 4)),
  };
  const head = restOf(trap);
  return { ...trap, headX: head.x, headY: head.y, prevHeadX: head.x, prevHeadY: head.y };
}

/** The trap after the last one of a flight: in the next lane, `gap` over it. */
function nextTrap(last: Flytrap | undefined, plan: FlytrapPlan): Flytrap {
  const { first = 0, gap = FLYTRAP.gap } = plan;
  const id = (last?.id ?? 0) + 1;
  const lane = FLYTRAP.lanes[(id - 1 + first) % FLYTRAP.lanes.length] ?? FLYTRAP.lanes[0];
  const x = lane.side * (FIELD.width / 2 + FLYTRAP.potOut);
  const y = last === undefined ? -FIELD.height / 2 + 120 : last.y + gap;
  const turn = lane.side === -1 ? lane.slant : Math.PI - lane.slant;
  return trapAt(id, { x, y, turn }, bodyOfTrap(plan).reach * lane.long, plan);
}

/** The traps at the start of a wave with these traps. */
export function firstFlytraps(plan: FlytrapPlan | undefined): Flytrap[] {
  if (plan === undefined) return [];
  if (plan.places !== null) {
    const { reach } = FLYTRAP.sizes[plan.size];
    return plan.places.map((place, index) => trapAt(index + 1, place, reach, plan));
  }
  const traps: Flytrap[] = [];
  while ((traps.at(-1)?.y ?? -Infinity) < OUTSIDE) traps.push(nextTrap(traps.at(-1), plan));
  return traps;
}

/** True if the head of the trap is in the field: a stone can set it off, and it can catch. */
export function isInSight(trap: Pick<Flytrap, "headX" | "headY">): boolean {
  return Math.abs(trap.headY) < SIGHT && Math.abs(trap.headX) < FIELD.width / 2;
}

/** True if a stone sets the trap off now: it is open (or it warns), and its head is in the field. */
export function isReady(trap: Flytrap): boolean {
  return (trap.phase === "open" || trap.phase === "warning") && isInSight(trap);
}

/** True if a trap can catch this enemy: it is in the field and within reach, and it is no boss and no part of one. */
export function isPrey(enemy: Enemy): boolean {
  return isReachable(enemy) && !hurtsBoss(enemy.kind);
}

/** The enemies in the jaws of a trap with its bite at this place. */
export function preyAt(state: GameState, trap: Flytrap, at: Point): Enemy[] {
  const { jawRadius } = bodyOfTrap(trap);
  return state.enemies.filter((enemy) => isPrey(enemy) && distanceOf(enemy, at) < jawRadius);
}

/** A place on the way from `from` to `to`, at most `most` away from `from`. */
function towards(from: Point, to: Point, most: number): Point {
  const far = distanceOf(from, to);
  if (far <= most || far === 0) return { x: to.x, y: to.y };
  return { x: from.x + ((to.x - from.x) * most) / far, y: from.y + ((to.y - from.y) * most) / far };
}

/** The middle of the enemies near the head at rest that a lunge can reach, or null if there is none. */
function preyNear(state: GameState, trap: Flytrap, rest: Point): Point | null {
  const { jawRadius, lunge } = bodyOfTrap(trap);
  const near = state.enemies.filter(
    (enemy) => isPrey(enemy) && distanceOf(enemy, rest) < jawRadius + lunge,
  );
  if (near.length === 0) return null;
  const x = near.reduce((sum, enemy) => sum + enemy.x, 0) / near.length;
  const y = near.reduce((sum, enemy) => sum + enemy.y, 0) / near.length;
  return { x, y };
}

/** The nearest enemy that the trap feels: its head bends toward it. */
function nearestPrey(state: GameState, trap: Flytrap, rest: Point): Enemy | null {
  const { jawRadius } = bodyOfTrap(trap);
  let best: Enemy | null = null;
  let least = jawRadius + FLYTRAP.feelReach;
  for (const enemy of state.enemies) {
    const far = distanceOf(enemy, rest);
    if (far >= least || !isPrey(enemy)) continue;
    least = far;
    best = enemy;
  }
  return best;
}

/** The place of the bite of a trap that a stone sets off now: its head, or for a big one the middle of its prey. */
export function stoneBite(state: GameState, trap: Flytrap): Point {
  if (trap.size === "plain") return { x: trap.headX, y: trap.headY };
  const rest = restOf(trap);
  return towards(rest, preyNear(state, trap, rest) ?? rest, bodyOfTrap(trap).lunge);
}

/** Starts the snap of a trap. A stone lunges it to its prey; after a warning (`impatient`), it bites at its aim. */
export function snap(state: GameState, trap: Flytrap, impatient: boolean): void {
  const rest = restOf(trap);
  trap.aim = impatient
    ? towards(rest, trap.aim ?? rest, bodyOfTrap(trap).lunge)
    : stoneBite(state, trap);
  trap.impatient = impatient;
  trap.phase = "snapping";
  trap.ticks = 0;
}

/** The damage that takes this effective part of the hit points of the enemy, after the toughness of the round. */
function rawDamage(state: GameState, enemy: Enemy, effective: number): number {
  const { toughness, tougher } = state.round;
  return (effective * toughness * (tougher[enemy.kind] ?? 1)) / toothFactor(state.player, enemy);
}

/**
 * The lobes are shut: the trap catches each enemy in its jaws. A normal enemy dies (its loot falls, as for a kill of
 * Seven), a very tough one loses a large part of its life. The enemy shots in the jaws are gone. A bite after a
 * warning gets Seven in the inner part of its jaws.
 */
function shut(state: GameState, trap: Flytrap, hungry: boolean, events: SimEvent[]): void {
  const at = trap.aim ?? { x: trap.headX, y: trap.headY };
  const { jawRadius } = bodyOfTrap(trap);
  const caught = new Set<number>();
  for (const enemy of preyAt(state, trap, at)) {
    const whole = bodyOf(enemy.kind).hitPoints <= FLYTRAP.swallowHitPoints;
    const effective = whole
      ? enemy.hitPoints + 1
      : bodyOf(enemy.kind).hitPoints * FLYTRAP.toughBite;
    if (hurt(state, enemy, rawDamage(state, enemy, effective), events)) caught.add(enemy.id);
  }
  state.enemies = state.enemies.filter((enemy) => !caught.has(enemy.id));
  state.drops = state.drops.filter((drop) => distanceOf(drop, at) >= jawRadius);
  trap.caught = caught.size;
  if (caught.size > 0) {
    trap.hunger = 0;
    feedTheCount(state, caught.size, at, events);
  }
  trap.bitten =
    trap.impatient &&
    state.over === null &&
    distanceOf(state.player, at) < jawRadius * BITE_PART + PLAYER_HIT_RADIUS;
  const big = trap.size === "big";
  events.push({ type: "flytrap-snap", ...at, caught: caught.size, big, hungry: trap.impatient });
  const seconds =
    hungry && trap.impatient && caught.size === 0 ? FEEDING.missShutSeconds : FLYTRAP.shutSeconds;
  trap.phase = "shut";
  trap.ticks = 0;
  trap.shutTicks = ticksOf(seconds);
}

/** The place where a hungry trap bites: at Seven if he is near enough, else in front of its head. */
function biteAim(state: GameState, trap: Flytrap, rest: Point): Point {
  const { player } = state;
  if (distanceOf(player, rest) < FEEDING.biteReach) return { x: player.x, y: player.y };
  const turn = trap.turn + (random(state) - 0.5) * 1.2;
  const far = bodyOfTrap(trap).lunge * (0.3 + 0.5 * random(state));
  return { x: rest.x + Math.cos(turn) * far, y: rest.y + Math.sin(turn) * far };
}

/** True if Seven flies over the open head of the trap now: it feels him. */
function feelsSeven(state: GameState, trap: Flytrap): boolean {
  const head = { x: trap.headX, y: trap.headY };
  return (
    state.over === null &&
    distanceOf(state.player, head) < bodyOfTrap(trap).hitRadius + PLAYER_HIT_RADIUS
  );
}

/**
 * The phases of one trap for one tick. `hungry`: a trap of "Feeding Time", which also bites out of hunger. After the goal,
 * these traps are fed and bite no more.
 */
function tickTrap(state: GameState, trap: Flytrap, hungry: boolean, events: SimEvent[]): void {
  trap.ticks += 1;
  switch (trap.phase) {
    case "open": {
      if (isFeedingDone(state) || !isInSight(trap)) return;
      if (hungry) trap.hunger += 1;
      const starved = hungry && trap.hunger >= trap.patience;
      if (!starved && !feelsSeven(state, trap)) return;
      trap.aim = hungry ? biteAim(state, trap, restOf(trap)) : { x: trap.headX, y: trap.headY };
      trap.phase = "warning";
      trap.ticks = 0;
      events.push({ type: "flytrap-warn", ...trap.aim });
      return;
    }
    case "warning":
      if (trap.ticks >= (hungry ? HUNGER_TICKS : TOUCH_TICKS)) snap(state, trap, true);
      return;
    case "snapping":
      if (trap.ticks >= SNAP_TICKS) shut(state, trap, hungry, events);
      return;
    case "shut":
      if (trap.ticks < trap.shutTicks) return;
      trap.phase = "opening";
      trap.ticks = 0;
      return;
    case "opening":
      if (trap.ticks < OPEN_TICKS) return;
      trap.phase = "open";
      trap.ticks = 0;
      trap.aim = null;
      trap.impatient = false;
      trap.hunger = 0;
      trap.patience = patienceNow(state);
      events.push({ type: "flytrap-ready", x: trap.headX, y: trap.headY });
  }
}

/** The place that the head of the trap wants now: at rest, bent to prey, cocked before a bite, or in its lunge. */
function headGoal(state: GameState, trap: Flytrap, rest: Point): Point {
  const { lunge } = bodyOfTrap(trap);
  const bend = Math.min(lunge, FLYTRAP.sizes.plain.lunge);
  switch (trap.phase) {
    case "open": {
      const prey = nearestPrey(state, trap, rest);
      return prey === null ? rest : towards(rest, prey, bend);
    }
    case "warning": {
      const aim = trap.aim ?? rest;
      const back = towards(rest, aim, 1);
      const shake = TREMBLE * Math.sin(trap.ticks * 1.9);
      return { x: rest.x - (back.x - rest.x) * COCK + shake, y: rest.y - (back.y - rest.y) * COCK };
    }
    case "snapping":
      return trap.aim ?? rest;
    case "shut":
    case "opening":
      return rest;
  }
}

/** The head follows its goal: at once in a snap, softly at other times. */
function moveHead(state: GameState, trap: Flytrap): void {
  const rest = restOf(trap);
  const goal = headGoal(state, trap, rest);
  trap.prevHeadX = trap.headX;
  trap.prevHeadY = trap.headY;
  const rate =
    trap.phase === "snapping"
      ? 1 / Math.max(SNAP_TICKS - trap.ticks, 1)
      : FLYTRAP.bendRate * TICK_SECONDS;
  // The head goes with the pot first, then toward its goal.
  trap.headX += trap.x - trap.prevX;
  trap.headY += trap.y - trap.prevY;
  trap.headX += (goal.x - trap.headX) * Math.min(rate, 1);
  trap.headY += (goal.y - trap.headY) * Math.min(rate, 1);
}

/** Moves the traps for one tick: with the floor in a flight, their heads, and their phases. */
export function moveFlytraps(state: GameState, events: SimEvent[]): void {
  const plan = state.wave.flytraps;
  if (plan === undefined) return;
  if (state.flytraps.length === 0) state.flytraps = firstFlytraps(plan);
  const still = plan.places !== null || state.wave.feeding !== undefined;
  for (const trap of state.flytraps) {
    trap.prevX = trap.x;
    trap.prevY = trap.y;
    trap.bitten = false;
    if (!still) {
      const way = FLYTRAP.groundSpeed * TICK_SECONDS;
      trap.y -= way;
      // The place of its bite goes with the floor too.
      if (trap.aim !== null) trap.aim = { x: trap.aim.x, y: trap.aim.y - way };
    }
    tickTrap(state, trap, plan.hungry === true, events);
    moveHead(state, trap);
  }
  if (still) return;
  state.flytraps = state.flytraps.filter((trap) => trap.y > -OUTSIDE);
  const last = state.flytraps.at(-1);
  if (last === undefined || last.y < OUTSIDE - (plan.gap ?? FLYTRAP.gap))
    state.flytraps.push(nextTrap(last, plan));
}

/** True if a trap bit Seven in this tick. */
export function flytrapsHurt(state: GameState): boolean {
  return state.flytraps.some(({ bitten }) => bitten);
}

/** The trap whose head a thing of this size at this place touches, or undefined. */
function headAt(state: GameState, thing: Point, size: number): Flytrap | undefined {
  return state.flytraps.find(
    (trap) =>
      isInSight(trap) &&
      distanceOf({ x: trap.headX, y: trap.headY }, thing) < bodyOfTrap(trap).hitRadius + size,
  );
}

/**
 * A shot on the head of a trap: an open one snaps, a shut one lets it bounce off. Returns true if the head stopped the
 * shot.
 */
function shotOnHead(state: GameState, thing: Point, size: number, events: SimEvent[]): boolean {
  const trap = headAt(state, thing, size);
  if (trap === undefined || trap.phase === "snapping") return false;
  if (isReady(trap)) snap(state, trap, false);
  else events.push({ type: "flytrap-bounce", x: thing.x, y: thing.y });
  return true;
}

/**
 * The stones, the seeds of the dandelion and the champagne corks on the heads of the traps, and the bursts of the special
 * weapons and the beam of the burning glass near them. It comes before the hits on the enemies: a stone on a head sets the
 * trap off, also with an enemy at the same place.
 */
export function flytrapHits(state: GameState, events: SimEvent[]): void {
  if (state.flytraps.length === 0) return;
  state.seeds = state.seeds.filter(
    (seed) => isFriendShot(seed) || !shotOnHead(state, seed, seed.radius, events),
  );
  state.fluffs = state.fluffs.filter((fluff) => !shotOnHead(state, fluff, 8, events));
  state.specials = state.specials.filter(
    (shot) => shot.cork === undefined || !shotOnHead(state, shot, CHAMPAGNE_CORK.radius, events),
  );
  for (const trap of state.flytraps) {
    if (!isReady(trap)) continue;
    const head = { x: trap.headX, y: trap.headY };
    const { beam } = state;
    const burnt =
      beam !== null &&
      head.y > beam.fromY &&
      head.y < beam.toY &&
      Math.abs(head.x - beam.x) < bodyOfTrap(trap).hitRadius;
    const burst = state.specialBursts.some(
      (one) => distanceOf(one, head) < FLYTRAP.burstReach * one.size + bodyOfTrap(trap).hitRadius,
    );
    if (burnt || burst) snap(state, trap, false);
  }
}
