import { distanceToLine } from "./geometry.ts";
import {
  ROACH_BONE as BONE,
  ROACH_KING as BOSS,
  ROACH_POTATO as POTATO,
  ROACH_STEAM as STEAM,
  type Valve,
} from "../content/roachking.ts";
import { clamp } from "./curves.ts";
import { ticksOf, type Point } from "./enemy-helpers.ts";
import type { SimEvent } from "./events.ts";
import { FIELD, TICK_SECONDS } from "./field.ts";
import {
  PLAYER_HIT_RADIUS,
  type GameState,
  type RoachBone,
  type RoachKing,
  type RoachPotato,
  type SteamJet,
} from "./state.ts";

/**
 * The things of the Cockroach King (`roachking.ts`) that hurt Seven: his fish bones, his moldy potatoes and the steam of
 * his pipes. They go on while he does other things.
 */

/** The place of a fish bone `seconds` after its start: a loop through the place of Seven and back to its start. */
export function bonePlace(bone: RoachBone, seconds: number): Point {
  const part = clamp(seconds / BONE.seconds, 0, 1);
  const dx = bone.toX - bone.fromX;
  const dy = bone.toY - bone.fromY;
  const far = Math.max(Math.hypot(dx, dy), 1);
  const turn = part * 2 * Math.PI;
  const along = (1 - Math.cos(turn)) / 2;
  const beside = Math.sin(turn) * BONE.wide * bone.side;
  return {
    x: bone.fromX + dx * along - (dy / far) * beside,
    y: bone.fromY + dy * along + (dx / far) * beside,
  };
}

export const boneSeconds = (bone: RoachBone): number => bone.ticks * TICK_SECONDS;

/** He throws a bone: its loop goes through the place of Seven and some way behind it. */
export function throwBone(boss: RoachKing, from: Point, player: Point, side: number): void {
  const dx = player.x - from.x;
  const dy = player.y - from.y;
  const far = Math.max(Math.hypot(dx, dy), 1);
  const long = (far + BONE.behind) / far;
  boss.bones.push({
    ...{ fromX: from.x, fromY: from.y, side, ticks: 0 },
    toX: from.x + dx * long,
    toY: from.y + dy * long,
  });
}

/** The end of the next hop of a potato: in the direction of Seven, at most `far` away. */
function nextHop(from: Point, player: Point): Point {
  const dx = player.x - from.x;
  const dy = player.y - from.y;
  const long = Math.hypot(dx, dy);
  const part = long <= POTATO.far ? 1 : POTATO.far / long;
  const side = FIELD.width / 2 - 50;
  const top = FIELD.height / 2 - 50;
  return {
    x: clamp(from.x + dx * part, -side, side),
    y: clamp(from.y + dy * part, -top, top),
  };
}

export function throwPotato(boss: RoachKing, from: Point, player: Point): void {
  const to = nextHop(from, player);
  boss.potatoes.push({ fromX: from.x, fromY: from.y, toX: to.x, toY: to.y, hops: 0, ticks: 0 });
}

/** The part of the hop of a potato that is over, its place, and its height from 0 to 1. */
export function potatoPlace(potato: RoachPotato): Point & { part: number; high: number } {
  const part = clamp(potato.ticks / ticksOf(POTATO.hopSeconds), 0, 1);
  return {
    x: potato.fromX + (potato.toX - potato.fromX) * part,
    y: potato.fromY + (potato.toY - potato.fromY) * part,
    part,
    high: 4 * part * (1 - part),
  };
}

/** A potato bursts: moldy drops fly off to all sides. */
function burst(state: GameState, potato: RoachPotato, events: SimEvent[]): void {
  const { drops, dropSpeed, dropRadius } = POTATO;
  const at = { x: potato.toX, y: potato.toY };
  for (let number = 0; number < drops; number++) {
    const angle = ((number + 0.5) / drops) * 2 * Math.PI + potato.toX * 0.01;
    const x = at.x + Math.cos(angle) * 24;
    const y = at.y + Math.sin(angle) * 24;
    const speed = { speedX: Math.cos(angle) * dropSpeed, speedY: Math.sin(angle) * dropSpeed };
    state.drops.push({ ...{ x, y, prevX: x, prevY: y }, ...speed, radius: dropRadius });
  }
  events.push({ type: "roachking-splat", ...at });
}

function movePotatoes(state: GameState, boss: RoachKing, events: SimEvent[]): void {
  const flight = ticksOf(POTATO.hopSeconds);
  for (const potato of boss.potatoes) {
    potato.ticks += 1;
    if (potato.ticks < flight) continue;
    potato.hops += 1;
    if (potato.hops >= POTATO.hops) {
      burst(state, potato, events);
      continue;
    }
    const from = { x: potato.toX, y: potato.toY };
    const to = nextHop(from, state.player);
    events.push({ type: "roachking-hop", ...from });
    Object.assign(potato, { fromX: from.x, fromY: from.y, toX: to.x, toY: to.y, ticks: 0 });
  }
  boss.potatoes = boss.potatoes.filter((potato) => potato.hops < POTATO.hops);
}

/** A valve starts to hiss, if it does nothing now. */
export function openValve(boss: RoachKing, valve: number, events: SimEvent[]): void {
  const at = STEAM.valves[valve];
  if (at === undefined || boss.jets.some((jet) => jet.valve === valve)) return;
  boss.jets.push({ valve, ticks: 0 });
  events.push({ type: "roachking-hiss", x: at.x, y: at.y });
}

/** The free valves, the ones that blow nearest to Seven first. */
export function valvesNear(boss: RoachKing, player: Point): number[] {
  const farOf = ({ x, y, angle }: Valve) =>
    Math.abs(Math.cos(angle)) > 0.5 ? Math.abs(y - player.y) : Math.abs(x - player.x);
  return STEAM.valves
    .map((valve, index) => ({ index, far: farOf(valve) }))
    .filter(({ index }) => !boss.jets.some((jet) => jet.valve === index))
    .sort((one, other) => one.far - other.far)
    .map(({ index }) => index);
}

/** The seconds that a jet blows already. Less than 0 in its warning. */
export function blowingSeconds(jet: SteamJet): number {
  return jet.ticks * TICK_SECONDS - STEAM.warnSeconds;
}

function moveJets(boss: RoachKing, events: SimEvent[]): void {
  const start = ticksOf(STEAM.warnSeconds);
  for (const jet of boss.jets) {
    jet.ticks += 1;
    const at = STEAM.valves[jet.valve];
    if (jet.ticks === start && at !== undefined)
      events.push({ type: "roachking-steam", x: at.x, y: at.y });
  }
  const end = start + ticksOf(STEAM.blowSeconds);
  boss.jets = boss.jets.filter((jet) => jet.ticks < end);
}

/** How far a place is inside the steam of a jet as you see it, with its full length: less than 0 outside of it. */
export function insideSteam(jet: SteamJet, place: Point): number {
  const valve = STEAM.valves[jet.valve];
  if (valve === undefined) return -Infinity;
  const { length, near, far } = STEAM;
  const dx = place.x - valve.x;
  const dy = place.y - valve.y;
  const along = dx * Math.cos(valve.angle) + dy * Math.sin(valve.angle);
  const beside = Math.abs(dy * Math.cos(valve.angle) - dx * Math.sin(valve.angle));
  const part = clamp(along / length, 0, 1);
  return Math.min(near + (far - near) * part - beside, along + near, length - along);
}

/** True while the steam of a jet hurts at this place: it grows out of its valve. */
export function steamHurts(jet: SteamJet, place: Point): boolean {
  const seconds = blowingSeconds(jet);
  const valve = STEAM.valves[jet.valve];
  if (seconds < 0 || valve === undefined) return false;
  const reach = Math.min(STEAM.length * clamp(seconds / STEAM.growSeconds, 0, 1), STEAM.hurts);
  const along = Math.hypot(place.x - valve.x, place.y - valve.y);
  // The last wisps and the thin ones at its end do not hurt.
  if (seconds > STEAM.blowSeconds - 0.12 || along > reach) return false;
  return insideSteam(jet, place) > -PLAYER_HIT_RADIUS * 0.4;
}

/** The bones fly on. One that comes back while he covers his eyes hits him. */
function moveBones(boss: RoachKing, events: SimEvent[]): void {
  const end = ticksOf(BONE.seconds);
  for (const bone of boss.bones) bone.ticks += 1;
  const back = boss.bones.filter((bone) => bone.ticks >= end);
  if (back.length === 0) return;
  boss.bones = boss.bones.filter((bone) => bone.ticks < end);
  if (boss.state !== "cowering" && boss.state !== "tangled") return;
  for (const bone of back) {
    boss.hitPoints = Math.max(boss.hitPoints - BOSS.hitPoints * BONE.bonk, 1);
    events.push({ type: "roachking-bonk", x: bone.fromX, y: bone.fromY });
  }
}

/** His things for one tick. */
export function moveThings(state: GameState, boss: RoachKing, events: SimEvent[]): void {
  moveBones(boss, events);
  movePotatoes(state, boss, events);
  moveJets(boss, events);
}

/** True while a bone, a potato that lands, or steam hurts Seven. */
export function thingsHurt(boss: RoachKing, player: Point): boolean {
  const farOf = ({ x, y }: Point) => Math.hypot(player.x - x, player.y - y);
  const near = PLAYER_HIT_RADIUS * 0.6;
  return (
    boss.bones.some((bone) => farOf(bonePlace(bone, boneSeconds(bone))) < BONE.radius + near) ||
    boss.potatoes.some((potato) => {
      const at = potatoPlace(potato);
      return at.high < 0.4 && at.part > 0.5 && farOf(at) < POTATO.radius + near;
    }) ||
    boss.jets.some((jet) => steamHurts(jet, player))
  );
}

/** The shortest distance of a place to a curve. */
export function distanceToCurve(curve: Point[], place: Point): number {
  let least = Infinity;
  for (let index = 1; index < curve.length; index++) {
    const from = curve[index - 1];
    const to = curve[index];
    if (from === undefined || to === undefined) continue;
    least = Math.min(least, distanceToLine({ from, to }, place));
  }
  return least;
}
