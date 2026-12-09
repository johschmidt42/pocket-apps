import {
  NUPTIAL,
  PRINCESS,
  DRONE,
  type NuptialSwarm,
  type NuptialGroup,
  type NuptialPath,
} from "../content/enemies.ts";
import { setState, ticksOf, type Point } from "./enemy-helpers.ts";
import type { SimEvent } from "./events.ts";
import { FIELD, TICK_SECONDS, TICKS_PER_SECOND } from "./field.ts";
import { dropPollen } from "./loot.ts";
import { alongPath, pathLength, samplePath, type SampledPath } from "./paths.ts";
import { random } from "./random.ts";
import type { Drone, Enemy, GameState, Swarmer } from "./state.ts";

// The nuptial flight ("Hochzeitsflug"): a hazard level of the ant nest. No enemy attacks. The winged males and the
// young queens of the nest fly out in swarms: each swarm is a chain on one path through the field and out again. Seven
// shoots as many as he can. A swarm in which he hits each member is perfect: a bonus of pollen. The level is won when
// the last swarm is gone. See `NUPTIAL` in `content/enemies.ts`.

/** A lemniscate (a figure eight on its side) around (0, 60), from its left end once around. */
function figureEight(): Point[] {
  return Array.from({ length: 17 }, (_, step) => {
    const angle = -Math.PI / 2 + (step / 16) * 2 * Math.PI;
    return { x: 560 * Math.sin(angle), y: 60 + 440 * Math.sin(angle) * Math.cos(angle) };
  });
}

/** A spiral around (0, 20) from far out in one and a half turns to near the middle. */
function spiralIn(): Point[] {
  return Array.from({ length: 25 }, (_, step) => {
    const angle = Math.PI / 2 + (step / 24) * 3 * Math.PI;
    const radius = 380 - (step / 24) * 260;
    return { x: Math.cos(angle) * radius * 1.4, y: 20 + Math.sin(angle) * radius };
  });
}

/**
 * The points of each path, for a swarm from the left (a swarm from the right flies the mirror picture). Each path
 * starts and ends out of the field (x ±800, y ±450):
 * - "arc": a wide arc down through the middle and up again.
 * - "wave": a wave across the field.
 * - "drop": a straight column from the top edge down, past Seven, out at the bottom. The `aim` of the swarm gives
 *   its place: on Seven or at one of his sides.
 * - "loop": across the top, a loop down to the lower half, and out.
 * - "dive": down at the side, a curve near the bottom edge, up at the other side.
 * - "eight": a figure eight across the field.
 * - "zigzag": across the field and back, lower each time, the last time near Seven.
 * - "spiral": from the top in a spiral to the middle, and out at the side.
 */
const PATH_POINTS: Record<NuptialPath, Point[]> = {
  arc: [
    { x: -900, y: 330 },
    { x: -480, y: 60 },
    { x: 0, y: -60 },
    { x: 480, y: 60 },
    { x: 900, y: 330 },
  ],
  wave: [
    { x: -900, y: 60 },
    { x: -600, y: 210 },
    { x: -300, y: -90 },
    { x: 0, y: 210 },
    { x: 300, y: -90 },
    { x: 600, y: 210 },
    { x: 900, y: 60 },
  ],
  drop: [
    { x: 0, y: 540 },
    { x: 0, y: 0 },
    { x: 0, y: -560 },
  ],
  loop: [
    { x: -900, y: 240 },
    { x: -400, y: 250 },
    { x: 100, y: 250 },
    { x: 330, y: 30 },
    { x: 100, y: -190 },
    { x: -130, y: 30 },
    { x: 100, y: 250 },
    { x: 480, y: 270 },
    { x: 900, y: 300 },
  ],
  dive: [
    { x: -420, y: 540 },
    { x: -400, y: 150 },
    { x: -260, y: -250 },
    { x: 0, y: -360 },
    { x: 260, y: -250 },
    { x: 400, y: 150 },
    { x: 420, y: 540 },
  ],
  eight: [{ x: -900, y: 140 }, ...figureEight(), { x: -760, y: 300 }, { x: -620, y: 560 }],
  zigzag: [
    { x: -900, y: 330 },
    { x: 500, y: 260 },
    { x: 600, y: 170 },
    { x: -500, y: 60 },
    { x: -600, y: -40 },
    { x: 500, y: -170 },
    { x: 600, y: -260 },
    { x: -900, y: -330 },
  ],
  spiral: [{ x: -60, y: 560 }, ...spiralIn(), { x: 420, y: -40 }, { x: 950, y: -90 }],
};

const SAMPLED: Record<NuptialPath, SampledPath> = {
  arc: samplePath(PATH_POINTS.arc),
  wave: samplePath(PATH_POINTS.wave),
  drop: samplePath(PATH_POINTS.drop),
  loop: samplePath(PATH_POINTS.loop),
  dive: samplePath(PATH_POINTS.dive),
  eight: samplePath(PATH_POINTS.eight),
  zigzag: samplePath(PATH_POINTS.zigzag),
  spiral: samplePath(PATH_POINTS.spiral),
};

/**
 * A column that falls by Seven stays this far from the left and the right edge. Seven can fly nearer to the edge, but
 * then his hit area touches a column there.
 */
export const AIM_EDGE = 40;

/**
 * The point of a member on its path after the way `flown`, mirrored for a swarm from the right, and moved to the
 * right by `shift` (the place of a column that falls by Seven).
 */
export function swarmPoint(path: NuptialPath, side: 1 | -1, flown: number, shift = 0): Point {
  const sampled = SAMPLED[path];
  const point = alongPath(sampled, flown / pathLength(sampled));
  return { x: side * point.x + shift, y: point.y };
}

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
  return (members - 1) * NUPTIAL.gapSeconds + pathLength(SAMPLED[swarm.path]) / swarm.speed;
}

/** The time of the whole nuptial flight: until the last member of the last swarm is gone. */
export function nuptialSeconds(group: NuptialGroup): number {
  return Math.max(0, ...group.swarms.map((swarm) => swarm.at + swarmSeconds(swarm)));
}

/** The seconds since the nuptial flight started. */
function nuptialTime(state: GameState): number {
  return (state.tick - state.round.startTick) / TICKS_PER_SECOND;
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
  return Math.min(nuptialTime(state) / nuptialSeconds(group), 1);
}

/** True in the first seconds of the nuptial flight: its hint shows. */
export function showsNuptialHint(state: GameState): boolean {
  return state.wave.nuptial !== undefined && nuptialTime(state) < NUPTIAL.hintSeconds;
}

/** True for a short time after a perfect swarm: its hint shows. */
export function showsPerfectHint(state: GameState): boolean {
  return state.wave.nuptial !== undefined && state.attacks.drone.perfectTicks > 0;
}

/** The members of a swarm: its males in a chain, and its young queen at the end. They wait for their start. */
function swarmOf(state: GameState, swarm: NuptialSwarm, index: number): Swarmer[] {
  const firstId = state.nextId;
  const gap = ticksOf(NUPTIAL.gapSeconds);
  const shift = shiftOf(state, swarm);
  const start = swarmPoint(swarm.path, swarm.side, 0, shift);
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
  });
  const drones: Swarmer[] = Array.from({ length: swarm.count }, (_, place) => ({
    ...member(place),
    kind: "drone",
    hitPoints: DRONE.hitPoints,
  }));
  if (!swarm.princess) return drones;
  return [...drones, { ...member(swarm.count), kind: "princess", hitPoints: PRINCESS.hitPoints }];
}

/** True for a member of a swarm. */
function isSwarmer(enemy: Enemy): enemy is Swarmer {
  return enemy.kind === "drone" || enemy.kind === "princess";
}

/**
 * A member at the end of its path left the field: it is gone, with no loot, and its swarm can no longer be perfect.
 */
function removeEscaped(state: GameState): void {
  const escaped = state.enemies.filter(
    (enemy) => isSwarmer(enemy) && enemy.flown >= pathLength(SAMPLED[enemy.path]),
  );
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
  const seconds = nuptialTime(state);
  for (;;) {
    const swarm = group.swarms[director.next];
    if (swarm === undefined || swarm.at > seconds) return;
    const members = swarmOf(state, swarm, director.next);
    state.enemies.push(...members);
    state.nextId += members.length;
    director.next += 1;
  }
}

/** Moves a member of a swarm for one tick: after its start, it flies along its path. */
export function moveSwarmer(_state: GameState, member: Swarmer): void {
  if (member.state === "waiting") {
    if (member.stateTicks < member.delayTicks) return;
    setState(member, "flying");
  }
  member.flown += member.speed * TICK_SECONDS;
  const point = swarmPoint(member.path, member.side, member.flown, member.shift);
  member.x = point.x;
  member.y = point.y;
}

/**
 * A member of a swarm is dead: a male drops a grain of pollen now and then, a young queen always some. If it was the
 * last member of its swarm and no member got away, the swarm is perfect: its bonus drops in the next tick.
 */
export function swarmerDied(state: GameState, member: Swarmer): void {
  const grains =
    member.kind === "princess"
      ? NUPTIAL.princessPollen
      : random(state) < NUPTIAL.dronePollenChance
        ? 1
        : 0;
  if (grains > 0) dropPollen(state, member.x, member.y, grains);
  const others = state.enemies.some(
    (enemy) =>
      isSwarmer(enemy) &&
      enemy.swarm === member.swarm &&
      enemy.id !== member.id &&
      enemy.hitPoints > 0,
  );
  if (!member.spoiled && !others) state.attacks.drone.perfect = { x: member.x, y: member.y };
}
