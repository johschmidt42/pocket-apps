import { CAVEIN, CLOD, ROOF, type CaveinGroup, type Range } from "../content/enemies.ts";
import { setState, ticksOf, type Circle } from "./enemy-helpers.ts";
import type { SimEvent } from "./events.ts";
import { FIELD, TICK_SECONDS, TICKS_PER_SECOND } from "./field.ts";
import { dropPollen } from "./loot.ts";
import { random } from "./random.ts";
import { PLAYER_HIT_RADIUS, type Clod, type Enemy, type Fall, type GameState } from "./state.ts";

// The crumbling roof (the user's wish, 2026-12-08): while Seven fights other enemies in a level with waves, the roof of
// the tunnel crumbles. Each fall first casts a shadow on the floor (the warning), then it lands there and hurts Seven
// in its shadow. Crumbs are no enemies (`state.falls`). Big clods are an enemy kind that Seven can shoot in its fall,
// for pollen. See `CAVEIN`, `ROOF` and `CLOD` in `content/enemies.ts`. (These falls came first in the cave-in, a hazard
// level of the tunnels. The nuptial flight took its place in version 57.0. Its code is in the git history.)

/** A wave with a crumbling roof has no clods at its start: they come while the other enemies live. */
export function addClods(): void {
  // Nothing to add.
}

/** The seconds since the wave started. */
function waveSeconds(state: GameState): number {
  return (state.tick - state.round.startTick) / TICKS_PER_SECOND;
}

/** True while an enemy lives that is not a big clod: only then the roof crumbles. */
function othersLive(state: GameState): boolean {
  return state.enemies.some((enemy) => enemy.kind !== "clod");
}

/** How strong the crumbling roof rumbles now, from 0 to 1: softly while it crumbles. The sound uses it. */
export function rumbleOf(state: GameState): number {
  if (state.wave.cavein === undefined) return 0;
  return othersLive(state) ? ROOF.rumble : 0;
}

/** True in the first wave of a level with a crumbling roof, when the first things fall: the hint shows. */
export function showsRoofHint(state: GameState): boolean {
  const seconds = waveSeconds(state);
  return (
    state.wave.cavein !== undefined &&
    state.round.number === 1 &&
    seconds >= ROOF.calmSeconds &&
    seconds < ROOF.calmSeconds + ROOF.hintSeconds
  );
}

/** A place on the floor for a fall: anywhere, or (in `CAVEIN.aimedPart` of the falls) near Seven. */
function fallPlace(state: GameState, reach: number): { x: number; y: number } {
  const halfX = FIELD.width / 2 - CAVEIN.edge - reach;
  const halfY = FIELD.height / 2 - CAVEIN.edge - reach;
  const aimed = random(state) < CAVEIN.aimedPart;
  const spread = (one: number) => (random(state) * 2 - 1) * one;
  const x = aimed ? state.player.x + spread(CAVEIN.aimSpread) : spread(halfX);
  const y = aimed ? state.player.y + spread(CAVEIN.aimSpread) : spread(halfY);
  return {
    x: Math.min(Math.max(x, -halfX), halfX),
    y: Math.min(Math.max(y, -halfY), halfY),
  };
}

/** A random number in a range. */
function within(state: GameState, { min, max }: Range): number {
  return min + (max - min) * random(state);
}

/** A new crumb at a place on the floor: each one of its own size, and each falls at its own speed. */
function newCrumb(state: GameState): Fall {
  const radius = within(state, CAVEIN.crumb.radius);
  const { x, y } = fallPlace(state, radius);
  return {
    x,
    y,
    radius,
    ticks: 0,
    fallTicks: ticksOf(within(state, CAVEIN.crumb.fallSeconds)),
    look: random(state),
  };
}

/** The radius of a big clod: the hit area of the shots. */
export function clodRadius(clod: Clod): number {
  return CLOD.radius * clod.size;
}

/** The place where a big clod hurts Seven when it lands: a circle of this radius around it. */
export function clodImpactRadius(clod: Clod): number {
  return CLOD.impactRadius * clod.size;
}

/** A new big clod over its place on the floor: each one of its own size, and each falls at its own speed. */
function newClod(state: GameState): Enemy {
  const rich = random(state) < CLOD.richPart;
  const size = within(state, CLOD.size);
  const { x, y } = fallPlace(state, CLOD.radius * size);
  const id = state.nextId;
  state.nextId += 1;
  return {
    kind: "clod",
    id,
    x,
    y,
    prevX: x,
    prevY: y,
    hitPoints: Math.round(CLOD.hitPoints * size),
    state: "falling",
    stateTicks: 0,
    delayTicks: 0,
    gasTicks: 0,
    fallTicks: ticksOf(within(state, CLOD.fallSeconds)),
    lieTicks: 0,
    rich,
    look: random(state),
    size,
  };
}

/**
 * The falls for one tick: they fall on, a fall that lands now is an event, and a landed one lies as rubble for a time
 * (it does not hurt), then it is gone.
 */
function moveFalls(state: GameState, events: SimEvent[]): void {
  const rubble = ticksOf(CAVEIN.rubbleSeconds);
  state.falls = state.falls.filter((fall) => fall.ticks < fall.fallTicks + rubble);
  for (const fall of state.falls) {
    fall.ticks += 1;
    if (fall.ticks !== fall.fallTicks) continue;
    events.push({ type: "clod-impact", x: fall.x, y: fall.y, size: 1 });
  }
}

/**
 * The falls for one tick (`startAttacks` of the kind "clod"): the falls fall on, and new ones come from the crumbling
 * roof.
 */
export function caveinFalls(
  state: GameState,
  _free: Clod[],
  group: CaveinGroup,
  events: SimEvent[],
): void {
  moveFalls(state, events);
  roofFalls(state, group, events);
}

/** A new big clod falls: the roof cracks over it, the warning of a big clod. */
function dropClod(state: GameState, events: SimEvent[]): void {
  const clod = newClod(state);
  state.enemies.push(clod);
  events.push({ type: "roof-crack", x: clod.x, y: clod.y });
}

/**
 * The crumbling roof for one tick: while other enemies live, after the calm start of the wave, now and then a big clod
 * or a crumb falls.
 */
function roofFalls(state: GameState, group: CaveinGroup, events: SimEvent[]): void {
  if (state.over !== null || !othersLive(state) || waveSeconds(state) < ROOF.calmSeconds) return;
  if (random(state) < TICK_SECONDS / group.crumbEvery) state.falls.push(newCrumb(state));
  if (random(state) < TICK_SECONDS / group.clodEvery) dropClod(state, events);
}

/** True if a point is in the shadow of a fall: in its circle. */
export function inShadow(fall: Fall, x: number, y: number, margin: number): boolean {
  return Math.hypot(x - fall.x, y - fall.y) < fall.radius + margin;
}

/** True if a crumb lands on Seven in this tick. */
export function fallHurts(state: GameState): boolean {
  const { player } = state;
  return state.falls.some(
    (fall) =>
      fall.ticks === fall.fallTicks && inShadow(fall, player.x, player.y, PLAYER_HIT_RADIUS),
  );
}

/**
 * Moves one big clod for one tick: it falls; at the end of its fall it lands, and it is an event. A rich one then lies
 * on the floor as a boulder, until the last other enemy is dead at the latest (then the wave is over).
 */
export function moveClod(
  state: GameState,
  clod: Clod,
  _group: CaveinGroup,
  events: SimEvent[],
): void {
  if (clod.state === "landed" && clod.lieTicks > 0 && clod.stateTicks >= 1) {
    setState(clod, "lying");
    return;
  }
  if (clod.state === "lying" && !othersLive(state)) {
    // It crumbles now (`clodGone`).
    clod.lieTicks = Math.min(clod.lieTicks, clod.stateTicks);
    return;
  }
  if (clod.state === "falling" && clod.stateTicks >= clod.fallTicks) {
    setState(clod, "landed");
    clod.lieTicks = clod.rich ? ticksOf(CLOD.lieSeconds) : 0;
    events.push({ type: "clod-impact", x: clod.x, y: clod.y, size: 3 });
    // Its rubble lies on the floor for a time: a landed crumb of its size, which does not hurt.
    state.falls.push({
      x: clod.x,
      y: clod.y,
      radius: clodRadius(clod) * 1.2,
      ticks: 2,
      fallTicks: 1,
      look: clod.look,
    });
  }
}

/** True while a big clod falls: it is over Seven, its body does not hurt him. */
export function isFalling(clod: Clod): boolean {
  return clod.state === "falling";
}

/**
 * A landed clod bursts in the next tick (its landing hurt in the tick before), or a boulder crumbles at the end of its
 * time.
 */
export function clodGone(clod: Clod): boolean {
  if (clod.state === "landed") return clod.lieTicks === 0 && clod.stateTicks >= 1;
  return clod.state === "lying" && clod.stateTicks >= clod.lieTicks;
}

/** A landed clod hurts Seven in its shadow, a circle around it; a boulder with its whole body. */
export function clodImpact(clod: Clod): Circle[] {
  switch (clod.state) {
    case "falling":
      return [];
    case "landed":
      return [{ x: clod.x, y: clod.y, radius: clodImpactRadius(clod) }];
    case "lying":
      return [{ x: clod.x, y: clod.y, radius: clodRadius(clod) }];
  }
}

/**
 * A big clod that Seven shot in its fall drops its pollen; a boulder that he shot drops less. A clod that burst on its
 * landing and a boulder that crumbled drop nothing.
 */
export function clodDied(state: GameState, clod: Clod): void {
  const shot =
    clod.state === "falling" || (clod.state === "lying" && clod.stateTicks < clod.lieTicks);
  if (!shot) return;
  dropPollen(state, clod.x, clod.y, clod.rich ? CLOD.richPollen : CLOD.pollen);
}
