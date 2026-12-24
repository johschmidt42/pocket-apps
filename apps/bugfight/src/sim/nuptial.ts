import {
  NUPTIAL,
  PRINCESS,
  DRONE,
  type NuptialSwarm,
  type NuptialGroup,
} from "../content/enemies.ts";
import { roundSeconds, ticksOf } from "./enemy-helpers.ts";
import type { SimEvent } from "./events.ts";
import { FIELD } from "./field.ts";
import { dropPollen } from "./loot.ts";
import { chainSeconds, flewOut, flightPoint, flyAlong } from "./flight-paths.ts";
import type { Drone, Enemy, GameState, Swarmer } from "./state.ts";

// The nuptial flight ("Hochzeitsflug"): a hazard level of the ant nest. No enemy attacks. The winged males and the
// young queens of the nest fly out in swarms: each swarm is a chain on one path through the field and out again. Seven
// shoots as many as he can. A swarm in which he hits each member is perfect: a bonus of pollen. The level is won when
// the last swarm is gone. See `NUPTIAL` in `content/enemies.ts`.

/**
 * A column that falls by Seven stays this far from the left and the right edge. Seven can fly nearer to the edge, but
 * then his hit area touches a column there.
 */
export const AIM_EDGE = 40;

/**
 * The shift of the path of a swarm: for a swarm with `aim`, its place by Seven. A column at his side that does not fit
 * between him and the edge falls at his other side: it must not fall on him. A column never falls nearer to the edge
 * than `AIM_EDGE`.
 */
function shiftOf(state: GameState, swarm: NuptialSwarm): number {
  if (swarm.aim === null) return 0;
  const most = FIELD.width / 2 - AIM_EDGE;
  const wanted = state.player.x + swarm.aim;
  const x = Math.abs(wanted) <= most ? wanted : state.player.x - swarm.aim;
  return Math.min(Math.max(x, -most), most);
}

/** The time from the start of a swarm until its last member left the field at the end of the path. */
export function swarmSeconds(swarm: NuptialSwarm): number {
  const members = swarm.count + (swarm.princess ? 1 : 0);
  return chainSeconds(swarm.path, swarm.speed, members, NUPTIAL.gapSeconds);
}

/** The time of the whole nuptial flight: until the last member of the last swarm is gone. */
export function nuptialSeconds(group: NuptialGroup): number {
  return Math.max(0, ...group.swarms.map((swarm) => swarm.at + swarmSeconds(swarm)));
}

/** A wave of the nuptial flight has no enemies at its start: the swarms come on time. */
export function addSwarmers(): void {
  // Nothing to add.
}

/** The first state of the nuptial flight: the first swarm is next. */
export function firstNuptialAttack(): GameState["attacks"]["drone"] {
  return { next: 0, perfectTicks: 0, perfect: null };
}

/**
 * True while swarms are still to come, and while the bonus of a perfect swarm drops and its hint shows: the level is
 * not won before. Thus Seven can also collect the bonus of the last swarm.
 */
export function isNuptialRunning(state: GameState): boolean {
  const group = state.wave.nuptial;
  if (group === undefined) return false;
  const { next, perfect, perfectTicks } = state.attacks.drone;
  return next < group.swarms.length || perfect !== null || perfectTicks > 0;
}

/** The part of the nuptial flight that is over, from 0 to 1, by its time. 0 without a nuptial flight. */
export function nuptialPart(state: GameState): number {
  const group = state.wave.nuptial;
  if (group === undefined) return 0;
  return Math.min(roundSeconds(state) / nuptialSeconds(group), 1);
}

/** True in the first seconds of the nuptial flight: its hint shows. */
export function showsNuptialHint(state: GameState): boolean {
  return state.wave.nuptial !== undefined && roundSeconds(state) < NUPTIAL.hintSeconds;
}

/** True for a short time after a perfect swarm: its hint shows. */
export function showsPerfectHint(state: GameState): boolean {
  return state.wave.nuptial !== undefined && state.attacks.drone.perfectTicks > 0;
}

/** The members of a swarm: its males in a chain, and its young queen at the end. They wait for their start. */
function swarmOf(
  state: GameState,
  group: NuptialGroup,
  swarm: NuptialSwarm,
  index: number,
): Swarmer[] {
  const firstId = state.nextId;
  const gap = ticksOf(NUPTIAL.gapSeconds);
  const shift = shiftOf(state, swarm);
  const start = flightPoint(swarm.path, swarm.side, 0, shift);
  const member = (place: number): Omit<Swarmer, "kind" | "hitPoints"> => ({
    id: firstId + place,
    x: start.x,
    y: start.y,
    prevX: start.x,
    prevY: start.y,
    state: "waiting",
    stateTicks: 0,
    delayTicks: place * gap,
    gasTicks: 0,
    swarm: index,
    path: swarm.path,
    side: swarm.side,
    speed: swarm.speed,
    shift,
    flown: 0,
    spoiled: false,
    pollen: 0,
  });
  const drones: Swarmer[] = Array.from({ length: swarm.count }, (_, place) => ({
    ...member(place),
    kind: "drone",
    hitPoints: DRONE.hitPoints,
    pollen: dronePollenAt(group, index, place),
  }));
  if (!swarm.princess) return drones;
  const princess: Swarmer = {
    ...member(swarm.count),
    kind: "princess",
    hitPoints: PRINCESS.hitPoints,
    pollen: NUPTIAL.princessPollen,
  };
  return [...drones, princess];
}

/** The number of the males in the swarms before this one, and in all swarms. */
function dronesUntil(group: NuptialGroup, index: number): number {
  return group.swarms.slice(0, index).reduce((sum, { count }) => sum + count, 0);
}

/** The grains of pollen of a male: the males of the level share `NUPTIAL.dronePollen` grains evenly. */
function dronePollenAt(group: NuptialGroup, index: number, place: number): number {
  const before = dronesUntil(group, index) + place;
  const part = NUPTIAL.dronePollen / dronesUntil(group, group.swarms.length);
  return Math.floor((before + 1) * part + 1e-9) - Math.floor(before * part + 1e-9);
}

/** True for a member of a swarm. */
function isSwarmer(enemy: Enemy): enemy is Swarmer {
  return enemy.kind === "drone" || enemy.kind === "princess";
}

/**
 * A member at the end of its path left the field: it is gone, with no loot, and its swarm can no longer be perfect.
 */
function removeEscaped(state: GameState): void {
  const escaped = state.enemies.filter((enemy) => isSwarmer(enemy) && flewOut(enemy));
  if (escaped.length === 0) return;
  for (const enemy of state.enemies) {
    if (isSwarmer(enemy) && escaped.some((one) => isSwarmer(one) && one.swarm === enemy.swarm)) {
      enemy.spoiled = true;
    }
  }
  state.enemies = state.enemies.filter((enemy) => !escaped.includes(enemy));
}

/**
 * The nuptial flight for one tick (`startAttacks` of the kind "drone"): the members at the end of their path are gone,
 * the bonus of a perfect swarm drops, and each swarm starts on time.
 */
export function nuptialFlies(
  state: GameState,
  _free: Drone[],
  group: NuptialGroup,
  events: SimEvent[],
): void {
  const director = state.attacks.drone;
  removeEscaped(state);
  if (director.perfectTicks > 0) director.perfectTicks -= 1;
  if (director.perfect !== null) {
    const { x, y } = director.perfect;
    dropPollen(state, x, y, NUPTIAL.perfectPollen);
    events.push({ type: "swarm-perfect", x, y });
    director.perfectTicks = ticksOf(NUPTIAL.perfectSeconds);
    director.perfect = null;
  }
  if (state.over !== null) return;
  const seconds = roundSeconds(state);
  for (;;) {
    const swarm = group.swarms[director.next];
    if (swarm === undefined || swarm.at > seconds) return;
    const members = swarmOf(state, group, swarm, director.next);
    state.enemies.push(...members);
    state.nextId += members.length;
    director.next += 1;
  }
}

/** Moves a member of a swarm for one tick: after its start, it flies along its path. */
export function moveSwarmer(_state: GameState, member: Swarmer): void {
  flyAlong(member);
}

/**
 * A member of a swarm is dead: it drops its pollen (a young queen always has some, a male now and then). If it was the
 * last member of its swarm and no member got away, the swarm is perfect: its bonus drops in the next tick.
 */
export function swarmerDied(state: GameState, member: Swarmer): void {
  if (member.pollen > 0) dropPollen(state, member.x, member.y, member.pollen);
  const others = state.enemies.some(
    (enemy) =>
      isSwarmer(enemy) &&
      enemy.swarm === member.swarm &&
      enemy.id !== member.id &&
      enemy.hitPoints > 0,
  );
  if (!member.spoiled && !others) state.attacks.drone.perfect = { x: member.x, y: member.y };
}
