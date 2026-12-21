import { OWL_BUTTERFLY, type OwlButterflyGroup } from "../content/owlbutterflies.ts";
import {
  ABOVE_FIELD,
  RETRY_SECONDS,
  rowX,
  setState,
  ticksOf,
  type Countdown,
  type Point,
} from "./enemy-helpers.ts";
import type { SimEvent } from "./events.ts";
import { FIELD, TICK_SECONDS } from "./field.ts";
import { random } from "./random.ts";
import type { Enemy, GameState, OwlButterfly } from "./state.ts";
import { aimPointOf } from "./target.ts";

// The owl butterfly ("Bananenfalter", chapter 6): slow, wide loops with closed wings (half damage), and now and then a
// quick flutter, open wings that stare at Seven, and two fans of shots (double damage). See `OWL_BUTTERFLY` in
// `content/owlbutterflies.ts`.

const { loop: LOOP } = OWL_BUTTERFLY;

/** The middle of the loops of a butterfly stays this far inside the side edges and under the top edge. */
const EDGE = 40;

/** The column of a butterfly: its loops drift around it. */
function columnOf(group: OwlButterflyGroup, slot: number): number {
  return rowX(group.count, 0.7, slot);
}

/** The middle of a loop stays where the whole loop is in the field, and over the lower part of the field. */
function clampMiddle(point: Point): Point {
  const mostX = FIELD.width / 2 - LOOP.radius - EDGE;
  const mostY = FIELD.height / 2 - LOOP.radius * LOOP.squash - EDGE;
  return {
    x: Math.min(Math.max(point.x, -mostX), mostX),
    y: Math.min(Math.max(point.y, 0), mostY),
  };
}

/** Adds the owl butterflies of a wave to the list. They wait over the top edge and come one after the other. */
export function addOwlButterflies(group: OwlButterflyGroup, enemies: Enemy[]): void {
  for (let slot = 0; slot < group.count; slot++) {
    const middle = clampMiddle({
      x: columnOf(group, slot),
      y: group.top + (slot % 2 === 0 ? 1 : -1) * LOOP.rise * 0.5,
    });
    const x = middle.x + (slot % 2 === 0 ? -1 : 1) * LOOP.radius;
    const y = ABOVE_FIELD + 40;
    enemies.push({
      kind: "owlbutterfly",
      id: enemies.length + 1,
      x,
      y,
      prevX: x,
      prevY: y,
      hitPoints: OWL_BUTTERFLY.hitPoints,
      state: "waiting",
      stateTicks: 0,
      delayTicks: ticksOf(0.2 + slot * OWL_BUTTERFLY.entryGapSeconds),
      gasTicks: 0,
      slot,
      middleX: middle.x,
      middleY: middle.y,
      goalX: middle.x,
      goalY: middle.y,
      angle: slot * 1.9,
      spin: slot % 2 === 0 ? 1 : -1,
      fromX: x,
      fromY: y,
      aimX: 0,
      aimY: -1,
      volleys: 0,
    });
  }
}

/** True while its wings are open: it shoots, and each hit counts double. */
export const isOpen = (owl: OwlButterfly): boolean => owl.state === "open";

/** Its wings open in this time (only the picture: the sim counts them as open at once). */
const SPREAD_SECONDS = 0.15;

/** How far its wings are open now, from 0 (closed) to 1: for the picture. */
export function openness(owl: OwlButterfly): number {
  switch (owl.state) {
    case "open":
      return Math.min(owl.stateTicks / ticksOf(SPREAD_SECONDS), 1);
    case "closing":
      return Math.max(1 - owl.stateTicks / ticksOf(OWL_BUTTERFLY.closeSeconds), 0);
    case "waiting":
    case "entering":
    case "gliding":
    case "fluttering":
      return 0;
  }
}

/** The part of the damage of a hit now: closed, the wings are bark. */
export function owlDamage(owl: OwlButterfly, damage: number): number {
  return damage * (isOpen(owl) ? OWL_BUTTERFLY.openDamage : OWL_BUTTERFLY.closedDamage);
}

/** The radius in which a weapon finds it: its wings, wider when they are open. */
export function owlTargetRadius(owl: OwlButterfly): number {
  return isOpen(owl) ? OWL_BUTTERFLY.openRadius : OWL_BUTTERFLY.closedRadius;
}

/** Its place on its loop now. */
function loopPoint(owl: OwlButterfly): Point {
  return {
    x: owl.middleX + Math.cos(owl.angle) * LOOP.radius,
    y: owl.middleY + Math.sin(owl.angle) * LOOP.radius * LOOP.squash,
  };
}

/**
 * The butterfly goes on along its loop for one tick, `share` of its speed. The middle of the loop drifts to its goal;
 * at the goal, it takes a new one near its column.
 */
function onLoop(state: GameState, owl: OwlButterfly, group: OwlButterflyGroup, share: number) {
  owl.angle += (owl.spin * share * 2 * Math.PI * TICK_SECONDS) / LOOP.loopSeconds;
  const dx = owl.goalX - owl.middleX;
  const dy = owl.goalY - owl.middleY;
  const far = Math.hypot(dx, dy);
  const step = LOOP.drift * share * TICK_SECONDS;
  if (far > step) {
    owl.middleX += (dx / far) * step;
    owl.middleY += (dy / far) * step;
    return;
  }
  const goal = clampMiddle({
    x: columnOf(group, owl.slot) + (random(state) * 2 - 1) * LOOP.roam,
    y: group.top + (random(state) * 2 - 1) * LOOP.rise,
  });
  owl.goalX = goal.x;
  owl.goalY = goal.y;
}

/** Its head turns to the way that it flies. */
function faceFlight(owl: OwlButterfly): void {
  const dx = owl.x - owl.prevX;
  const dy = owl.y - owl.prevY;
  const far = Math.hypot(dx, dy);
  if (far < 0.01) return;
  owl.aimX = dx / far;
  owl.aimY = dy / far;
}

/** Moves one owl butterfly for one tick. */
export function moveOwlButterfly(
  state: GameState,
  owl: OwlButterfly,
  group: OwlButterflyGroup,
  events: SimEvent[],
): void {
  switch (owl.state) {
    case "waiting":
      if (owl.stateTicks < owl.delayTicks) return;
      setState(owl, "entering");
      return;
    case "entering": {
      // Down from the top edge to its loop, slower at the end.
      const part = Math.min(owl.stateTicks / ticksOf(OWL_BUTTERFLY.entrySeconds), 1);
      onLoop(state, owl, group, 1);
      const loop = loopPoint(owl);
      const eased = 1 - (1 - part) * (1 - part);
      owl.x = owl.fromX + (loop.x - owl.fromX) * eased;
      owl.y = owl.fromY + (loop.y - owl.fromY) * eased;
      faceFlight(owl);
      if (part >= 1) setState(owl, "gliding");
      return;
    }
    case "gliding":
    case "closing":
      glide(state, owl, group, 1);
      if (owl.state === "closing" && owl.stateTicks >= ticksOf(OWL_BUTTERFLY.closeSeconds))
        setState(owl, "gliding");
      return;
    case "fluttering":
      glide(state, owl, group, OWL_BUTTERFLY.flutterSlow);
      if (owl.stateTicks < ticksOf(OWL_BUTTERFLY.flutterSeconds)) return;
      setState(owl, "open");
      owl.volleys = 0;
      events.push({ type: "owl-open", x: owl.x, y: owl.y });
      return;
    case "open": {
      // It hangs in the air, and its head and its eyes turn to Seven.
      const target = aimPointOf(state, owl);
      const far = Math.max(Math.hypot(target.x - owl.x, target.y - owl.y), 1);
      owl.aimX = (target.x - owl.x) / far;
      owl.aimY = (target.y - owl.y) / far;
      const next = OWL_BUTTERFLY.volleys[owl.volleys];
      if (next !== undefined && owl.stateTicks >= ticksOf(next)) {
        if (state.over === null) shootFan(state, owl, events);
        owl.volleys += 1;
      }
      if (owl.stateTicks >= ticksOf(OWL_BUTTERFLY.openSeconds)) setState(owl, "closing");
      return;
    }
  }
}

function glide(state: GameState, owl: OwlButterfly, group: OwlButterflyGroup, share: number) {
  onLoop(state, owl, group, share);
  const loop = loopPoint(owl);
  owl.x = loop.x;
  owl.y = loop.y;
  faceFlight(owl);
}

/**
 * A fan of pink shots at Seven. The second fan has one shot less, and its shots fly between the lines of the first: a
 * player who stands in a gap of the first fan must move.
 */
function shootFan(state: GameState, owl: OwlButterfly, events: SimEvent[]): void {
  const middle = Math.atan2(owl.aimY, owl.aimX);
  const count = OWL_BUTTERFLY.shots - (owl.volleys % 2);
  const x = owl.x + owl.aimX * OWL_BUTTERFLY.radius * 0.6;
  const y = owl.y + owl.aimY * OWL_BUTTERFLY.radius * 0.6;
  for (let shot = 0; shot < count; shot++) {
    const angle = middle + (shot - (count - 1) / 2) * OWL_BUTTERFLY.shotAngle;
    state.drops.push({
      x,
      y,
      prevX: x,
      prevY: y,
      speedX: Math.cos(angle) * OWL_BUTTERFLY.shotSpeed,
      speedY: Math.sin(angle) * OWL_BUTTERFLY.shotSpeed,
      radius: OWL_BUTTERFLY.shotRadius,
    });
  }
  events.push({ type: "owl-fan", x, y });
}

// The attacks.

/** The first opening comes after a time. */
export function firstOwlAttack(): Countdown {
  return { ticks: ticksOf(OWL_BUTTERFLY.firstSeconds) };
}

/** True while the butterfly flutters or is open. */
const isShowing = (owl: OwlButterfly): boolean =>
  owl.state === "fluttering" || owl.state === "open";

/**
 * In turns, the butterfly that glided longest, and that is well over Seven and inside the field, flutters (the warning)
 * and then opens its wings. Only a few are open at a time. With few left, they open more often.
 */
export function startOwlAttacks(
  state: GameState,
  free: OwlButterfly[],
  _group: OwlButterflyGroup,
  events: SimEvent[],
): void {
  if (state.over !== null) return;
  const attack = state.attacks.owlbutterfly;
  attack.ticks -= 1;
  if (attack.ticks > 0) return;
  const showing = free.filter(isShowing).length;
  let ready: OwlButterfly | undefined;
  for (const owl of free) {
    const rested =
      owl.state === "gliding" &&
      owl.stateTicks >= ticksOf(OWL_BUTTERFLY.restSeconds) &&
      owl.y > state.player.y + OWL_BUTTERFLY.over &&
      Math.abs(owl.x) < FIELD.width / 2 - EDGE &&
      owl.y < FIELD.height / 2 - EDGE;
    if (rested && owl.stateTicks > (ready?.stateTicks ?? -1)) ready = owl;
  }
  if (ready === undefined || showing >= OWL_BUTTERFLY.mostOpen) {
    attack.ticks = ticksOf(RETRY_SECONDS);
    return;
  }
  setState(ready, "fluttering");
  events.push({ type: "owl-flutter", x: ready.x, y: ready.y });
  const few = free.length <= OWL_BUTTERFLY.few;
  attack.ticks = ticksOf(
    few ? OWL_BUTTERFLY.everySeconds / OWL_BUTTERFLY.fewFaster : OWL_BUTTERFLY.everySeconds,
  );
}
