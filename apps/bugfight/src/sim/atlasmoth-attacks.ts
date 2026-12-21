import { ATLAS_MOTH as BOSS } from "../content/atlasmoth.ts";
import { clamp, smooth } from "./curves.ts";
import {
  after,
  alongWing,
  atlasMothPhase,
  cobraHead,
  partOf,
  turnTo,
  wingCircles,
} from "./atlasmoth-body.ts";
import { pushFan } from "./dragonfly-body.ts";
import { setState, ticksOf, type Point } from "./enemy-helpers.ts";
import type { SimEvent } from "./events.ts";
import { FIELD, TICK_SECONDS } from "./field.ts";
import { moveOnWay } from "./floor-entrance.ts";
import { random } from "./random.ts";
import type { AtlasMoth, GameState, Lamp, Side } from "./state.ts";

/**
 * The attacks of the Atlas Moth (`atlasmoth.ts`): the gust, the snake heads, the scales, the threat display (phase 2) and
 * the spiral around a lamp (phase 3). Each attack returns true at its end: then the moth flies on its line again.
 */

/** Its way from its place now to a point, for `moveOnWay()`. */
export function setWay(boss: AtlasMoth, toX: number, toY: number): void {
  boss.fromX = boss.x;
  boss.fromY = boss.y;
  boss.toX = toX;
  boss.toY = toY;
}

/** It turns its head to the direction (`x`, `y`) at most `speed` radians per second. */
export function turnHead(boss: AtlasMoth, x: number, y: number, speed: number): void {
  const now = Math.atan2(boss.aimY, boss.aimX);
  const wanted = Math.atan2(y, x);
  const gap = Math.atan2(Math.sin(wanted - now), Math.cos(wanted - now));
  const angle = now + clamp(gap, -speed * TICK_SECONDS, speed * TICK_SECONDS);
  boss.aimX = Math.cos(angle);
  boss.aimY = Math.sin(angle);
}

/** The side of the field where Seven is, from the middle of the moth. */
export function sideOfSeven(state: GameState, boss: AtlasMoth): Side {
  return state.player.x >= boss.x ? 1 : -1;
}

/** A cloud of wing scales: a slow drop that sways and drifts in the wind (`driftScales()`). */
function pushScale(state: GameState, at: Point, speedX: number, speedY: number): void {
  const { radius } = BOSS.scales;
  state.drops.push({
    ...{ x: at.x, y: at.y, prevX: at.x, prevY: at.y },
    ...{ speedX, speedY, radius, look: "scale" },
  });
}

/** The scales sway as they fall, and the wind carries them. The other drops fly straight. */
export function driftScales(state: GameState, wind: number): void {
  const { sway, swaySeconds, slowest } = BOSS.scales;
  const { driftMost } = BOSS.gust;
  // A scale that falls at the slowest speed sways once in `swaySeconds`.
  const wave = (2 * Math.PI) / (slowest * swaySeconds);
  const swaySpeed = (2 * Math.PI * sway) / swaySeconds;
  const follow = Math.min(1.6 * TICK_SECONDS, 1);
  for (const drop of state.drops) {
    if (drop.look !== "scale") continue;
    const goal = swaySpeed * Math.sin(drop.y * wave + drop.x * 0.004) + wind * driftMost;
    drop.speedX += (goal - drop.speedX) * follow;
  }
}

/** The wind for one tick: it bends each stone of Seven aside. */
export function blowStones(state: GameState, wind: number): void {
  if (wind === 0) return;
  const push = wind * BOSS.gust.bend * TICK_SECONDS;
  for (const seed of state.seeds) seed.speedX += push;
}

/** It starts a gust: its wings go up, and the wind gathers at one side. */
export function startGust(boss: AtlasMoth, events: SimEvent[]): void {
  setState(boss, "lifting");
  boss.side = boss.nextWind;
  boss.nextWind = boss.nextWind === 1 ? -1 : 1;
  events.push({ type: "atlasmoth-lift", x: boss.x, y: boss.y });
}

/** One tick of the gust. Returns true at its end. */
function gust(state: GameState, boss: AtlasMoth, events: SimEvent[]): boolean {
  const { liftSeconds, beatSeconds, scales, apart, speed } = BOSS.gust;
  const { beats } = atlasMothPhase(boss);
  if (boss.state === "lifting") {
    if (after(boss, liftSeconds)) setState(boss, "beating");
    return false;
  }
  const beatTicks = ticksOf(beatSeconds);
  if (boss.stateTicks % beatTicks === 1 && boss.fired < beats) {
    // From phase 2, the wind turns after the half of the beats.
    if (boss.phase > 1 && boss.fired === Math.ceil(beats / 2)) boss.side = boss.side === 1 ? -1 : 1;
    boss.fired += 1;
    events.push({ type: "atlasmoth-beat", x: boss.x, y: boss.y, side: boss.side });
    // The scales of the beat: a fan down from under its body, then the wind takes them.
    const from = { x: boss.x, y: boss.y - BOSS.radius };
    pushFan(state, from, -Math.PI / 2, scales, apart, speed, BOSS.scales.radius, "scale");
  }
  // Each beat makes the wind stronger.
  const goal = boss.side * Math.min(0.55 + 0.15 * boss.fired, 1);
  boss.wind += clamp(goal - boss.wind, -3 * TICK_SECONDS, 3 * TICK_SECONDS);
  return boss.stateTicks >= beatTicks * beats + ticksOf(0.3);
}

/** It starts the attack of a snake head on a side. */
export function startCobra(boss: AtlasMoth, side: Side, events: SimEvent[], reflex = false): void {
  setState(boss, "rearing");
  boss.side = side;
  boss.reflex = reflex;
  boss.turn = 0;
  boss.aimX = 0;
  boss.aimY = -1;
  const head = alongWing(boss, BOSS.wings.fore, side, 1);
  events.push({ type: "atlasmoth-hiss", x: head.x, y: head.y });
}

/** One tick of a snake head. Returns true when the last head of the attack went back. */
function cobra(state: GameState, boss: AtlasMoth, events: SimEvent[]): boolean {
  const { lockSeconds, strikeSeconds, holdSeconds, backSeconds, nextSeconds, lunge, beyond } =
    BOSS.cobra;
  const { rearSeconds, cobras } = atlasMothPhase(boss);
  const { player } = state;
  if (boss.state === "rearing") {
    if (!after(boss, rearSeconds - lockSeconds)) {
      boss.markX = player.x;
      boss.markY = player.y;
    }
    if (!after(boss, rearSeconds)) return false;
    // The strike: the wing turns to the mark, and the moth lunges to it as far as the wing is too short.
    const root = alongWing(boss, BOSS.wings.fore, boss.side, 0);
    const mark = { x: boss.markX, y: boss.markY };
    const far = Math.hypot(mark.x - root.x, mark.y - root.y);
    const reach = clamp(far + beyond - BOSS.wings.fore.length, 0, lunge);
    const away =
      far < 1 ? { x: 0, y: -1 } : { x: (mark.x - root.x) / far, y: (mark.y - root.y) / far };
    boss.turn = turnTo(boss, boss.side, mark);
    setWay(boss, boss.x + away.x * reach, boss.y + away.y * reach);
    setState(boss, "striking");
    events.push({ type: "atlasmoth-strike", x: mark.x, y: mark.y });
    return false;
  }
  if (boss.state === "striking") {
    moveOnWay(boss, strikeSeconds);
    if (!after(boss, strikeSeconds)) return false;
    setState(boss, "recoiling");
    const head = cobraHead(boss, { side: boss.side, turn: boss.turn, rear: 1 });
    events.push({ type: "atlasmoth-snap", x: head.x, y: head.y });
    return false;
  }
  // It goes back to the place where it reared.
  if (boss.stateTicks === ticksOf(holdSeconds)) setWay(boss, boss.fromX, boss.fromY);
  if (after(boss, holdSeconds)) {
    const back = smooth(clamp((boss.stateTicks * TICK_SECONDS - holdSeconds) / backSeconds, 0, 1));
    boss.x = boss.fromX + (boss.toX - boss.fromX) * back;
    boss.y = boss.fromY + (boss.toY - boss.fromY) * back;
  }
  if (!after(boss, holdSeconds + backSeconds + nextSeconds)) return false;
  boss.fired += 1;
  if (boss.reflex || boss.fired >= cobras) return true;
  // The next head: the one on the side of Seven now.
  startCobra(boss, sideOfSeven(state, boss), events);
  return false;
}

/** It starts to shiver: its scales come off. */
export function startScales(boss: AtlasMoth, events: SimEvent[]): void {
  setState(boss, "shivering");
  events.push({ type: "atlasmoth-shiver", x: boss.x, y: boss.y });
}

/** One wave of clouds of scales: from random places on its wings. */
function shed(state: GameState, boss: AtlasMoth, count: number, events: SimEvent[]): void {
  const { slowest, fastest } = BOSS.scales;
  const wings = wingCircles(boss);
  for (let cloud = 0; cloud < count; cloud++) {
    const wing = wings[Math.floor(random(state) * wings.length)] ?? {
      x: boss.x,
      y: boss.y,
      radius: 0,
    };
    const angle = random(state) * 2 * Math.PI;
    const far = random(state) * wing.radius * 0.7;
    const at = { x: wing.x + Math.cos(angle) * far, y: wing.y + Math.sin(angle) * far };
    pushScale(state, at, 0, -(slowest + (fastest - slowest) * random(state)));
  }
  events.push({ type: "atlasmoth-shed", x: boss.x, y: boss.y });
}

/** One tick of the shiver. Returns true at its end. */
function shiver(state: GameState, boss: AtlasMoth, events: SimEvent[]): boolean {
  const { shiverSeconds, waveSeconds } = BOSS.scales;
  const { clouds } = atlasMothPhase(boss);
  const first = Math.ceil(clouds / 2);
  if (boss.stateTicks === ticksOf(shiverSeconds)) shed(state, boss, first, events);
  if (boss.stateTicks === ticksOf(shiverSeconds + waveSeconds))
    shed(state, boss, clouds - first, events);
  return after(boss, shiverSeconds + waveSeconds + 0.2);
}

/** It starts its threat display: it flies up, and its shadow follows Seven. */
export function startDisplay(state: GameState, boss: AtlasMoth): void {
  setState(boss, "shadowing");
  boss.markX = state.player.x;
  boss.markY = Math.max(state.player.y, BOSS.display.lowest);
  setWay(boss, boss.x, boss.y);
}

/** The moth flies this high over its shadow before it falls: it looks larger. */
export const HIGH_UP = 1.3;
/** On the floor, it looks this small. */
export const ON_FLOOR = 0.88;

/** One tick of the threat display. Returns true when it flew up again. */
function display(state: GameState, boss: AtlasMoth, events: SimEvent[]): boolean {
  const { shadowSeconds, lockSeconds, fallSeconds, ring, ringSpeed, displaySeconds } = BOSS.display;
  const { player } = state;
  if (boss.state === "shadowing") {
    if (!after(boss, shadowSeconds - lockSeconds)) {
      boss.markX = player.x;
      boss.markY = Math.max(player.y, BOSS.display.lowest);
    }
    // It flies up and over its shadow.
    const part = partOf(boss, shadowSeconds);
    boss.up = 1 + (HIGH_UP - 1) * smooth(part / 0.6);
    const follow = Math.min(4 * TICK_SECONDS, 1);
    boss.x += (boss.markX - boss.x) * follow * part;
    boss.y += (boss.markY + 40 - boss.y) * follow * part;
    if (!after(boss, shadowSeconds)) return false;
    setWay(boss, boss.markX, boss.markY);
    setState(boss, "falling");
    return false;
  }
  if (boss.state === "falling") {
    const part = moveOnWay(boss, fallSeconds);
    boss.up = HIGH_UP + (ON_FLOOR - HIGH_UP) * part * part;
    if (part < 1) return false;
    setState(boss, "displaying");
    events.push({ type: "atlasmoth-slam", x: boss.x, y: boss.y });
    for (let number = 0; number < ring; number++) {
      const angle = (number / ring) * 2 * Math.PI + 0.13;
      pushScale(state, boss, Math.cos(angle) * ringSpeed, Math.sin(angle) * ringSpeed * 0.8);
    }
    return false;
  }
  return after(boss, displaySeconds);
}

/** The lamp with this id, or undefined. */
export function lampOf(state: GameState, id: number): Lamp | undefined {
  return state.lamps.find((lamp) => lamp.id === id);
}

/** It starts its spiral around the lamp on the side of Seven. Without a lamp, it strikes with its snake heads. */
export function startSpiral(state: GameState, boss: AtlasMoth, events: SimEvent[]): void {
  const side = sideOfSeven(state, { ...boss, x: 0 });
  const lamp = state.lamps.find((each) => Math.sign(each.x) === side) ?? state.lamps.at(0);
  if (lamp === undefined) {
    startCobra(boss, sideOfSeven(state, boss), events);
    return;
  }
  setState(boss, "circling");
  boss.lamp = lamp.id;
  boss.angle = Math.atan2(boss.y - lamp.y, boss.x - lamp.x);
  boss.spiralFrom = Math.min(Math.hypot(boss.x - lamp.x, boss.y - lamp.y), BOSS.spiral.from);
  setWay(boss, boss.x, boss.y);
}

/** The place in the spiral around a lamp at the part `part`, and its direction of flight there. */
export function spiralAt(
  boss: AtlasMoth,
  lamp: Point,
  part: number,
): { at: Point; aimX: number; aimY: number } {
  const { turns, to } = BOSS.spiral;
  // It flies around the lamp to the middle of the field first: the side of the lamp is near the edge.
  const way = Math.sign(lamp.x) === 1 ? 1 : -1;
  const angle = boss.angle + way * part * turns * 2 * Math.PI;
  const far = boss.spiralFrom + (to - boss.spiralFrom) * smooth(part);
  return {
    at: { x: lamp.x + Math.cos(angle) * far, y: lamp.y + Math.sin(angle) * far },
    aimX: -Math.sin(angle) * way,
    aimY: Math.cos(angle) * way,
  };
}

/** One tick of the spiral and of the dive at its end. Returns true when it lay on the floor long enough. */
function spiral(state: GameState, boss: AtlasMoth, events: SimEvent[]): boolean {
  const { seconds, trailSeconds, aimSeconds, lockSeconds, diveSpeed, beyond, groundedSeconds } =
    BOSS.spiral;
  const { player } = state;
  if (boss.state === "circling") {
    const lamp = lampOf(state, boss.lamp);
    if (lamp === undefined) return true;
    const part = partOf(boss, seconds);
    const path = spiralAt(boss, lamp, part);
    // In its first moment, it comes from its line into the spiral.
    const into = smooth(part / 0.15);
    boss.x = boss.fromX + (path.at.x - boss.fromX) * into;
    boss.y = boss.fromY + (path.at.y - boss.fromY) * into;
    turnHead(boss, path.aimX, path.aimY, 9);
    if (boss.stateTicks % ticksOf(trailSeconds) === 0)
      pushScale(state, boss, 0, -BOSS.scales.slowest);
    if (part < 1) return false;
    setState(boss, "aiming");
    events.push({ type: "atlasmoth-aim", x: boss.x, y: boss.y });
    return false;
  }
  if (boss.state === "aiming") {
    if (!after(boss, aimSeconds - lockSeconds)) {
      boss.markX = player.x;
      boss.markY = player.y;
    }
    turnHead(boss, boss.markX - boss.x, boss.markY - boss.y, 8);
    if (!after(boss, aimSeconds)) return false;
    const far = Math.max(Math.hypot(boss.markX - boss.x, boss.markY - boss.y), 1);
    const end = diveEnd(boss, far + beyond);
    setWay(boss, end.x, end.y);
    setState(boss, "diving");
    events.push({ type: "atlasmoth-dive", x: boss.x, y: boss.y });
    return false;
  }
  if (boss.state === "diving") {
    const far = Math.hypot(boss.toX - boss.fromX, boss.toY - boss.fromY);
    const part = moveOnWay(boss, Math.max(far / diveSpeed, 0.15));
    if (part < 1) return false;
    setState(boss, "grounded");
    events.push({ type: "atlasmoth-crash", x: boss.x, y: boss.y });
    return false;
  }
  return after(boss, groundedSeconds);
}

/** The end of a dive: `far` along its aim, but in the field. */
function diveEnd(boss: AtlasMoth, far: number): Point {
  const dx =
    (boss.markX - boss.x) / Math.max(Math.hypot(boss.markX - boss.x, boss.markY - boss.y), 1);
  const dy =
    (boss.markY - boss.y) / Math.max(Math.hypot(boss.markX - boss.x, boss.markY - boss.y), 1);
  const side = FIELD.width / 2 - 90;
  const low = -FIELD.height / 2 + 70;
  return {
    x: clamp(boss.x + dx * far, -side, side),
    y: clamp(boss.y + dy * far, low, FIELD.height / 2 - 120),
  };
}

/** The states of the moth in an attack. */
export type AttackState = Extract<
  AtlasMoth["state"],
  | "lifting"
  | "beating"
  | "rearing"
  | "striking"
  | "recoiling"
  | "shivering"
  | "shadowing"
  | "falling"
  | "displaying"
  | "circling"
  | "aiming"
  | "diving"
  | "grounded"
>;

/** One tick of an attack (`now` is the state of the boss). Returns true at its end. */
export function attackTick(
  state: GameState,
  boss: AtlasMoth,
  now: AttackState,
  events: SimEvent[],
): boolean {
  switch (now) {
    case "lifting":
    case "beating":
      return gust(state, boss, events);
    case "rearing":
    case "striking":
    case "recoiling":
      return cobra(state, boss, events);
    case "shivering":
      return shiver(state, boss, events);
    case "shadowing":
    case "falling":
    case "displaying":
      return display(state, boss, events);
    case "circling":
    case "aiming":
    case "diving":
    case "grounded":
      return spiral(state, boss, events);
  }
}
