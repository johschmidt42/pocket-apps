import { DIVING_BEETLE, type DivingbeetleGroup } from "../content/ambush.ts";
import { clamp, smooth } from "./curves.ts";
import { ABOVE_FIELD, aimAt, RETRY_SECONDS, rowX, setState, ticksOf } from "./enemy-helpers.ts";
import type { SimEvent } from "./events.ts";
import { FIELD, TICK_SECONDS } from "./field.ts";
import type { Attacks, Divingbeetle, Enemy, GameState } from "./state.ts";
import { aimPointOf } from "./target.ts";

// The diving beetle ("Gelbrandkäfer", chapter 4). It hunts as a shade under Seven, and it must breathe. Under the water, no
// shot reaches it. In turns, one swims under Seven, and its bubbles rise (the warning). Then it shoots up out of the water
// with a ring of drops, flies a little way up the field and falls back: in the air, each hit counts. For a moment it swims
// on the surface with its hard back up: the cover takes most of a hit. After some leaps, it has no air left: it comes up
// tail first over Seven and hangs at the surface with its silver bubble: each hit counts double. See `DIVING_BEETLE` in
// `content/ambush.ts`.

/** A landing spreads over this part of the width of the field, at these heights by turns. */
const LANDING_WIDTH = 0.72;
const LANDING_HEIGHTS = [210, 110, 260];

/** Adds the diving beetles of a wave to the list. They wait over the top edge, by turns at the left and the right. */
export function addDivingbeetles(group: DivingbeetleGroup, enemies: Enemy[]): void {
  for (let slot = 0; slot < group.count; slot++) {
    // First every second place, then the places between: the neighbors in time land far from each other.
    const half = Math.ceil(group.count / 2);
    const place = slot < half ? slot * 2 : (slot - half) * 2 + 1;
    const toX = rowX(group.count, LANDING_WIDTH, place);
    const toY = LANDING_HEIGHTS[slot % LANDING_HEIGHTS.length] ?? 210;
    const fromX = toX + (slot % 2 === 0 ? -330 : 330);
    const beetle: Divingbeetle = {
      kind: "divingbeetle",
      id: enemies.length + 1,
      x: fromX,
      y: ABOVE_FIELD,
      prevX: fromX,
      prevY: ABOVE_FIELD,
      hitPoints: DIVING_BEETLE.hitPoints,
      state: "waiting",
      stateTicks: 0,
      delayTicks: ticksOf(slot * DIVING_BEETLE.entryGapSeconds),
      gasTicks: 0,
      aimX: 0,
      aimY: -1,
      depth: 0,
      fromX,
      fromY: ABOVE_FIELD,
      toX,
      toY,
      air: DIVING_BEETLE.leaps,
      slot,
      hurtTicks: 0,
    };
    aimAt(beetle, { x: toX, y: toY });
    enemies.push(beetle);
  }
}

/** The part of its state that is over, from 0 to 1, for a state that lasts `seconds`. */
const partOf = (beetle: Divingbeetle, seconds: number) =>
  Math.min(beetle.stateTicks / ticksOf(seconds), 1);

/** How high the beetle is over the water, from 0 to 1: in its leap, and on its way in (from 1 down to 0). */
export function beetleHeight(beetle: Divingbeetle): number {
  if (beetle.state === "leaping")
    return Math.sin(Math.PI * partOf(beetle, DIVING_BEETLE.leapSeconds));
  if (beetle.state === "plunging") return 1 - partOf(beetle, DIVING_BEETLE.entrySeconds) ** 2;
  return 0;
}

/** How near the leap is while its bubbles rise, from 0 to 1. 0 at other times. */
export function beetleWarning(beetle: Divingbeetle): number {
  return beetle.state === "bubbling" ? partOf(beetle, DIVING_BEETLE.bubbleSeconds) : 0;
}

/** True while its hard back is up: it swims on the surface, or just went down from it. */
export function isCovered(beetle: Divingbeetle): boolean {
  return beetle.state === "swimming" || beetle.state === "hunting" || beetle.state === "sinking";
}

/** True while it breathes, or comes up for it: its tail with the silver bubble is open. */
export function isBreathing(beetle: Divingbeetle): boolean {
  return beetle.state === "breathing" || beetle.state === "rising";
}

/** The damage of a hit: the cover takes most of it, the open tail takes double. */
export function beetleHit(beetle: Divingbeetle, damage: number): number {
  if (isBreathing(beetle)) return damage * DIVING_BEETLE.soft;
  return isCovered(beetle) ? damage * DIVING_BEETLE.cover : damage;
}

/** It goes deeper or comes up, with the speed of a dive. */
function diveTo(beetle: Divingbeetle, depth: number, seconds = DIVING_BEETLE.diveSeconds): void {
  const step = TICK_SECONDS / seconds;
  beetle.depth += clamp(depth - beetle.depth, -step, step);
}

/** Swims to a point with a speed at most, and turns to its way. Near the point, it gets slower. */
function swimTo(beetle: Divingbeetle, x: number, y: number, speed: number, turn: number): void {
  const dx = x - beetle.x;
  const dy = y - beetle.y;
  const distance = Math.hypot(dx, dy);
  if (distance < 1) return;
  // Its head turns to the goal with a limit: it swims in curves.
  const wanted = Math.atan2(dy, dx);
  const now = Math.atan2(beetle.aimY, beetle.aimX);
  const gap = Math.atan2(Math.sin(wanted - now), Math.cos(wanted - now));
  const most = turn * TICK_SECONDS;
  const angle = now + clamp(gap, -most, most);
  beetle.aimX = Math.cos(angle);
  beetle.aimY = Math.sin(angle);
  const way = Math.min(speed, distance * 4) * TICK_SECONDS;
  beetle.x += beetle.aimX * way;
  beetle.y += beetle.aimY * way;
}

/** The strokes of its hind legs: fast at the stroke, slow before the next one. The middle over the time is 1. */
export function strokeOf(beetle: Divingbeetle): number {
  const part = (beetle.stateTicks / ticksOf(DIVING_BEETLE.strokeSeconds) + beetle.slot * 0.31) % 1;
  return 0.55 + 0.9 * (1 - part);
}

/** It swims around the place of Seven, as a shark does. */
function hunt(state: GameState, beetle: Divingbeetle): void {
  const turns = state.tick / ticksOf(DIVING_BEETLE.circleSeconds) + beetle.slot * 0.27;
  const angle = turns * 2 * Math.PI;
  const { circle, huntSpeed, turnSpeed } = DIVING_BEETLE;
  const prey = aimPointOf(state, beetle);
  const x = prey.x + Math.cos(angle) * circle;
  const y = prey.y + Math.sin(angle) * circle;
  swimTo(beetle, inX(x), inY(y), huntSpeed * strokeOf(beetle), turnSpeed);
}

const inX = (x: number) => clamp(x, -FIELD.width / 2 + 60, FIELD.width / 2 - 60);
const inY = (y: number) => clamp(y, -FIELD.height / 2 + 50, FIELD.height / 2 - 60);

/**
 * It shoots up out of the water: a splash, and a ring of drops. Its leap goes up the field and to the side: a player who
 * stands still hits it only at its start.
 */
function leap(state: GameState, beetle: Divingbeetle, events: SimEvent[]): void {
  const { leapWay, leapAside, highest, ring } = DIVING_BEETLE;
  // Near the edge, it leaps to the middle.
  const turned = (beetle.slot + beetle.air) % 2 === 0 ? 1 : -1;
  const side = Math.abs(beetle.x) > FIELD.width / 4 ? -Math.sign(beetle.x) : turned;
  beetle.fromX = beetle.x;
  beetle.fromY = beetle.y;
  beetle.toX = beetle.x + side * leapAside;
  beetle.toY = Math.max(Math.min(beetle.y + leapWay, highest), beetle.y - leapWay);
  beetle.depth = 0;
  beetle.air -= 1;
  aimAt(beetle, { x: beetle.toX, y: beetle.toY });
  setState(beetle, "leaping");
  events.push({ type: "water-splash", x: beetle.x, y: beetle.y, size: 1.7 });
  events.push({ type: "beetle-leap", x: beetle.x, y: beetle.y });
  for (let index = 0; index < ring.drops; index++) {
    // No drop goes straight up: the beetle is there.
    const angle = ((index + 0.5) / ring.drops) * 2 * Math.PI + Math.PI / 2;
    state.drops.push({
      x: beetle.x,
      y: beetle.y,
      prevX: beetle.x,
      prevY: beetle.y,
      speedX: Math.cos(angle) * ring.speed,
      speedY: Math.sin(angle) * ring.speed,
      radius: ring.radius,
    });
  }
}

/** The place where it comes up to breathe: over Seven, so that his shots reach it. */
function chooseBreath(state: GameState, beetle: Divingbeetle): void {
  const { breathOver, breathLowest, breathHighest } = DIVING_BEETLE;
  const side = beetle.slot % 2 === 0 ? -1 : 1;
  beetle.toX = clamp(state.player.x + side * 130, -FIELD.width * 0.4, FIELD.width * 0.4);
  beetle.toY = clamp(state.player.y + breathOver, breathLowest, breathHighest);
}

/** Moves one diving beetle for one tick. */
export function moveDivingbeetle(
  state: GameState,
  beetle: Divingbeetle,
  _group: DivingbeetleGroup,
  events: SimEvent[],
): void {
  beetle.hurtTicks = Math.max(beetle.hurtTicks - 1, 0);
  switch (beetle.state) {
    case "waiting":
      if (beetle.stateTicks >= beetle.delayTicks) setState(beetle, "plunging");
      return;
    case "plunging": {
      const part = partOf(beetle, DIVING_BEETLE.entrySeconds);
      beetle.x = beetle.fromX + (beetle.toX - beetle.fromX) * part;
      beetle.y = beetle.fromY + (beetle.toY - beetle.fromY) * part ** 1.25;
      if (part < 1) return;
      events.push({ type: "water-splash", x: beetle.x, y: beetle.y, size: 1.9 });
      setState(beetle, "hunting");
      return;
    }
    case "hunting":
      diveTo(beetle, 1);
      hunt(state, beetle);
      return;
    case "bubbling": {
      // The shade comes nearer to the surface: it gets clearer.
      diveTo(beetle, 0.62, 1.6);
      const left = ticksOf(DIVING_BEETLE.bubbleSeconds) - beetle.stateTicks;
      if (left > ticksOf(DIVING_BEETLE.lockSeconds)) {
        const prey = aimPointOf(state, beetle);
        swimTo(beetle, inX(prey.x), inY(prey.y), DIVING_BEETLE.bubbleSpeed, 14);
      }
      if (left <= 0) leap(state, beetle, events);
      return;
    }
    case "leaping": {
      const part = partOf(beetle, DIVING_BEETLE.leapSeconds);
      beetle.x = beetle.fromX + (beetle.toX - beetle.fromX) * part;
      beetle.y = beetle.fromY + (beetle.toY - beetle.fromY) * part;
      if (part < 1) return;
      events.push({ type: "water-splash", x: beetle.x, y: beetle.y, size: 1.4 });
      setState(beetle, "swimming");
      return;
    }
    case "swimming":
      beetle.x = inX(beetle.x + beetle.aimX * DIVING_BEETLE.swimSpeed * TICK_SECONDS);
      beetle.y = inY(beetle.y + beetle.aimY * DIVING_BEETLE.swimSpeed * TICK_SECONDS);
      if (beetle.stateTicks < ticksOf(DIVING_BEETLE.swimSeconds)) return;
      events.push({ type: "water-splash", x: beetle.x, y: beetle.y, size: 0.8 });
      if (beetle.air <= 0) chooseBreath(state, beetle);
      setState(beetle, beetle.air <= 0 ? "sinking" : "hunting");
      return;
    case "sinking":
      diveTo(beetle, 1);
      swimTo(beetle, beetle.toX, beetle.toY, DIVING_BEETLE.huntSpeed * 1.3, 9);
      if (beetle.stateTicks >= ticksOf(DIVING_BEETLE.sinkSeconds)) setState(beetle, "rising");
      return;
    case "rising":
      diveTo(beetle, 0, DIVING_BEETLE.riseSeconds);
      // Its tail points down the field, to Seven: there is its silver bubble.
      beetle.aimX = 0;
      beetle.aimY = 1;
      if (beetle.stateTicks < ticksOf(DIVING_BEETLE.riseSeconds)) return;
      events.push({ type: "beetle-gasp", x: beetle.x, y: beetle.y - 26 });
      events.push({ type: "water-ring", x: beetle.x, y: beetle.y, size: 1.2 });
      setState(beetle, "breathing");
      return;
    case "breathing":
      beetle.y += Math.cos(smooth((beetle.stateTicks / 90) % 1) * 2 * Math.PI) * 0.06;
      if (beetle.stateTicks < ticksOf(DIVING_BEETLE.breathSeconds)) return;
      beetle.air = DIVING_BEETLE.leaps;
      events.push({ type: "water-splash", x: beetle.x, y: beetle.y, size: 1 });
      setState(beetle, "hunting");
      return;
  }
}

/** The first leap comes after a time. */
export function firstBeetleLeap(): Attacks["divingbeetle"] {
  return { ticks: ticksOf(DIVING_BEETLE.firstAttackSeconds), hiddenTicks: 0 };
}

/** True while the beetle is so deep that no shot reaches it (see `under` in `enemy-kinds.ts`). */
const isDeep = (beetle: Divingbeetle) => beetle.depth > 0.4;

/**
 * The beetles come up in turns: the one that hunted longest. When all of them were out of reach for a while, the next one
 * comes at once: the player never waits long for something to shoot. `free` are the beetles that are not wrapped.
 */
export function startBeetleLeaps(
  state: GameState,
  free: Divingbeetle[],
  _group: DivingbeetleGroup,
  events: SimEvent[],
): void {
  if (state.over !== null) return;
  const attack = state.attacks.divingbeetle;
  const inField = free.filter((beetle) => beetle.state !== "waiting");
  if (inField.length === 0) return;
  attack.hiddenTicks = inField.every(isDeep) ? attack.hiddenTicks + 1 : 0;
  attack.ticks -= 1;
  const coming = inField.filter(({ state: now }) => now === "bubbling" || now === "leaping").length;
  const overdue =
    attack.hiddenTicks >= ticksOf(DIVING_BEETLE.mostHiddenSeconds) &&
    !inField.some(({ state: now }) => now === "bubbling" || now === "sinking" || now === "rising");
  if (attack.ticks > 0 && !overdue) return;
  const [next] = inField
    .filter((beetle) => beetle.state === "hunting" && beetle.depth >= 1)
    .toSorted((one, other) => other.stateTicks - one.stateTicks);
  if (next === undefined || coming >= DIVING_BEETLE.mostAttacking) {
    attack.ticks = Math.max(attack.ticks, ticksOf(RETRY_SECONDS));
    return;
  }
  setState(next, "bubbling");
  events.push({ type: "beetle-bubbles", x: next.x, y: next.y });
  attack.ticks = ticksOf(DIVING_BEETLE.attackEverySeconds);
}
