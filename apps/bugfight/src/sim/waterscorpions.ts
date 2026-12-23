import { ownStones } from "./friend-shots.ts";
import { WATER_SCORPION, type WaterscorpionGroup } from "../content/ambush.ts";
import { clamp } from "./curves.ts";
import { drift, LEAF_OUTSIDE, moveDriftLeaves } from "./drift-leaves.ts";
import { aimAt, rowX, setState, ticksOf, type Circle } from "./enemy-helpers.ts";
import type { SimEvent } from "./events.ts";
import { FIELD, TICK_SECONDS } from "./field.ts";
import type { Attacks, Enemy, GameState, Waterscorpion } from "./state.ts";
import { aimPointOf } from "./target.ts";

// The water scorpion ("Wasserskorpion", chapter 4): a bug that looks like a dead leaf. It drifts down the field between real
// leaves (`drift-leaves.ts`). Its breathing tube, its front legs and a twitch when a stone passes near give it away. A hit
// on a sleeping one hurts much more. When Seven comes near, it lifts its front legs (the warning), then they shoot out in a
// cone. From then on, or after a hit, it is awake: it swims in jerks to Seven and strikes again and again. See
// `WATER_SCORPION` in `content/ambush.ts`.

/** Adds the water scorpions of a wave to the list. They wait over the top edge. */
export function addWaterscorpions(group: WaterscorpionGroup, enemies: Enemy[]): void {
  for (let slot = 0; slot < group.count; slot++) {
    // The lanes in a mixed order: two that follow each other are not neighbors.
    const lane = rowX(group.count, WATER_SCORPION.width, (slot * 3 + 1) % group.count);
    const phase = (slot * 0.37) % 1;
    const angle = slot * 2.4;
    enemies.push({
      kind: "waterscorpion",
      id: enemies.length + 1,
      x: lane,
      y: LEAF_OUTSIDE,
      prevX: lane,
      prevY: LEAF_OUTSIDE,
      hitPoints: WATER_SCORPION.hitPoints,
      state: "waiting",
      stateTicks: 0,
      delayTicks: ticksOf(slot * WATER_SCORPION.entryGapSeconds),
      gasTicks: 0,
      aimX: Math.cos(angle),
      aimY: Math.sin(angle),
      lane,
      phase,
      spin: slot % 2 === 0 ? 0.16 : -0.16,
      speedX: 0,
      speedY: 0,
      twitchTicks: 0,
      restTicks: 0,
      side: slot % 2 === 0 ? 1 : -1,
    });
  }
}

/** True while it sleeps as a leaf: the first hit hurts it much more, and its body does not hurt Seven. */
export function isAsleep(scorpion: Waterscorpion): boolean {
  return scorpion.state === "drifting";
}

/** How far its front legs are out in its strike, from 0 to 1. */
export function strikePart(scorpion: Waterscorpion): number {
  if (scorpion.state !== "striking") return 0;
  return Math.min((scorpion.stateTicks + 1) / ticksOf(WATER_SCORPION.strikeSeconds * 0.45), 1);
}

/** How near its strike is, from 0 to 1. 0 at other times. */
export function strikeWarning(scorpion: Waterscorpion): number {
  if (scorpion.state !== "raising") return 0;
  return Math.min(scorpion.stateTicks / ticksOf(WATER_SCORPION.raiseSeconds), 1);
}

/** The cone of its strike, as circles along its direction that get wider. They hurt Seven. */
export function clawsOf(scorpion: Waterscorpion): Circle[] {
  const part = strikePart(scorpion);
  if (part === 0) return [];
  const { reach, halfAngle } = WATER_SCORPION;
  return [0.3, 0.55, 0.8].map((share) => {
    const far = reach * share * part;
    return {
      x: scorpion.x + scorpion.aimX * far,
      y: scorpion.y + scorpion.aimY * far,
      radius: far * Math.sin(halfAngle) + 8,
    };
  });
}

/** The damage of a hit: the surprise of a sleeping one comes on top. */
export function scorpionHit(scorpion: Waterscorpion, damage: number): number {
  return isAsleep(scorpion) ? damage + WATER_SCORPION.surprise : damage;
}

/** A hit wakes it up: it jerks away, and from now on it hunts. */
export function wakeScorpion(scorpion: Waterscorpion, events: SimEvent[]): void {
  if (!isAsleep(scorpion)) return;
  events.push({ type: "scorpion-found", x: scorpion.x, y: scorpion.y });
  setState(scorpion, "swimming");
  scorpion.restTicks = ticksOf(0.4);
}

/** A stone that passes near makes a sleeping one twitch. */
function feelStones(state: GameState, scorpion: Waterscorpion): void {
  scorpion.twitchTicks = Math.max(scorpion.twitchTicks - 1, 0);
  const { distance, seconds } = WATER_SCORPION.twitch;
  if (scorpion.twitchTicks > 0) return;
  const near = ownStones(state).some(
    (seed) =>
      Math.abs(seed.x - scorpion.x) < distance && Math.abs(seed.y - scorpion.y) < distance * 0.6,
  );
  if (near) scorpion.twitchTicks = ticksOf(seconds);
}

function farFrom(state: GameState, scorpion: Waterscorpion): number {
  const aim = aimPointOf(state, scorpion);
  return Math.hypot(aim.x - scorpion.x, aim.y - scorpion.y);
}

/** It lifts its front legs, if no other one struck just now. */
function raise(state: GameState, scorpion: Waterscorpion, events: SimEvent[]): void {
  const pond = state.attacks.waterscorpion;
  if (pond.ticks > 0 || state.over !== null) return;
  pond.ticks = ticksOf(WATER_SCORPION.strikeGapSeconds);
  setState(scorpion, "raising");
  events.push({ type: "scorpion-raise", x: scorpion.x, y: scorpion.y });
}

/** It swims in jerks: a push with its legs to its place near Seven, then the water slows it down. */
function swim(state: GameState, scorpion: Waterscorpion, events: SimEvent[]): void {
  const { beside, over, jerkSeconds, jerkSpeed, drag } = WATER_SCORPION;
  if (scorpion.stateTicks % ticksOf(jerkSeconds) === 1) {
    const aim = aimPointOf(state, scorpion);
    const goal = {
      x: clamp(aim.x + scorpion.side * beside, -FIELD.width / 2 + 60, FIELD.width / 2 - 60),
      y: clamp(aim.y + over, -FIELD.height / 2 + 60, FIELD.height / 2 - 60),
    };
    const dx = goal.x - scorpion.x;
    const dy = goal.y - scorpion.y;
    const distance = Math.hypot(dx, dy);
    // A jerk brings it `speed / drag` far: near its goal, it jerks less.
    const speed = Math.min(jerkSpeed, distance * drag);
    scorpion.speedX = (dx / Math.max(distance, 1)) * speed;
    scorpion.speedY = (dy / Math.max(distance, 1)) * speed;
    if (speed > 120) events.push({ type: "water-ring", x: scorpion.x, y: scorpion.y, size: 0.55 });
  }
  glide(scorpion);
  aimAt(scorpion, aimPointOf(state, scorpion));
}

/** It glides on after a jerk, slower and slower. */
function glide(scorpion: Waterscorpion): void {
  const slower = Math.exp(-WATER_SCORPION.drag * TICK_SECONDS);
  scorpion.x += scorpion.speedX * TICK_SECONDS;
  scorpion.y += scorpion.speedY * TICK_SECONDS;
  scorpion.speedX *= slower;
  scorpion.speedY *= slower;
}

/** Moves one water scorpion for one tick. */
export function moveWaterscorpion(
  state: GameState,
  scorpion: Waterscorpion,
  group: WaterscorpionGroup,
  events: SimEvent[],
): void {
  scorpion.restTicks = Math.max(scorpion.restTicks - 1, 0);
  switch (scorpion.state) {
    case "waiting":
      if (scorpion.stateTicks >= scorpion.delayTicks) setState(scorpion, "drifting");
      return;
    case "drifting": {
      drift(scorpion, group.flow, state.tick);
      const angle = Math.atan2(scorpion.aimY, scorpion.aimX) + scorpion.spin * TICK_SECONDS;
      scorpion.aimX = Math.cos(angle);
      scorpion.aimY = Math.sin(angle);
      feelStones(state, scorpion);
      if (farFrom(state, scorpion) < WATER_SCORPION.senseDistance) raise(state, scorpion, events);
      // It drifted out of the field and met nobody: it is hungry, and comes back awake from the top.
      if (scorpion.y < -LEAF_OUTSIDE) {
        scorpion.y = LEAF_OUTSIDE;
        scorpion.prevX = scorpion.x;
        scorpion.prevY = scorpion.y;
        setState(scorpion, "swimming");
      }
      return;
    }
    case "raising": {
      const left = ticksOf(WATER_SCORPION.raiseSeconds) - scorpion.stateTicks;
      glide(scorpion);
      if (left > ticksOf(WATER_SCORPION.lockSeconds)) aimAt(scorpion, aimPointOf(state, scorpion));
      if (left > 0) return;
      setState(scorpion, "striking");
      events.push({ type: "scorpion-strike", x: scorpion.x, y: scorpion.y });
      events.push({
        type: "water-ring",
        x: scorpion.x + scorpion.aimX * 70,
        y: scorpion.y + scorpion.aimY * 70,
        size: 1,
      });
      return;
    }
    case "striking":
      if (scorpion.stateTicks >= ticksOf(WATER_SCORPION.strikeSeconds))
        setState(scorpion, "folding");
      return;
    case "folding":
      if (scorpion.stateTicks < ticksOf(WATER_SCORPION.foldSeconds)) return;
      scorpion.restTicks = ticksOf(WATER_SCORPION.restSeconds);
      scorpion.side = scorpion.side === 1 ? -1 : 1;
      setState(scorpion, "swimming");
      return;
    case "swimming":
      swim(state, scorpion, events);
      if (scorpion.restTicks === 0 && farFrom(state, scorpion) < WATER_SCORPION.strikeFrom)
        raise(state, scorpion, events);
      return;
  }
}

/** The pond at the start of a wave: no leaves yet. */
export function firstScorpionStrike(): Attacks["waterscorpion"] {
  return { ticks: 0, leafTicks: 0, leaves: [], count: 0 };
}

/** Counts down to the next strike, and moves the dead leaves between the water scorpions. */
export function moveScorpionPond(
  state: GameState,
  _free: Waterscorpion[],
  group: WaterscorpionGroup,
  events: SimEvent[],
): void {
  const pond = state.attacks.waterscorpion;
  pond.ticks = Math.max(pond.ticks - 1, 0);
  const alive = state.enemies.some((enemy) => enemy.kind === "waterscorpion");
  moveDriftLeaves(state, group, alive, events);
}
