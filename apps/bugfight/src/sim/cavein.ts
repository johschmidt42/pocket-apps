import { CAVEIN, CLOD, type CaveinGroup, type FallGap } from "../content/enemies.ts";
import { setState, ticksOf, type Circle } from "./enemy-helpers.ts";
import type { SimEvent } from "./events.ts";
import { FIELD, TICK_SECONDS, TICKS_PER_SECOND } from "./field.ts";
import { dropPollen } from "./loot.ts";
import { random } from "./random.ts";
import { PLAYER_HIT_RADIUS, type Clod, type Enemy, type Fall, type GameState } from "./state.ts";

// The cave-in ("Einsturz", the user's choice, 2026-12-07): the hazard level of the tunnels of chapter 1. No enemy
// comes. The roof of the tunnel caves in. Each fall first casts a shadow on the floor that grows (the warning), then it
// lands there and hurts Seven in its shadow. Crumbs and roots are no enemies (`state.falls`); big clods are an enemy
// kind that Seven can shoot in its fall, for pollen. The falls get denser, and at the end the tunnel collapses behind
// Seven: rows of crumbs come down from the top edge. Then the dust settles, and the level is won.
// See `CAVEIN` and `CLOD` in `content/enemies.ts`.

/** A wave of a cave-in has no enemies at its start: the clods come while the roof caves in. */
export function addClods(): void {
  // Nothing to add.
}

/** The seconds since the cave-in started. */
function caveinSeconds(state: GameState): number {
  return (state.tick - state.round.startTick) / TICKS_PER_SECOND;
}

/** True while things fall: until the end of the cave-in. */
export function isCollapsing(state: GameState): boolean {
  const { cavein } = state.wave;
  return cavein !== undefined && caveinSeconds(state) < cavein.seconds;
}

/** True until the dust has settled after the cave-in: the level is not won before. */
export function isCaveinRunning(state: GameState): boolean {
  const { cavein } = state.wave;
  return cavein !== undefined && caveinSeconds(state) < cavein.seconds + CAVEIN.settleSeconds;
}

/** The part of the cave-in that is over, from 0 to 1, until the dust has settled. 0 without a cave-in. */
export function caveinPart(state: GameState): number {
  const { cavein } = state.wave;
  if (cavein === undefined) return 0;
  return Math.min(caveinSeconds(state) / (cavein.seconds + CAVEIN.settleSeconds), 1);
}

/** True in the first seconds of the cave-in: the hint shows. */
export function showsCaveinHint(state: GameState): boolean {
  return state.wave.cavein !== undefined && caveinSeconds(state) < CAVEIN.hintSeconds;
}

/**
 * How strong the cave-in rumbles now, from 0 to 1: it grows from the start to the collapse at the end, and it fades
 * while the dust settles. The sound and the picture use it.
 */
export function rumbleOf(state: GameState): number {
  const { cavein } = state.wave;
  if (cavein === undefined) return 0;
  const seconds = caveinSeconds(state);
  const grow = Math.min(0.3 + (0.7 * seconds) / cavein.seconds, 1);
  const fade = 1 - Math.min(Math.max((seconds - cavein.seconds) / CAVEIN.settleSeconds, 0), 1);
  return grow * fade;
}

/** The chance that a new fall of a kind comes in this tick: one each `every` on average, more in the second half. */
function fallChance(state: GameState, group: CaveinGroup, every: FallGap): number {
  const seconds = caveinSeconds(state);
  const falling = group.seconds - CAVEIN.calmSeconds;
  const part = Math.min(Math.max((seconds - CAVEIN.calmSeconds) / falling, 0), 1);
  const gap = every.start + (every.end - every.start) * part;
  const more = seconds >= group.seconds / 2 ? CAVEIN.secondHalf : 1;
  return (TICK_SECONDS * more) / gap;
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

/** A new crumb at a place. */
function crumbAt(state: GameState, x: number, y: number, radius: number): Fall {
  return {
    kind: "crumb",
    x,
    y,
    radius,
    length: 0,
    angle: 0,
    ticks: 0,
    fallTicks: ticksOf(CAVEIN.crumb.fallSeconds),
    look: random(state),
  };
}

/** A new crumb at a place on the floor. */
function newCrumb(state: GameState): Fall {
  const { min, max } = CAVEIN.crumb.radius;
  const radius = min + (max - min) * random(state);
  const { x, y } = fallPlace(state, radius);
  return crumbAt(state, x, y, radius);
}

/** A new root across the floor: long, thin and nearly flat. */
function newRoot(state: GameState): Fall {
  const { length, width, tilt, fallSeconds } = CAVEIN.root;
  const long = length.min + (length.max - length.min) * random(state);
  const { x, y } = fallPlace(state, long / 4);
  return {
    kind: "root",
    x,
    y,
    radius: width / 2,
    length: long,
    angle: (random(state) * 2 - 1) * tilt,
    ticks: 0,
    fallTicks: ticksOf(fallSeconds),
    look: random(state),
  };
}

/** A new big clod over its place on the floor. */
function newClod(state: GameState): Enemy {
  const { x, y } = fallPlace(state, CLOD.radius);
  const id = state.nextId;
  state.nextId += 1;
  return {
    kind: "clod",
    id,
    x,
    y,
    prevX: x,
    prevY: y,
    hitPoints: CLOD.hitPoints,
    state: "falling",
    stateTicks: 0,
    delayTicks: 0,
    gasTicks: 0,
    fallTicks: ticksOf(CLOD.fallSeconds),
    look: random(state),
  };
}

/**
 * The row of crumbs of the collapse at the end of the cave-in: one row each `rowSeconds`, from the top edge down to
 * `to`, across the whole field, with a gap. Returns the falls of the row in this tick, or none. Its start is an event.
 */
function collapseRow(state: GameState, group: CaveinGroup, events: SimEvent[]): Fall[] {
  const { seconds: collapseSeconds, rowSeconds, from, to, spacing, radius } = CAVEIN.collapse;
  const start = group.seconds - collapseSeconds;
  const ticksIn = state.tick - state.round.startTick - ticksOf(start);
  if (ticksIn < 0 || ticksIn % ticksOf(rowSeconds) !== 0) return [];
  if (ticksIn === 0) events.push({ type: "cavein-collapse" });
  const row = ticksIn / ticksOf(rowSeconds);
  const rows = Math.floor(collapseSeconds / rowSeconds);
  const y = from + ((to - from) * row) / Math.max(rows - 1, 1);
  const count = Math.floor((FIELD.width - 2 * CAVEIN.edge) / spacing);
  // The gap: `gap` crumbs next to each other are missing, not at the edges.
  const gapStart = 1 + Math.floor(random(state) * (count - CAVEIN.collapse.gap - 1));
  const crumbs: Fall[] = [];
  for (let index = 0; index <= count; index++) {
    if (index >= gapStart && index < gapStart + CAVEIN.collapse.gap) continue;
    const x = -FIELD.width / 2 + CAVEIN.edge + index * spacing + (random(state) - 0.5) * 20;
    crumbs.push(crumbAt(state, x, y + (random(state) - 0.5) * 30, radius));
  }
  return crumbs;
}

/** The seconds since the collapse at the end started, or a negative number before it. */
function collapseSeconds(state: GameState): number {
  const { cavein } = state.wave;
  if (cavein === undefined) return -1;
  return caveinSeconds(state) - (cavein.seconds - CAVEIN.collapse.seconds);
}

/** True in the first seconds of the collapse at the end: the hint "fly down" shows. */
export function showsCollapseHint(state: GameState): boolean {
  const seconds = collapseSeconds(state);
  return seconds >= 0 && seconds < CAVEIN.collapse.hintSeconds;
}

/** True while a fall falls: it has not landed yet. */
export function isInAir(fall: Fall): boolean {
  return fall.ticks < fall.fallTicks;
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
    if (fall.ticks === fall.fallTicks) {
      events.push({
        type: "clod-impact",
        x: fall.x,
        y: fall.y,
        size: fall.kind === "root" ? 2 : 1,
      });
    }
  }
}

/**
 * The cave-in for one tick (`startAttacks` of the kind "clod"): the falls fall on, and after the calm start and before
 * the collapse, new ones come, more and more. In the last seconds, only the rows of the collapse come.
 */
export function caveinFalls(
  state: GameState,
  _free: Clod[],
  group: CaveinGroup,
  events: SimEvent[],
): void {
  moveFalls(state, events);
  if (!isCollapsing(state) || state.over !== null) return;
  if (caveinSeconds(state) < CAVEIN.calmSeconds) return;
  state.falls.push(...collapseRow(state, group, events));
  // While the tunnel collapses, only its rows come: the player sees the wall and its gaps.
  if (collapseSeconds(state) >= 0) return;
  if (random(state) < fallChance(state, group, CAVEIN.crumb.every))
    state.falls.push(newCrumb(state));
  if (random(state) < fallChance(state, group, CAVEIN.root.every)) state.falls.push(newRoot(state));
  // The last big clod lands before the end: the level ends on time.
  const lastClod = group.seconds - CLOD.fallSeconds;
  if (caveinSeconds(state) < lastClod && random(state) < fallChance(state, group, CLOD.every)) {
    const clod = newClod(state);
    state.enemies.push(clod);
    // The roof cracks over it: the warning of a big clod.
    events.push({ type: "roof-crack", x: clod.x, y: clod.y });
  }
}

/** True if a point is in the shadow of a fall: in its circle, or for a root in its band. */
export function inShadow(fall: Fall, x: number, y: number, margin: number): boolean {
  const dx = x - fall.x;
  const dy = y - fall.y;
  if (fall.kind === "crumb") return Math.hypot(dx, dy) < fall.radius + margin;
  // Along the root and across it.
  const along = dx * Math.cos(fall.angle) + dy * Math.sin(fall.angle);
  const across = -dx * Math.sin(fall.angle) + dy * Math.cos(fall.angle);
  return Math.abs(along) < fall.length / 2 + margin && Math.abs(across) < fall.radius + margin;
}

/** True if a crumb or a root lands on Seven in this tick. */
export function fallHurts(state: GameState): boolean {
  const { player } = state;
  return state.falls.some(
    (fall) =>
      fall.ticks === fall.fallTicks && inShadow(fall, player.x, player.y, PLAYER_HIT_RADIUS),
  );
}

/** Moves one big clod for one tick: it falls; at the end of its fall it lands, and it is an event. */
export function moveClod(
  state: GameState,
  clod: Clod,
  _group: CaveinGroup,
  events: SimEvent[],
): void {
  if (clod.state === "falling" && clod.stateTicks >= clod.fallTicks) {
    setState(clod, "landed");
    events.push({ type: "clod-impact", x: clod.x, y: clod.y, size: 3 });
    // Its rubble lies on the floor for a time: a landed crumb of its size, which does not hurt.
    state.falls.push({
      kind: "crumb",
      x: clod.x,
      y: clod.y,
      radius: CLOD.radius * 1.2,
      length: 0,
      angle: 0,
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

/** A landed clod is gone in the next tick: its landing hurt in the tick before. */
export function clodGone(clod: Clod): boolean {
  return clod.state === "landed" && clod.stateTicks >= 1;
}

/** The shadow of a landed clod hurts Seven: a circle around it. */
export function clodImpact(clod: Clod): Circle[] {
  return clod.state === "landed" ? [{ x: clod.x, y: clod.y, radius: CLOD.impactRadius }] : [];
}

/** A big clod that Seven shot in its fall drops its pollen. A landed one drops nothing. */
export function clodDied(state: GameState, clod: Clod): void {
  if (clod.state === "falling") dropPollen(state, clod.x, clod.y, CLOD.pollen);
}
