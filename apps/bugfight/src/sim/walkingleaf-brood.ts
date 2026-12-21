import { FALLEN_LEAF, LEAF_NYMPH, WALKING_LEAF } from "../content/walkingleaf.ts";
import { OUT_OF_FIELD, setState, ticksOf, type Point } from "./enemy-helpers.ts";
import type { SimEvent } from "./events.ts";
import { FIELD, TICK_SECONDS } from "./field.ts";
import type { Enemy, FallenLeaf, GameState, LeafNymph } from "./state.ts";
import { drift, onCurve, swayOf } from "./walkingleaf-hide.ts";

// The things of the fight with the Walking Leaf (`walkingleaf.ts`): the fallen leaves of the orchids, among which she
// hides, and her eggs with the nymphs in them. A fallen leaf never hurts Seven: three stones tear it. An egg lies on the
// floor and does not hurt. The nymph runs at Seven. They move only in a wave with their groups: the wave of the boss
// fight has them (`BOSS_WAVES`).

const { hide, eggs } = WALKING_LEAF;

/** The places of the leaves of her entrance, from her place on the floor. */
const ENTRANCE_PLACES: readonly Point[] = [
  { x: -520, y: -30 },
  { x: -260, y: 45 },
  { x: 270, y: 35 },
  { x: 530, y: -40 },
];

/** A fallen leaf flies out of the field at this speed, to its side and up. */
const AWAY_SPEED = { x: 760, y: 300 };
/** It tumbles this many radians while a gust carries it to its place, and in a second while it flies away. */
const TUMBLE = 2.6;
const AWAY_TUMBLE = 5;

/** A new fallen leaf at the place `at`. `look` picks its size, its bites and its dry spots. */
function newLeaf(id: number, at: Point, look: number): FallenLeaf {
  return {
    kind: "fallenleaf",
    id,
    x: at.x,
    y: at.y,
    prevX: at.x,
    prevY: at.y,
    hitPoints: FALLEN_LEAF.hitPoints,
    state: "lying",
    stateTicks: 0,
    delayTicks: 0,
    gasTicks: 0,
    homeX: at.x,
    homeY: at.y,
    fromX: at.x,
    fromY: at.y,
    bend: 0,
    spin: ((look % 5) - 2) * 0.45,
    turn: 0,
    look,
    size: 0.86 + (look % 3) * 0.09,
  };
}

/**
 * The leaves of her entrance: they lie on the floor around her place and come with the ground. They wait in the state
 * "resting" until her cry; the boss moves them with the ground (`restLeaves()`). `fromY` keeps their place on the floor.
 */
export function addFallenLeaves(group: { count: number }, enemies: Enemy[]): void {
  const { floorY } = WALKING_LEAF.entrance;
  ENTRANCE_PLACES.slice(0, group.count).forEach((place, index) => {
    const leaf = newLeaf(enemies.length + 1, { x: place.x, y: floorY + place.y }, index * 2 + 1);
    leaf.state = "resting";
    enemies.push(leaf);
  });
}

/** A new leaf that a gust blows in from over the top edge to its place `to`. */
export function blownLeaf(state: GameState, to: Point, look: number): FallenLeaf {
  const leaf = newLeaf(state.nextId, to, look);
  state.nextId += 1;
  leaf.fromX = to.x * 0.6 + (look % 2 === 0 ? -1 : 1) * 160;
  leaf.fromY = FIELD.height / 2 + OUT_OF_FIELD + FALLEN_LEAF.radius;
  leaf.x = leaf.fromX;
  leaf.y = leaf.fromY;
  leaf.prevX = leaf.x;
  leaf.prevY = leaf.y;
  leaf.bend = (look % 2 === 0 ? 1 : -1) * 120;
  leaf.state = "blowing";
  return leaf;
}

/** The leaves of her fight that are still in the game: not on their way out. */
export function leavesOf(state: GameState): FallenLeaf[] {
  return state.enemies.filter(
    (enemy): enemy is FallenLeaf => enemy.kind === "fallenleaf" && enemy.state !== "away",
  );
}

/** The leaves of her entrance come with the ground: `offset` is her height over her place on the floor. */
export function restLeaves(state: GameState, offset: number): void {
  for (const leaf of leavesOf(state)) {
    if (leaf.state === "resting") leaf.homeY = leaf.fromY + offset;
  }
}

/** A gust blows all leaves out of the field. */
export function blowAway(state: GameState): void {
  for (const leaf of leavesOf(state)) setState(leaf, "away");
}

/** Moves a fallen leaf for one tick. */
export function moveFallenLeaf(state: GameState, leaf: FallenLeaf): void {
  switch (leaf.state) {
    case "resting":
    case "lying": {
      if (leaf.state === "lying") drift(leaf);
      const at = swayOf(leaf, state.tick, 0, leaf.size);
      leaf.x = at.x;
      leaf.y = at.y;
      leaf.turn = at.turn;
      return;
    }
    case "blowing":
    case "shuffling": {
      const seconds = leaf.state === "blowing" ? hide.gatherSeconds : hide.shuffleSeconds;
      const part = Math.min(leaf.stateTicks / ticksOf(seconds), 1);
      const at = onCurve(leaf, part);
      leaf.x = at.x;
      leaf.y = at.y;
      leaf.turn = leaf.spin + (1 - part) * TUMBLE * Math.sign(leaf.bend);
      if (part >= 1) setState(leaf, "lying");
      return;
    }
    case "away": {
      const side = leaf.x >= 0 ? 1 : -1;
      leaf.x += side * AWAY_SPEED.x * TICK_SECONDS;
      leaf.y += AWAY_SPEED.y * TICK_SECONDS;
      leaf.turn += side * AWAY_TUMBLE * TICK_SECONDS;
      return;
    }
  }
}

/** True for a thing that is far out of the field. */
function isOut(thing: Point, reach: number): boolean {
  return (
    Math.abs(thing.x) > FIELD.width / 2 + reach + OUT_OF_FIELD ||
    Math.abs(thing.y) > FIELD.height / 2 + reach + OUT_OF_FIELD
  );
}

/**
 * The leaves for one tick (`startAttacks` of the kind "fallenleaf"): a leaf that flew away is gone when it is out of
 * the field, or after `awaySeconds`.
 */
export function leavesGo(state: GameState): void {
  const most = ticksOf(hide.awaySeconds);
  state.enemies = state.enemies.filter(
    (enemy) =>
      enemy.kind !== "fallenleaf" ||
      enemy.state !== "away" ||
      (enemy.stateTicks < most && !isOut(enemy, FALLEN_LEAF.radius)),
  );
}

/** How clear a leaf is: it fades while it flies away. */
export function leafOpacity(leaf: FallenLeaf): number {
  if (leaf.state !== "away") return 1;
  return Math.max(1 - leaf.stateTicks / ticksOf(hide.awaySeconds), 0);
}

/** The radius in which a stone hits a leaf: as large as the leaf. */
export function leafRadius(leaf: FallenLeaf): number {
  return FALLEN_LEAF.radius * leaf.size;
}

/** A wave of the Walking Leaf has no eggs at its start: they come when she drops them. */
export function addNoNymphs(): void {
  // Nothing to add.
}

/** A new egg that flies from `from` to `to`. */
export function newEgg(state: GameState, from: Point, to: Point): LeafNymph {
  const egg: LeafNymph = {
    kind: "leafnymph",
    id: state.nextId,
    x: from.x,
    y: from.y,
    prevX: from.x,
    prevY: from.y,
    hitPoints: LEAF_NYMPH.eggHitPoints,
    state: "flying",
    stateTicks: 0,
    delayTicks: 0,
    gasTicks: 0,
    fromX: from.x,
    fromY: from.y,
    toX: to.x,
    toY: to.y,
    aimX: 0,
    aimY: -1,
  };
  state.nextId += 1;
  return egg;
}

/** The direction from a thing to Seven, as a unit vector. */
function toSeven(state: GameState, thing: Point): { aimX: number; aimY: number } {
  const dx = state.player.x - thing.x;
  const dy = state.player.y - thing.y;
  const length = Math.max(Math.hypot(dx, dy), 1);
  return { aimX: dx / length, aimY: dy / length };
}

/** How high an egg is in its flight, from 0 (on the floor) to 1 (at the top of its arc). */
export function eggHeight(egg: LeafNymph): number {
  if (egg.state !== "flying") return 0;
  const part = Math.min(egg.stateTicks / ticksOf(eggs.flySeconds), 1);
  return 4 * part * (1 - part);
}

/** How near an egg on the floor is to its hatch: 0 when it lands, 1 when the nymph comes out. */
export function eggRipe(egg: LeafNymph): number {
  if (egg.state === "flying") return 0;
  if (egg.state === "running") return 1;
  return Math.min(egg.stateTicks / ticksOf(eggs.hatchSeconds), 1);
}

/** Moves an egg or a nymph for one tick. */
export function moveLeafNymph(state: GameState, nymph: LeafNymph, events: SimEvent[]): void {
  switch (nymph.state) {
    case "flying": {
      const part = Math.min(nymph.stateTicks / ticksOf(eggs.flySeconds), 1);
      nymph.x = nymph.fromX + (nymph.toX - nymph.fromX) * part;
      nymph.y = nymph.fromY + (nymph.toY - nymph.fromY) * part;
      if (part < 1) return;
      setState(nymph, "lying");
      events.push({ type: "leaf-egg-land", x: nymph.x, y: nymph.y });
      return;
    }
    case "lying": {
      if (nymph.stateTicks < ticksOf(eggs.hatchSeconds)) return;
      setState(nymph, "running");
      nymph.hitPoints = LEAF_NYMPH.hitPoints;
      Object.assign(nymph, toSeven(state, nymph));
      events.push({ type: "leaf-hatch", x: nymph.x, y: nymph.y });
      return;
    }
    case "running": {
      if (nymph.stateTicks < ticksOf(eggs.chaseSeconds)) turnTo(nymph, toSeven(state, nymph));
      nymph.x += nymph.aimX * eggs.speed * TICK_SECONDS;
      nymph.y += nymph.aimY * eggs.speed * TICK_SECONDS;
      return;
    }
  }
}

/** The nymph turns its run to a direction, at most at its turn speed. */
function turnTo(nymph: LeafNymph, want: { aimX: number; aimY: number }): void {
  const now = Math.atan2(nymph.aimY, nymph.aimX);
  let gap = Math.atan2(want.aimY, want.aimX) - now;
  gap = Math.atan2(Math.sin(gap), Math.cos(gap));
  const step = eggs.turnSpeed * TICK_SECONDS;
  const angle = now + Math.max(-step, Math.min(step, gap));
  nymph.aimX = Math.cos(angle);
  nymph.aimY = Math.sin(angle);
}

/** The nymphs for one tick (`startAttacks` of the kind "leafnymph"): a nymph out of the field is gone. */
export function leafNymphsLeave(state: GameState): void {
  state.enemies = state.enemies.filter(
    (enemy) =>
      enemy.kind !== "leafnymph" || enemy.state !== "running" || !isOut(enemy, LEAF_NYMPH.radius),
  );
}

/** The radius of an egg or of a nymph. */
export function nymphRadius(nymph: LeafNymph): number {
  return nymph.state === "running" ? LEAF_NYMPH.radius : LEAF_NYMPH.eggRadius;
}
