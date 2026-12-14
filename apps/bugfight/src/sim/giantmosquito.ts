import {
  GIANT_MOSQUITO as BOSS,
  WATER_MOON,
  WRIGGLER,
  type GiantMosquitoGroup,
  type MosquitoAttack,
  type MosquitoPhase,
} from "../content/giantmosquito.ts";
import {
  entryStart,
  flinch,
  followHit,
  isEntering,
  isShielded,
  newBossParts,
  nextPhase,
  roar,
} from "./boss.ts";
import { clamp, smooth } from "./curves.ts";
import { pushDrop } from "./drops.ts";
import { setState, ticksOf, type Circle, type Point } from "./enemy-helpers.ts";
import type { SimEvent } from "./events.ts";
import { FIELD, TICK_SECONDS } from "./field.ts";
import { moveOnWay } from "./floor-entrance.ts";
import { dropHelp, dropShower } from "./loot.ts";
import { fadeDoubles, layRaft, livingDoubles, raiseDoubles } from "./mosquito-brood.ts";
import {
  dancerAt,
  firstPlaces,
  nextStep,
  PLUNGE_SECONDS,
  rowOfMarks,
  slotX,
} from "./mosquito-mirror.ts";
import { moveRings, sing, songHurts, startSong } from "./mosquito-song.ts";
import {
  before,
  followSeven,
  freePads,
  marksHurt,
  moveMarks,
  movePads,
  padAt,
  pierce,
  pushMark,
  seamOf,
  strikeWay,
  ticksLeft,
} from "./mosquito-stabs.ts";
import { random } from "./random.ts";
import { PLAYER_HIT_RADIUS, type Drop, type Enemy, type GameState } from "./state.ts";
import type { GiantMosquito } from "./state.ts";

/**
 * The giant mosquito, the boss of chapter 4: the vampire of the pond. Her entrance as a mirror image, her attacks and her
 * five phases. See `GIANT_MOSQUITO` in `content/giantmosquito.ts`. The marks of her needle and the leaves are in
 * `mosquito-stabs.ts`, the rings of her whine in `mosquito-song.ts`, her dance in the mist in `mosquito-mirror.ts`, her
 * children and her doubles in `mosquito-brood.ts`.
 */

/** Adds the giant mosquito of a boss fight to the list. She waits. */
export function addGiantMosquito(group: GiantMosquitoGroup, enemies: Enemy[]): void {
  const start = entryStart(BOSS);
  enemies.push({
    kind: "giantmosquito",
    id: enemies.length + 1,
    x: 0,
    y: start,
    prevX: 0,
    prevY: start,
    hitPoints: BOSS.hitPoints,
    state: "waiting",
    stateTicks: 0,
    delayTicks: 0,
    gasTicks: 0,
    attackTicks: 0,
    attacks: 0,
    fired: 0,
    fromX: 0,
    fromY: 0,
    toX: 0,
    toY: 0,
    up: 0,
    aimX: 0,
    aimY: -1,
    swayTicks: 0,
    marks: [],
    pads: [],
    padTicks: 0,
    padCount: 0,
    markX: 0,
    markY: 0,
    rings: [],
    toneTicks: 0,
    gapX: 0,
    homeY: group.top,
    place: { slot: 0, from: 0, bow: 1 },
    found: 0,
    belly: 0,
    healed: 0,
    spill: 0,
    stolen: 0,
    ...newBossParts(BOSS.hitPoints),
    phase: 1,
  });
}

/** The rules of her phase now. */
function phaseOf(boss: GiantMosquito): MosquitoPhase {
  return BOSS.phases[boss.phase];
}

/** True while only her mirror image is there: no weapon finds her. */
export function isOnlyImage(boss: GiantMosquito): boolean {
  return isEntering(boss);
}

/** True while nothing can hurt her: in her entrance, in her cries, and while she becomes four in the mist. */
export function isMosquitoUntouchable(boss: GiantMosquito): boolean {
  return isShielded(boss) || boss.state === "descending" || boss.state === "misting";
}

/** True while her body does not hurt Seven: she flies high over the water, or she is out of breath. */
export function isMosquitoHarmless(boss: GiantMosquito): boolean {
  return HIGH_STATES.includes(boss.state) || isMosquitoUntouchable(boss);
}

/** Her states in which she flies high over the water, or is out of breath. */
const HIGH_STATES: readonly GiantMosquito["state"][] = [
  "returning",
  "threading",
  "sewing",
  "panting",
];

/** Her weak moments. */
const OPEN_STATES: readonly GiantMosquito["state"][] = ["stuck", "dizzy", "spilling", "panting"];

/** True in her weak moments. */
export function isMosquitoOpen(boss: GiantMosquito): boolean {
  return OPEN_STATES.includes(boss.state);
}

/** From this part on, her belly glows: it is a bigger and softer target. */
const GLOW_FROM = 0.15;

/** The part of the damage of a hit that she takes. */
export function giantMosquitoDamage(boss: GiantMosquito, damage: number): number {
  if (isMosquitoUntouchable(boss)) return 0;
  if (isMosquitoOpen(boss)) return damage * BOSS.openDamage;
  return damage * (boss.belly > GLOW_FROM ? BOSS.fullDamage : BOSS.closedDamage);
}

/** The radius in which the shots hit her: larger with a full belly. */
export function giantMosquitoTarget(boss: GiantMosquito): number {
  return BOSS.radius + (BOSS.fullRadius - BOSS.radius) * boss.belly;
}

/** The length of her cry now, or null: her cry at her entrance and her cry of rage at a new phase. */
export function giantMosquitoCry(boss: GiantMosquito): number | null {
  if (boss.state === "roaring") return BOSS.roarSeconds;
  return boss.state === "raging" ? BOSS.rageSeconds : null;
}

/** Her back part hurts Seven too. */
export function giantMosquitoParts(boss: GiantMosquito): Circle[] {
  const { tail, tailRadius } = BOSS.parts;
  return [{ x: boss.x - boss.aimX * tail, y: boss.y - boss.aimY * tail, radius: tailRadius }];
}

/** The distance that the bot keeps from her middle. */
export function giantMosquitoKeep(boss: GiantMosquito): number | null {
  return isMosquitoHarmless(boss) ? null : BOSS.hover.keep;
}

/** How dark the pond is now (0 to 1): the gloom of the view. */
export function pondGloom(boss: GiantMosquito): number {
  if (isEntering(boss)) return BOSS.gloom[1];
  const now = BOSS.gloom[boss.phase];
  if (boss.state !== "raging" || boss.phase === 1) return now;
  const was = { 2: BOSS.gloom[1], 3: BOSS.gloom[2], 4: BOSS.gloom[3], 5: BOSS.gloom[4] }[
    boss.phase
  ];
  return was + (now - was) * Math.min(boss.stateTicks / ticksOf(BOSS.rageSeconds), 1);
}

/** The times of her entrance: short in a new try after a death. */
function entranceOf(state: GameState) {
  return state.round.again ? BOSS.entrance.again : BOSS.entrance;
}

/** Her mirror image: its middle, the way of its head (a unit vector), and how strong it is (0 to 1). */
export type MirrorImage = Point & { aimX: number; aimY: number; part: number };

/** Her mirror image lies this far under her, when she hovers. At a stab, she is nearly at the water. */
const IMAGE = { high: 165, near: 72, low: 45 };

/** The way of her mirror image in the entrance, before she is there: through the moon, and back into it. */
const GLIDE_WAY = [
  { x: -980, y: 230 },
  { x: -440, y: 120 },
  { x: -70, y: 10 },
  { x: 270, y: -80 },
  { x: 470, y: 20 },
  { x: 260, y: 130 },
  { x: WATER_MOON.x, y: WATER_MOON.y },
] as const;

/** A point on the soft curve through the points of `GLIDE_WAY`, from 0 to 1. */
function onGlide(part: number): Point {
  const last = GLIDE_WAY.length - 1;
  const at = clamp(part, 0, 1) * last;
  const index = Math.min(Math.floor(at), last - 1);
  const t = at - index;
  const point = (number: number) => GLIDE_WAY[clamp(number, 0, last)] ?? GLIDE_WAY[0];
  const [a, b, c, d] = [point(index - 1), point(index), point(index + 1), point(index + 2)];
  const curve = (p: number, q: number, r: number, s: number) =>
    0.5 *
    (2 * q + (r - p) * t + (2 * p - 5 * q + 4 * r - s) * t * t + (3 * (q - r) + s - p) * t ** 3);
  return { x: curve(a.x, b.x, c.x, d.x), y: curve(a.y, b.y, c.y, d.y) };
}

/**
 * Her mirror image on the black water, or null before it comes. In her entrance, it is there before her. In a duet, it
 * glides to the other side and sings the second voice. The doubles have none: that is how Seven finds the real one.
 */
export function mirrorOf(state: GameState, boss: GiantMosquito): MirrorImage | null {
  if (boss.state === "waiting") return null;
  if (boss.state === "entering") {
    const { stillSeconds, glideSeconds } = entranceOf(state);
    const part = (boss.stateTicks * TICK_SECONDS - stillSeconds) / glideSeconds;
    if (part <= 0) return null;
    // Slower at the end: it comes to rest in the moon.
    const way = part >= 1 ? 1 : 1 - (1 - part) ** 1.35;
    const at = onGlide(way);
    const next = onGlide(way + 0.02);
    const length = Math.hypot(next.x - at.x, next.y - at.y);
    const slow = smooth((way - 0.8) / 0.2);
    const aimX = length < 0.001 ? 0 : ((next.x - at.x) / length) * (1 - slow);
    const aimY = (length < 0.001 ? 0 : ((next.y - at.y) / length) * (1 - slow)) - slow;
    const size = Math.max(Math.hypot(aimX, aimY), 0.001);
    return { ...at, aimX: aimX / size, aimY: aimY / size, part: Math.min(part * 4, 1) };
  }
  const { aimX, aimY } = boss;
  if ((boss.state === "breathing" || boss.state === "singing") && phaseOf(boss).duet)
    return { x: -boss.x, y: boss.y, aimX: -aimX, aimY, part: 1 };
  return { x: boss.x, y: boss.y - imageDepth(boss), aimX, aimY, part: 1 };
}

/** How far her mirror image is from her: she is near the water at a stab, in a weak moment, and while she drinks. */
function imageDepth(boss: GiantMosquito): number {
  if (boss.state === "descending") return IMAGE.high + (1 - boss.up) * 60;
  if (LOW_STATES.includes(boss.state)) return IMAGE.low;
  return NEAR_STATES.includes(boss.state) ? IMAGE.near : IMAGE.high;
}

/** Her states in which she is at the water, and in which she is near it. */
const LOW_STATES: readonly GiantMosquito["state"][] = [
  "striking",
  "thrusting",
  "stuck",
  "spilling",
  "dizzy",
  "sewing",
];
const NEAR_STATES: readonly GiantMosquito["state"][] = ["gliding", "sinking", "drinking"];

/** The farthest that she hovers to the side. */
const SIDE = FIELD.width / 2 - BOSS.hover.edge;

/** True when the time of the state is over: `seconds` after its start. */
function after(boss: GiantMosquito, seconds: number): boolean {
  return boss.stateTicks >= ticksOf(seconds);
}

/** She turns her head to a way (a unit vector), a part of the turn in each tick. */
function turnTo(boss: GiantMosquito, way: Point, share = 0.08): void {
  const x = boss.aimX + (way.x - boss.aimX) * share;
  const y = boss.aimY + (way.y - boss.aimY) * share;
  const length = Math.max(Math.hypot(x, y), 0.001);
  boss.aimX = x / length;
  boss.aimY = y / length;
}

const DOWN = { x: 0, y: -1 };

/** The way from her to Seven, at most `turn` to the side of straight down. */
function toSeven(state: GameState, boss: GiantMosquito): Point {
  const { player } = state;
  const { turn } = BOSS.hover;
  const angle = clamp(Math.atan2(player.x - boss.x, Math.max(boss.y - player.y, 1)), -turn, turn);
  return { x: Math.sin(angle), y: -Math.cos(angle) };
}

/** She floats over Seven for one tick: to his column on her line. Her long legs swing, and she sways. */
function hover(state: GameState, boss: GiantMosquito, speedPart = 1): void {
  const { speed, sway, swayPerSecond } = BOSS.hover;
  const step = speed * speedPart * TICK_SECONDS;
  boss.swayTicks += 1;
  const turn = boss.swayTicks * TICK_SECONDS * swayPerSecond * 2 * Math.PI;
  boss.x += clamp(clamp(state.player.x, -SIDE, SIDE) - boss.x, -step, step);
  boss.x += Math.cos(turn) * sway * swayPerSecond * 2 * Math.PI * TICK_SECONDS;
  boss.y += clamp(boss.homeY + Math.sin(turn * 2) * sway * 0.5 - boss.y, -step, step);
  turnTo(boss, toSeven(state, boss));
}

/** She hovers: her next attack comes after `seconds`. With light in her belly she is strong: it comes sooner. */
function startHover(boss: GiantMosquito, seconds: number): void {
  setState(boss, "hovering");
  boss.attackTicks = ticksOf(seconds * (boss.belly > GLOW_FROM ? 0.6 : 1));
}

/** Her way from her place now to a point. */
function setWay(boss: GiantMosquito, toX: number, toY: number): void {
  boss.fromX = boss.x;
  boss.fromY = boss.y;
  boss.toX = toX;
  boss.toY = toY;
}

/** She flies to a place: fast when it is far, softly when it is near. */
function flyTo(boss: GiantMosquito, { x, y }: Point): void {
  const dx = (x - boss.x) * 0.055;
  const dy = (y - boss.y) * 0.055;
  const most = 1100 * TICK_SECONDS;
  const part = Math.min(most / Math.max(Math.hypot(dx, dy), 0.001), 1);
  boss.x += dx * part;
  boss.y += dy * part;
}

/** The mark of her next stab: it starts at the last one, or at Seven. */
function startStab(state: GameState, boss: GiantMosquito, events: SimEvent[]): void {
  const from = boss.fired === 0 ? state.player : { x: boss.markX, y: boss.markY };
  const { rhythm } = phaseOf(boss);
  pushMark(boss, from, rhythm[boss.fired] ?? 1, "stab");
  setState(boss, "aiming");
  events.push({ type: "giant-mosquito-aim", x: from.x, y: from.y });
}

/** The mark of the stab that she aims or strikes now: the last one. */
const ownMark = (boss: GiantMosquito) => boss.marks.findLast(({ kind }) => kind === "stab");

/** Her stab: she hovers over the mark that follows Seven. In the last moment, she plunges. */
function aimStab(state: GameState, boss: GiantMosquito, events: SimEvent[]): void {
  const mark = ownMark(boss);
  if (mark === undefined) return;
  const { lockSeconds, above, highest, reach } = BOSS.stab;
  const left = ticksLeft(mark);
  if (left > ticksOf(lockSeconds)) followSeven(mark, state.player);
  const way = strikeWay(mark);
  const plunge = ticksOf(PLUNGE_SECONDS);
  turnTo(boss, way, 0.16);
  if (left > plunge) {
    const place = before(mark, way, above);
    flyTo(boss, { x: place.x, y: Math.min(place.y, highest) });
    return;
  }
  const end = before(mark, way, reach);
  if (left === plunge) setWay(boss, end.x, end.y);
  const part = clamp(1 - left / plunge, 0, 1);
  boss.x = boss.fromX + (boss.toX - boss.fromX) * part;
  boss.y = boss.fromY + (boss.toY - boss.fromY) * part;
  if (left > 0) return;
  boss.aimX = way.x;
  boss.aimY = way.y;
  boss.markX = mark.x;
  boss.markY = mark.y;
  const pad = padAt(boss, mark);
  if (pad === undefined) {
    setState(boss, "striking");
    return;
  }
  pierce(pad, mark);
  setState(boss, "stuck");
  events.push({ type: "giant-mosquito-stuck", x: mark.x, y: mark.y });
}

/** The end of a stab: the next one of the rhythm, or she flies back to her line. */
function afterStab(state: GameState, boss: GiantMosquito, events: SimEvent[]): void {
  const { strikeSeconds, restSeconds } = BOSS.stab;
  const last = boss.fired + 1 >= phaseOf(boss).rhythm.length;
  if (!after(boss, strikeSeconds + (last ? restSeconds : 0))) return;
  boss.fired += 1;
  if (last) flyBack(boss);
  else startStab(state, boss, events);
}

/** She flies back to her line. */
function flyBack(boss: GiantMosquito): void {
  setWay(boss, clamp(boss.x * 0.7, -SIDE, SIDE), boss.homeY);
  setState(boss, "returning");
}

/** The seconds in which her six needles open now: less for the next volleys. */
export function openTime(boss: GiantMosquito): number {
  return boss.fired === 0 ? BOSS.needles.openSeconds : BOSS.needles.nextSeconds;
}

/** The places of her six needles while they are open, and the place to which they all point. */
export function openNeedles(boss: GiantMosquito): { from: Point[]; to: Point } {
  const { count, arc, spread } = BOSS.needles;
  const to = { x: boss.markX, y: boss.markY };
  const gap = spread / (count - 1);
  const middle =
    Math.atan2(to.y - boss.y, to.x - boss.x) +
    (boss.fired % 2 === 0 ? 0 : gap / 3) * (boss.fired % 4 === 1 ? 1 : -1);
  const from = Array.from({ length: count }, (_, index) => {
    const angle = middle - spread / 2 + index * gap;
    return { x: boss.x + Math.cos(angle) * arc, y: boss.y + Math.sin(angle) * arc };
  });
  return { from, to };
}

/** Her six needles fly. */
function shootNeedles(state: GameState, boss: GiantMosquito, events: SimEvent[]): void {
  const { speed, radius } = BOSS.needles;
  const { from, to } = openNeedles(boss);
  for (const { x, y } of from) {
    const far = Math.max(Math.hypot(to.x - x, to.y - y), 1);
    state.drops.push({
      x,
      y,
      prevX: x,
      prevY: y,
      speedX: ((to.x - x) / far) * speed,
      speedY: ((to.y - y) / far) * speed,
      radius,
      look: "needle",
    });
  }
  boss.fired += 1;
  setState(boss, "shooting");
  events.push({ type: "giant-mosquito-needles", x: boss.x, y: boss.y });
}

/** A lane of one of her legs on the water: its start, its end, and the ticks after which it slaps. */
export type LegLane = { from: Point; to: Point; after: number };

/** The lanes of her six legs: a fan around the place to which she looks. Each next fan is turned by half a gap. */
export function legLanes(boss: GiantMosquito): LegLane[] {
  const { count, spread, from, length, stepSeconds } = BOSS.legs;
  const gap = spread / (count - 1);
  const middle = Math.atan2(boss.aimY, boss.aimX) + (boss.fired % 2 === 0 ? gap / 2 : 0);
  return Array.from({ length: count }, (_, index) => {
    const angle = middle - spread / 2 + index * gap;
    const at = (far: number) => ({
      x: boss.x + Math.cos(angle) * far,
      y: boss.y + Math.sin(angle) * far,
    });
    // One fan runs from the left to the right, the next one back.
    const order = boss.fired % 2 === 0 ? index : count - 1 - index;
    return { from: at(from), to: at(from + length), after: ticksOf(order * stepSeconds) };
  });
}

/** The distance of a point from the line between two points. */
export function fromLine(point: Point, from: Point, to: Point): number {
  const dx = to.x - from.x;
  const dy = to.y - from.y;
  const part = ((point.x - from.x) * dx + (point.y - from.y) * dy) / (dx * dx + dy * dy);
  const near = clamp(part, 0, 1);
  return Math.hypot(point.x - from.x - dx * near, point.y - from.y - dy * near);
}

/** True if this leg slaps on the water now. */
export function isSlapping(boss: GiantMosquito, lane: LegLane): boolean {
  const ticks = boss.stateTicks - lane.after;
  return boss.state === "slapping" && ticks >= 0 && ticks < ticksOf(BOSS.legs.slapSeconds);
}

function legsHurt(boss: GiantMosquito, player: Point): boolean {
  if (boss.state !== "slapping") return false;
  const keep = BOSS.legs.half + PLAYER_HIT_RADIUS * 0.8;
  return legLanes(boss).some(
    (lane) => isSlapping(boss, lane) && fromLine(player, lane.from, lane.to) < keep,
  );
}

/** The rings that a leg leaves on the water: at these parts of its length. */
const SLAP_RINGS = [0.3, 0.62, 0.94];

/** Her legs slap on the water, one after the other. Returns true at the end. */
function slap(boss: GiantMosquito, events: SimEvent[]): boolean {
  for (const { from, to, after: start } of legLanes(boss)) {
    if (boss.stateTicks !== Math.max(start, 1)) continue;
    events.push({ type: "giant-mosquito-slap", x: from.x, y: from.y, toX: to.x, toY: to.y });
    for (const part of SLAP_RINGS)
      events.push({
        type: "water-ring",
        x: from.x + (to.x - from.x) * part,
        y: from.y + (to.y - from.y) * part,
        size: 0.8,
      });
  }
  const { count, stepSeconds, slapSeconds } = BOSS.legs;
  return after(boss, count * stepSeconds + slapSeconds);
}

/** She glides over the water and lays her rafts. Returns true on the other side. */
function glide(state: GameState, boss: GiantMosquito, events: SimEvent[]): boolean {
  const { glideSeconds, reach, low, dip } = BOSS.glide;
  const { rafts } = phaseOf(boss);
  const part = Math.min((boss.stateTicks * TICK_SECONDS) / glideSeconds, 1);
  boss.x = boss.markX * reach * (2 * smooth(part) - 1);
  boss.y = low - Math.sin(part * Math.PI) * dip;
  turnTo(boss, { x: boss.markX * 0.5, y: -0.87 });
  while (boss.fired < rafts && smooth(part) >= (boss.fired + 0.5) / rafts) {
    layRaft(state, { x: boss.x - boss.aimX * 110, y: boss.y - boss.aimY * 60 }, events);
    boss.fired += 1;
  }
  return part >= 1;
}

/** A tone after the other. Returns true after the last one. */
function singOn(state: GameState, boss: GiantMosquito, events: SimEvent[]): boolean {
  const { melody, duet } = phaseOf(boss);
  boss.toneTicks -= 1;
  if (boss.toneTicks > 0) return false;
  const pitch = melody[boss.fired];
  if (pitch === undefined) return true;
  // In a duet, her mirror image sings each second tone.
  const echo = duet && boss.fired % 2 === 1;
  sing(state, boss, { x: echo ? -boss.x : boss.x, y: boss.y }, pitch, echo, events);
  boss.fired += 1;
  boss.toneTicks = ticksOf(BOSS.whine.beatSeconds[pitch]);
  return false;
}

/** The mist rose: she stands in her place of the row, and her doubles in the others. */
function startDance(state: GameState, boss: GiantMosquito, events: SimEvent[]): void {
  const others = firstPlaces().filter(({ slot }) => slot !== boss.place.slot);
  raiseDoubles(state, boss, others);
  boss.found = 0;
  boss.fired = 0;
  setState(boss, "dancing");
  events.push({ type: "giant-mosquito-swap", x: boss.x, y: boss.y });
}

/** The marks of all four show: they come down on them at the same time. */
function startPose(state: GameState, boss: GiantMosquito, events: SimEvent[]): void {
  const { aimSeconds, nextAimSeconds } = BOSS.mirror;
  const row = rowOfMarks(state.player);
  boss.marks = [];
  for (const { slot } of [boss.place, ...livingDoubles(state).map(({ place }) => place)]) {
    const at = row[slot];
    if (at !== undefined)
      pushMark(boss, at, boss.fired === 0 ? aimSeconds : nextAimSeconds, "dance", slot);
  }
  setState(boss, "posing");
  events.push({ type: "giant-mosquito-aim", x: state.player.x, y: state.player.y });
}

/** The dance, the marks and the stabs of the four in one tick. */
function dance(state: GameState, boss: GiantMosquito, events: SimEvent[]): void {
  const { swaps, swapSeconds, stabs, restSeconds } = BOSS.mirror;
  dancerAt(boss, boss);
  if (boss.state === "dancing") {
    if (!after(boss, swapSeconds)) return;
    if (boss.fired >= swaps) {
      boss.fired = 0;
      startPose(state, boss, events);
      return;
    }
    boss.fired += 1;
    nextStep(state, [boss.place, ...livingDoubles(state).map(({ place }) => place)]);
    setState(boss, "dancing");
    events.push({ type: "giant-mosquito-swap", x: boss.x, y: boss.y });
    return;
  }
  if (boss.state === "posing") {
    if (boss.marks.every((mark) => ticksLeft(mark) <= 0)) setState(boss, "thrusting");
    return;
  }
  if (!after(boss, BOSS.stab.strikeSeconds + restSeconds)) return;
  boss.fired += 1;
  if (boss.fired < stabs) {
    startPose(state, boss, events);
    return;
  }
  fadeDoubles(state);
  flyBack(boss);
}

/** She drinks the light of the moon: her belly fills, and it heals her. The moon swings at each sip. */
function drink(state: GameState, boss: GiantMosquito, events: SimEvent[]): boolean {
  const { drinkSeconds, heal, sips } = BOSS.drink;
  const ticks = ticksOf(drinkSeconds);
  boss.belly = Math.min(boss.belly + 1 / ticks, 1);
  const most = BOSS.hitPoints * phaseOf(boss).from;
  const healed = Math.min((BOSS.hitPoints * heal) / ticks, Math.max(most - boss.hitPoints, 0));
  boss.hitPoints += healed;
  boss.healed += healed;
  if (boss.fired < sips && boss.stateTicks >= (boss.fired + 0.5) * (ticks / sips)) {
    sing(state, boss, WATER_MOON, "low", true, events);
    boss.fired += 1;
    events.push({ type: "giant-mosquito-sip", x: WATER_MOON.x, y: WATER_MOON.y });
  }
  return boss.stateTicks >= ticks;
}

/** The light in her belly and the counter of the hits on it run out. */
function digest(boss: GiantMosquito): void {
  const { digestSeconds, spill, forgetSeconds } = BOSS.drink;
  if (boss.state !== "drinking" && !isMosquitoUntouchable(boss))
    boss.belly = Math.max(boss.belly - 1 / ticksOf(digestSeconds), 0);
  if (boss.belly <= 0) boss.healed = 0;
  boss.spill = Math.max(boss.spill - (BOSS.hitPoints * spill) / ticksOf(forgetSeconds), 0);
}

/** She loses all that she drank: also a spot that she stole from Seven. */
function spillAll(state: GameState, boss: GiantMosquito, events: SimEvent[]): void {
  boss.hitPoints = Math.max(boss.hitPoints - boss.healed, 1);
  boss.belly = 0;
  boss.healed = 0;
  boss.spill = 0;
  if (boss.stolen > 0) {
    boss.stolen -= 1;
    pushDrop(state, "spot", clamp(boss.x, -SIDE, SIDE), Math.min(boss.y, 250));
  }
  setState(boss, "spilling");
  events.push({ type: "giant-mosquito-spill", x: boss.x, y: boss.y });
}

/** The marks of the next pattern of her seams show, and she flies to the first one. */
function startSeam(state: GameState, boss: GiantMosquito, events: SimEvent[]): void {
  const stitches = seamOf(state.player, boss.fired % 2 === 1);
  const { showSeconds } = BOSS.seams;
  for (const stitch of stitches) pushMark(boss, stitch, showSeconds + stitch.after, "stitch");
  const first = stitches[0] ?? state.player;
  const start = before(first, DOWN, BOSS.stab.reach);
  setWay(boss, start.x, start.y);
  setState(boss, "threading");
  events.push({ type: "giant-mosquito-thread", x: first.x, y: first.y });
}

/** She sews from mark to mark. Returns true after the last one. */
function sew(boss: GiantMosquito): boolean {
  const next = boss.marks.find((mark) => mark.kind === "stitch" && ticksLeft(mark) > 0);
  if (next === undefined) return true;
  const over = before(next, DOWN, BOSS.stab.reach);
  const left = ticksLeft(next);
  boss.x += (over.x - boss.x) / left;
  boss.y += (over.y - boss.y) / left;
  return false;
}

/** True if she can start this attack now. */
function canDo(state: GameState, boss: GiantMosquito, next: MosquitoAttack): boolean {
  if (next === "drink") return boss.belly < 0.3;
  if (next !== "rafts") return true;
  const brood = state.enemies.filter(({ kind }) => kind === "wriggler" || kind === "hatchling");
  return !state.enemies.some(({ kind }) => kind === "eggraft") && brood.length < WRIGGLER.most / 2;
}

/** Her next attack in the order of her phase. */
function nextAttack(state: GameState, boss: GiantMosquito): MosquitoAttack {
  const { attacks } = phaseOf(boss);
  const order = attacks.map((_, index) => attacks[(boss.attacks + index) % attacks.length]);
  const index = order.findIndex((next) => next !== undefined && canDo(state, boss, next));
  boss.attacks += index + 1;
  return order[index] ?? "sting";
}

/** She starts her next attack. */
function attack(state: GameState, boss: GiantMosquito, events: SimEvent[]): void {
  const { player } = state;
  const at = { x: boss.x, y: boss.y };
  boss.fired = 0;
  switch (nextAttack(state, boss)) {
    case "sting":
      startStab(state, boss, events);
      return;
    case "needles":
      setState(boss, "opening");
      events.push({ type: "giant-mosquito-open", ...at });
      return;
    case "rafts":
      // From the side that is far from Seven: he sees her come.
      boss.markX = player.x > 0 ? 1 : -1;
      setWay(boss, -boss.markX * BOSS.glide.reach, BOSS.glide.low);
      setState(boss, "gathering");
      return;
    case "legs":
      setState(boss, "raising");
      events.push({ type: "giant-mosquito-raise", ...at });
      return;
    case "whine":
      startSong(state, boss);
      setWay(
        boss,
        phaseOf(boss).duet ? (boss.x > 0 ? 1 : -1) * BOSS.whine.side : clamp(player.x, -SIDE, SIDE),
        boss.homeY,
      );
      setState(boss, "breathing");
      events.push({ type: "giant-mosquito-breathe", ...at });
      return;
    case "mirror": {
      const slot = Math.floor(random(state) * BOSS.mirror.count);
      boss.marks = [];
      boss.place = { slot, from: slot, bow: 1 };
      setWay(boss, slotX(slot), boss.homeY);
      setState(boss, "misting");
      events.push({ type: "giant-mosquito-mist", ...at });
      return;
    }
    case "drink":
      startSong(state, boss);
      boss.healed = 0;
      boss.spill = 0;
      setWay(boss, WATER_MOON.x, WATER_MOON.y + BOSS.stab.reach);
      setState(boss, "sinking");
      events.push({ type: "giant-mosquito-drink", ...at });
      return;
    case "seams":
      startSeam(state, boss, events);
      return;
  }
}

/** Her entrance in one tick: the moon alone, her mirror image, and then she comes down out of the dark. */
function enterPond(state: GameState, boss: GiantMosquito, events: SimEvent[]): void {
  const { stillSeconds, glideSeconds, waitSeconds, downSeconds } = entranceOf(state);
  if (boss.state === "waiting") {
    setState(boss, "entering");
    return;
  }
  if (boss.state === "entering") {
    if (boss.stateTicks === ticksOf(stillSeconds))
      events.push({ type: "giant-mosquito-image", x: 0, y: 0 });
    if (!after(boss, stillSeconds + glideSeconds + waitSeconds)) return;
    boss.x = 0;
    boss.y = boss.homeY + 150;
    boss.prevX = boss.x;
    boss.prevY = boss.y;
    setWay(boss, 0, boss.homeY);
    setState(boss, "descending");
    events.push({ type: "giant-mosquito-descend", x: boss.x, y: boss.y });
    return;
  }
  boss.up = moveOnWay(boss, downSeconds);
  if (boss.up >= 1) roar(boss, events);
}

/** The part of her cry of rage in which she flies back to her line. */
const SLIDE_SECONDS = 0.7;
/** In her weak moment after her seams, she comes back to this height in this time. */
const PANT = { y: 130, seconds: 0.45 };

/** Moves the giant mosquito for one tick. */
export function moveGiantMosquito(
  state: GameState,
  boss: GiantMosquito,
  _group: GiantMosquitoGroup,
  events: SimEvent[],
): void {
  followHit(boss);
  const { hoverSeconds, overlapSeconds, pads, volleys, slaps } = phaseOf(boss);
  moveMarks(state, boss, events);
  moveRings(boss);
  digest(boss);
  if (!isEntering(boss) && boss.state !== "descending") movePads(state, boss, pads);
  switch (boss.state) {
    case "waiting":
    case "entering":
    case "descending":
      enterPond(state, boss, events);
      return;
    case "roaring":
      turnTo(boss, DOWN);
      if (after(boss, BOSS.roarSeconds)) startHover(boss, hoverSeconds);
      return;
    case "raging":
      moveOnWay(boss, SLIDE_SECONDS);
      turnTo(boss, DOWN);
      if (after(boss, BOSS.rageSeconds)) startHover(boss, hoverSeconds);
      return;
    case "hovering":
      hover(state, boss);
      boss.attackTicks -= 1;
      if (boss.attackTicks <= 0) attack(state, boss, events);
      return;
    case "aiming":
      aimStab(state, boss, events);
      return;
    case "striking":
      afterStab(state, boss, events);
      return;
    case "stuck":
      if (!after(boss, BOSS.stuckSeconds)) return;
      freePads(boss);
      flyBack(boss);
      events.push({ type: "giant-mosquito-free", x: boss.markX, y: boss.markY });
      return;
    case "returning":
      turnTo(boss, toSeven(state, boss));
      if (moveOnWay(boss, BOSS.stab.backSeconds) >= 1) startHover(boss, hoverSeconds);
      return;
    case "opening": {
      const seconds = openTime(boss);
      if (!after(boss, seconds - BOSS.needles.lockSeconds)) {
        hover(state, boss, 0.4);
        boss.markX = state.player.x;
        boss.markY = state.player.y;
      }
      if (after(boss, seconds)) shootNeedles(state, boss, events);
      return;
    }
    case "shooting":
      if (!after(boss, BOSS.needles.afterSeconds)) return;
      if (boss.fired < volleys) {
        setState(boss, "opening");
        events.push({ type: "giant-mosquito-open", x: boss.x, y: boss.y });
      } else startHover(boss, hoverSeconds);
      return;
    case "gathering":
      turnTo(boss, DOWN);
      if (moveOnWay(boss, BOSS.glide.startSeconds) < 1) return;
      setState(boss, "gliding");
      events.push({ type: "giant-mosquito-glide", x: boss.x, y: boss.y });
      return;
    case "gliding":
      if (glide(state, boss, events)) startHover(boss, overlapSeconds);
      return;
    case "raising": {
      // The first moment of the first fan: she looks at Seven. Then the fan stands still.
      if (boss.fired === 0 && !after(boss, 0.2)) turnTo(boss, toSeven(state, boss), 0.2);
      const { raiseSeconds, nextSeconds } = BOSS.legs;
      if (after(boss, boss.fired === 0 ? raiseSeconds : nextSeconds)) setState(boss, "slapping");
      return;
    }
    case "slapping":
      if (!slap(boss, events)) return;
      boss.fired += 1;
      if (boss.fired >= slaps) {
        startHover(boss, hoverSeconds);
        return;
      }
      setState(boss, "raising");
      events.push({ type: "giant-mosquito-raise", x: boss.x, y: boss.y });
      return;
    case "breathing":
      turnTo(boss, DOWN);
      if (moveOnWay(boss, BOSS.whine.breathSeconds) >= 1) setState(boss, "singing");
      return;
    case "singing":
      if (singOn(state, boss, events)) startHover(boss, overlapSeconds);
      return;
    case "misting":
      turnTo(boss, DOWN);
      if (moveOnWay(boss, BOSS.mirror.mistSeconds) >= 1) startDance(state, boss, events);
      return;
    case "dancing":
    case "posing":
    case "thrusting":
      dance(state, boss, events);
      return;
    case "dizzy":
      if (after(boss, BOSS.mirror.foundSeconds)) startHover(boss, hoverSeconds);
      return;
    case "sinking":
      turnTo(boss, DOWN);
      if (moveOnWay(boss, BOSS.drink.sinkSeconds) >= 1) setState(boss, "drinking");
      return;
    case "drinking":
      if (drink(state, boss, events)) startHover(boss, overlapSeconds);
      return;
    case "spilling":
      if (after(boss, BOSS.drink.spillSeconds)) startHover(boss, hoverSeconds);
      return;
    case "threading":
      turnTo(boss, DOWN);
      if (moveOnWay(boss, BOSS.seams.showSeconds) >= 1) setState(boss, "sewing");
      return;
    case "sewing":
      if (!sew(boss)) return;
      boss.fired += 1;
      if (boss.fired < BOSS.seams.patterns) {
        startSeam(state, boss, events);
        return;
      }
      setWay(boss, clamp(boss.x * 0.5, -SIDE, SIDE), PANT.y);
      setState(boss, "panting");
      events.push({ type: "giant-mosquito-tired", x: boss.x, y: boss.y });
      return;
    case "panting":
      moveOnWay(boss, PANT.seconds);
      turnTo(boss, toSeven(state, boss));
      if (after(boss, BOSS.seams.tiredSeconds + PANT.seconds)) startHover(boss, hoverSeconds);
      return;
  }
}

/** True while she hides among her doubles: the hits on her count. */
const isAmongDoubles = (boss: GiantMosquito) =>
  boss.state === "dancing" || boss.state === "posing" || boss.state === "thrusting";

/**
 * After a hit: she flinches. Enough hits among her doubles find her, and enough hits on her full belly make her spill. A new
 * phase starts with a cry of rage: it ends her attack. With some phases, a drop falls for Seven.
 */
export function hurtGiantMosquito(
  state: GameState,
  boss: GiantMosquito,
  hitPoints: number,
  events: SimEvent[],
): void {
  flinch(boss, hitPoints, isMosquitoOpen(boss));
  const lost = Math.max(hitPoints - boss.hitPoints, 0);
  if (nextPhase(boss, events)) {
    boss.attacks = 0;
    boss.fired = 0;
    boss.marks = [];
    boss.rings = [];
    boss.healed = 0;
    fadeDoubles(state);
    freePads(boss);
    setWay(boss, clamp(boss.x, -SIDE, SIDE), boss.homeY);
    if (BOSS.helpPhases.includes(boss.phase)) dropHelp(state, boss.x, boss.y);
    return;
  }
  if (boss.hitPoints <= 0 || lost === 0) return;
  if (isAmongDoubles(boss)) {
    boss.found += lost;
    if (boss.found < BOSS.hitPoints * BOSS.mirror.find) return;
    boss.marks = boss.marks.filter((mark) => ticksLeft(mark) <= 0);
    fadeDoubles(state);
    setState(boss, "dizzy");
    events.push({ type: "giant-mosquito-found", x: boss.x, y: boss.y });
    return;
  }
  if (boss.belly <= GLOW_FROM) return;
  boss.spill += lost;
  const free = boss.state !== "sewing" && boss.state !== "threading";
  if (free && boss.spill >= BOSS.hitPoints * BOSS.drink.spill) spillAll(state, boss, events);
}

/** The giant mosquito in the fight, if she is there. */
export function giantMosquitoOf(state: GameState): GiantMosquito | undefined {
  return state.enemies.find((enemy): enemy is GiantMosquito => enemy.kind === "giantmosquito");
}

/** True if a stab of her needle, a ring of her whine or one of her legs hits Seven. */
export function mosquitoStrikes(state: GameState): boolean {
  const boss = giantMosquitoOf(state);
  if (boss === undefined) return false;
  const { player } = state;
  return marksHurt(boss, player) || songHurts(boss, player) || legsHurt(boss, player);
}

/** Seven lost a spot. If it was her needle, she keeps the spot: it shines in her belly, until she spills. */
export function needleStole(state: GameState, drop: Drop | undefined): void {
  const boss = giantMosquitoOf(state);
  if (boss === undefined) return;
  if (drop?.look === "needle" || marksHurt(boss, state.player))
    boss.stolen = Math.min(boss.stolen + 1, BOSS.mostStolen);
}

/** Her death: a shower of pollen. */
export function giantMosquitoDied(state: GameState, boss: GiantMosquito): void {
  // She can die over the top edge, while she sews.
  dropShower(state, clamp(boss.x, -SIDE, SIDE), Math.min(boss.y, 260), BOSS.lootClumps);
}
