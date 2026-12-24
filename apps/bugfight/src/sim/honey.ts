import { HONEY, HONEYPOT, type HoneyGroup, type HoneyPass } from "../content/enemies.ts";
import { roundSeconds, ticksOf } from "./enemy-helpers.ts";
import type { SimEvent } from "./events.ts";
import { FIELD } from "./field.ts";
import { chainSeconds, flewOut, flightPoint, flyAlong } from "./flight-paths.ts";
import { dropPollen } from "./loot.ts";
import type { Enemy, GameState, Honeypot } from "./state.ts";

// The honey chamber ("Honigkammer"): a hazard level of the ant nest. Honeypot ants fly slowly through the field on long
// paths, one after the other. In the field, each one lays clutches of slow drops of honey that fall straight down. Seven
// shoots them: a dead one bursts and drops pollen. One that flies out of the field takes its pollen with it. The level is
// won when the last pass is gone. See `HONEY` in `content/enemies.ts`.

/** The time from the start of a pass until its last ant left the field at the end of the path. */
export function passSeconds(pass: HoneyPass): number {
  return chainSeconds(pass.path, pass.speed, pass.count, HONEY.gapSeconds);
}

/** The time of the whole honey chamber: until the last ant of the last pass is gone. */
export function honeySeconds(group: HoneyGroup): number {
  return Math.max(0, ...group.passes.map((pass) => pass.at + passSeconds(pass)));
}

/** A wave of the honey chamber has no enemies at its start: the passes come on time. */
export function addHoneypots(): void {
  // Nothing to add.
}

/** The first state of the honey chamber: the first pass is next. */
export function firstHoneyAttack(): GameState["attacks"]["honeypot"] {
  return { next: 0 };
}

/** True while passes are still to come: the level is not won before. */
export function isHoneyRunning(state: GameState): boolean {
  const group = state.wave.honey;
  return group !== undefined && state.attacks.honeypot.next < group.passes.length;
}

/** The part of the honey chamber that is over, from 0 to 1, by its time. 0 without a honey chamber. */
export function honeyPart(state: GameState): number {
  const group = state.wave.honey;
  if (group === undefined) return 0;
  return Math.min(roundSeconds(state) / honeySeconds(group), 1);
}

/** True in the first seconds of the honey chamber: its hint shows. */
export function showsHoneyHint(state: GameState): boolean {
  return state.wave.honey !== undefined && roundSeconds(state) < HONEY.hintSeconds;
}

/** The ants of a pass, in a chain. They wait for their start. */
function passOf(state: GameState, pass: HoneyPass): Honeypot[] {
  const start = flightPoint(pass.path, pass.side, 0);
  return Array.from({ length: pass.count }, (_, place) => ({
    id: state.nextId + place,
    kind: "honeypot",
    x: start.x,
    y: start.y,
    prevX: start.x,
    prevY: start.y,
    hitPoints: HONEYPOT.hitPoints,
    state: "waiting",
    stateTicks: 0,
    delayTicks: place * ticksOf(HONEY.gapSeconds),
    gasTicks: 0,
    path: pass.path,
    side: pass.side,
    speed: pass.speed,
    shift: 0,
    flown: 0,
    layTicks: ticksOf(HONEY.firstLaySeconds),
    laying: 0,
    dropTicks: 0,
  }));
}

/** True for a honeypot ant at the end of its path: it left the field. */
function escaped(enemy: Enemy): boolean {
  return enemy.kind === "honeypot" && flewOut(enemy);
}

/**
 * The honey chamber for one tick (`startAttacks` of the kind "honeypot"): the ants at the end of their path are gone,
 * with their pollen, and each pass starts on time.
 */
export function honeyFlies(state: GameState, _free: Honeypot[], group: HoneyGroup): void {
  state.enemies = state.enemies.filter((enemy) => !escaped(enemy));
  if (state.over !== null) return;
  const director = state.attacks.honeypot;
  const seconds = roundSeconds(state);
  for (;;) {
    const pass = group.passes[director.next];
    if (pass === undefined || pass.at > seconds) return;
    const ants = passOf(state, pass);
    state.enemies.push(...ants);
    state.nextId += ants.length;
    director.next += 1;
  }
}

/** True while a honeypot ant is in the field: only there it lays honey. */
function inField(ant: Honeypot): boolean {
  return Math.abs(ant.x) < FIELD.width / 2 && Math.abs(ant.y) < FIELD.height / 2;
}

/** True near the bottom edge: there the ant lays no honey. */
function isLow(ant: Honeypot): boolean {
  return ant.y < HONEY.noLayBottom - FIELD.height / 2;
}

/**
 * A honeypot ant in the field lays honey: a clutch each `HONEY.laySeconds`, but not near the bottom edge. A clutch is
 * a short line of drops, one each `HONEY.dropSeconds`. Each drop falls straight down. A clutch stops when the ant
 * comes near the bottom edge.
 */
function layHoney(state: GameState, ant: Honeypot, events: SimEvent[]): void {
  if (!inField(ant)) return;
  if (ant.layTicks > 0) ant.layTicks -= 1;
  const low = isLow(ant);
  if (low) ant.laying = 0;
  if (ant.laying === 0) {
    if (ant.layTicks > 0 || low) return;
    ant.laying = HONEY.clutch;
    ant.dropTicks = 0;
    ant.layTicks = ticksOf(HONEY.laySeconds);
  }
  if (ant.dropTicks > 0) {
    ant.dropTicks -= 1;
    return;
  }
  state.drops.push({
    x: ant.x,
    y: ant.y,
    prevX: ant.x,
    prevY: ant.y,
    speedX: 0,
    speedY: -HONEY.dropSpeed,
    radius: HONEY.dropRadius,
    look: "honey",
  });
  events.push({ type: "honey-laid", x: ant.x, y: ant.y });
  ant.laying -= 1;
  ant.dropTicks = ticksOf(HONEY.dropSeconds) - 1;
}

/**
 * How far the warning of a honeypot ant is, from 0 to 1 (`HONEY.warnSeconds`): it grows before a clutch, and while the ant
 * lays, it gets less with each drop. 0 where it lays no honey.
 */
export function honeyWarning(ant: Honeypot): number {
  if (!inField(ant) || isLow(ant)) return 0;
  if (ant.laying > 0) return ant.laying / HONEY.clutch;
  return Math.max(0, 1 - ant.layTicks / ticksOf(HONEY.warnSeconds));
}

/** Moves a honeypot ant for one tick: after its start, it flies along its path and lays honey in the field. */
export function moveHoneypot(
  state: GameState,
  ant: Honeypot,
  _group: HoneyGroup,
  events: SimEvent[],
): void {
  flyAlong(ant);
  layHoney(state, ant, events);
}

/** A honeypot ant is dead: it bursts, and its pollen falls. */
export function honeypotDied(state: GameState, ant: Honeypot): void {
  dropPollen(state, ant.x, ant.y, HONEY.pollen);
}
