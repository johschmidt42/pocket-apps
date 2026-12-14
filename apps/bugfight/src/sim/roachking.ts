import {
  ROACH_KING as BOSS,
  type RoachKingAttack,
  type RoachKingGroup,
  type RoachKingPhase,
} from "../content/roachking.ts";
import { SWITCHED } from "../content/lamps.ts";
import { ROACH_SERVANT } from "../content/roachking.ts";
import { arrivalLeft } from "./arrival.ts";
import {
  entryStart,
  flinch,
  followHit,
  isShielded,
  newBossParts,
  nextPhase,
  roar,
} from "./boss.ts";
import { clamp } from "./curves.ts";
import { aimAt, setState, ticksOf, type Circle, type Point } from "./enemy-helpers.ts";
import type { SimEvent } from "./events.ts";
import { FIELD, TICK_SECONDS } from "./field.ts";
import { entranceTimes, moveOnWay } from "./floor-entrance.ts";
import { switchOff } from "./lamps.ts";
import { dropHelp, dropShower } from "./loot.ts";
import { random } from "./random.ts";
import { callParade, callStampede, hasServant, sendServant } from "./roachking-court.ts";
import {
  distanceToCurve,
  moveThings,
  openValve,
  thingsHurt,
  throwBone,
  throwPotato,
  valvesNear,
} from "./roachking-things.ts";
import {
  chargePath,
  feelerRoot,
  flutterAt,
  flutterSeconds,
  followPath,
  whipCurve,
} from "./roachking-ways.ts";
import {
  blindHead,
  headJoins,
  headOf,
  orderHead,
  popOff,
  startCurse,
  swear,
} from "./roachkinghead.ts";
import { PLAYER_HIT_RADIUS, type Enemy, type GameState, type RoachKing } from "./state.ts";

/**
 * The Cockroach King, the second mini boss of chapter 5: his entrance, the light that he hates, his attacks with his antennas
 * and his leftovers (phase 1), his body that runs without a head (phase 2) and his flight with the head on the wrong way
 * round (phase 3). See `ROACH_KING` in `content/roachking.ts`. His ways are in `roachking-ways.ts`, his things in
 * `roachking-things.ts`, his court in `roachking-court.ts`, his head in `roachkinghead.ts`.
 */

/** Adds the Cockroach King of a boss fight to the list. He waits over the field. */
export function addRoachKing(_group: RoachKingGroup, enemies: Enemy[]): void {
  const start = entryStart(BOSS);
  enemies.push({
    kind: "roachking",
    id: enemies.length + 1,
    ...{ x: 0, y: start, prevX: 0, prevY: start },
    hitPoints: BOSS.hitPoints,
    ...{ state: "waiting", stateTicks: 0, delayTicks: 0, gasTicks: 0 },
    ...{ aimX: 0, aimY: -1, attackTicks: 0, count: 0, fired: 0 },
    ...{ gift: "bone", side: 1, path: [], leg: 0 },
    ...{ wrong: false, beheaded: false, wary: false },
    ...{ hotTicks: 0, servantTicks: 0, dents: 0 },
    ...{ bones: [], potatoes: [], jets: [] },
    ...{ fromX: 0, fromY: 0, toX: 0, toY: 0, up: 0 },
    ...newBossParts(BOSS.hitPoints),
  });
}

/** The Cockroach King in the field, if there is one. */
export function roachKingOf(state: GameState): RoachKing | undefined {
  return state.enemies.find((enemy): enemy is RoachKing => enemy.kind === "roachking");
}

/** The rules of his phase now. */
function phaseOf(boss: RoachKing): RoachKingPhase {
  return BOSS.phases[boss.phase];
}

/** True while the big light of his hall is on. */
export function isLightOn(state: GameState): boolean {
  return state.lamps.some((lamp) => lamp.ball !== null && lamp.flareTicks > 0);
}

/** True while nothing can hurt him: in his entrance (also while he gets up) and his cries. */
export function isRoachKingUntouchable(boss: RoachKing): boolean {
  return isShielded(boss) || boss.state === "rising";
}

/** The states of his weak moments. */
const OPEN: ReadonlySet<RoachKing["state"]> = new Set(["tangled", "dizzy", "upended"]);

/** True in his weak moments: his antennas are in a knot, his body hit the boiler, or he lies on his back. */
export function isRoachKingOpen(boss: RoachKing): boolean {
  return OPEN.has(boss.state);
}

/** The part of the damage of a hit that he takes. */
export function roachKingDamage(boss: RoachKing, damage: number): number {
  if (isRoachKingUntouchable(boss)) return 0;
  const { calm, open, cowering } = BOSS.damage;
  if (isRoachKingOpen(boss)) return damage * open;
  return damage * (boss.state === "cowering" ? cowering : calm);
}

/** The length of his cry now, or null. */
export function roachKingCry(boss: RoachKing): number | null {
  if (boss.state === "roaring") return BOSS.roarSeconds;
  return boss.state === "raging" ? BOSS.rageSeconds : null;
}

/** True while his body does not hurt: in his entrance and his cries. */
export const isRoachKingHarmless = isRoachKingUntouchable;

/** His head and his back part: they reach out of the circle of his body. Without his head, there is only his back part. */
export function roachKingParts(boss: RoachKing): Circle[] {
  const { reach, radius } = BOSS.ends;
  const at = (side: number) => ({
    x: boss.x + boss.aimX * reach * side,
    y: boss.y + boss.aimY * reach * side,
    radius,
  });
  return boss.beheaded ? [at(-1)] : [at(1), at(-1)];
}

/** True while his antenna, a thing of his, or steam hurts Seven. */
export function roachKingStrikes(state: GameState): boolean {
  const boss = roachKingOf(state);
  if (boss === undefined) return false;
  const { player } = state;
  const { radius } = BOSS.whip;
  const whips =
    boss.state === "whipping" &&
    distanceToCurve(whipCurve(boss), player) < radius + PLAYER_HIT_RADIUS * 0.7;
  return whips || thingsHurt(boss, player);
}

/** True while the bot does not take him as its target. */
export function botIgnoresRoachKing(boss: RoachKing): boolean {
  return isRoachKingUntouchable(boss) || boss.state === "charging" || boss.state === "fluttering";
}

/** The distance that the bot keeps from his middle. In his runs, `bot-roachking.ts` knows better. */
export function roachKingKeep(boss: RoachKing): number | null {
  return botIgnoresRoachKing(boss) ? null : BOSS.strut.keep;
}

/** True when the time of the state is over: `seconds` after its start. */
function after(boss: RoachKing, seconds: number): boolean {
  return boss.stateTicks >= ticksOf(seconds);
}

/** In phase 3 his head looks over his back: his front is away from Seven. */
function faceDown(boss: RoachKing): void {
  boss.aimX = 0;
  boss.aimY = boss.phase < 3 ? -1 : 1;
}

/** He turns a little to Seven (in phase 3 with his back part). */
function faceSeven(state: GameState, boss: RoachKing): void {
  const { player } = state;
  const angle = clamp(Math.atan2(player.x - boss.x, Math.max(boss.y - player.y, 1)), -0.35, 0.35);
  const way = boss.phase < 3 ? 1 : -1;
  boss.aimX = Math.sin(angle) * way;
  boss.aimY = -Math.cos(angle) * way;
}

/** His next attack comes after the pause of his phase. */
function startStrut(boss: RoachKing): void {
  setState(boss, "strutting");
  boss.attackTicks = ticksOf(phaseOf(boss).pauseSeconds);
}

/** He goes back to his line, then he struts. */
function startReturn(boss: RoachKing, group: RoachKingGroup): void {
  setWay(boss, clamp(boss.x, -BOSS.strut.wide, BOSS.strut.wide), group.top);
  setState(boss, "returning");
}

function setWay(boss: RoachKing, toX: number, toY: number): void {
  boss.fromX = boss.x;
  boss.fromY = boss.y;
  boss.toX = toX;
  boss.toY = toY;
}

/** He walks up and down, vain, for one tick. Without a head, the body stands where it is. */
function strut(state: GameState, boss: RoachKing, group: RoachKingGroup): void {
  if (boss.beheaded) return;
  const { wide, speed } = BOSS.strut;
  const step = speed * TICK_SECONDS;
  // He walks after Seven, but he stays in his middle.
  boss.x += clamp(clamp(state.player.x * 0.4, -wide, wide) - boss.x, -step, step);
  boss.y += clamp(group.top - boss.y, -step, step);
  faceSeven(state, boss);
}

/** The side of the field where Seven is. In the middle, the other side than the last time. */
function sideOfSeven(state: GameState, boss: RoachKing): 1 | -1 {
  const gap = state.player.x - boss.x;
  if (Math.abs(gap) < 30) return boss.side > 0 ? -1 : 1;
  return gap > 0 ? 1 : -1;
}

function startWhip(state: GameState, boss: RoachKing, events: SimEvent[]): void {
  boss.side = sideOfSeven(state, boss);
  faceDown(boss);
  setState(boss, "winding");
  events.push({ type: "roachking-lift", x: boss.x + boss.side * 80, y: boss.y });
}

/** The seconds in which he lifts his antenna: longer for the first sweep, and in phase 3 (the way out is longer there). */
export function windSeconds(boss: RoachKing): number {
  const { windSeconds: first, nextWindSeconds: next, twisted } = BOSS.whip;
  return (boss.fired === 0 ? first : next) * (boss.phase === 3 ? twisted : 1);
}

/** The corners of his flight: each second one is at the place of Seven, the others are wild. The last one is his crash. */
function flightPath(state: GameState, boss: RoachKing): Point[] {
  const { player } = state;
  const path: Point[] = [{ x: boss.x, y: boss.y }];
  const { corners } = BOSS.flutter;
  let side = player.x > boss.x ? 1 : -1;
  for (let corner = 1; corner < corners; corner++) {
    const wild = corner % 2 === 1;
    const x = wild ? side * (330 + random(state) * 300) : player.x + (random(state) - 0.5) * 240;
    const y = wild ? -60 + random(state) * 250 : player.y + random(state) * 60;
    path.push({ x: clamp(x, -660, 660), y: clamp(y, -340, 260) });
    if (wild) side = -side;
  }
  path.push({ x: clamp(side * (80 + random(state) * 200), -300, 300), y: 40 });
  return path;
}

/** His next attack: the next one in the list of his phase. */
function attack(state: GameState, boss: RoachKing, events: SimEvent[]): void {
  const { attacks } = phaseOf(boss);
  const next: RoachKingAttack = attacks[boss.count % attacks.length] ?? "whip";
  boss.count += 1;
  boss.fired = 0;
  boss.leg = 0;
  boss.path = [];
  const at = { x: boss.x, y: boss.y };
  switch (next) {
    case "whip":
      startWhip(state, boss, events);
      return;
    case "bone":
    case "potato":
      boss.gift = next;
      setState(boss, "rummaging");
      return;
    case "parade":
    case "stampede":
      setState(boss, "commanding");
      events.push({ type: "roachking-command", ...at });
      return;
    case "steam":
      setState(boss, "stamping");
      events.push({ type: "roachking-stamp", ...at });
      return;
    case "flutter":
      boss.path = flightPath(state, boss);
      setState(boss, "spreading");
      events.push({ type: "roachking-spread", ...at });
      return;
    case "charge":
      boss.wrong = false;
      setState(boss, "pawing");
      orderHead(state, events);
      return;
    case "curse":
      setState(boss, "idling");
      startCurse(state);
      return;
  }
}

/** He throws the next bone or potato. The bones fly in loops to both sides in turns. */
function throwGift(state: GameState, boss: RoachKing, events: SimEvent[]): void {
  const from = feelerRoot(boss);
  if (boss.gift === "bone") throwBone(boss, from, state.player, boss.fired % 2 === 0 ? 1 : -1);
  else throwPotato(boss, from, state.player);
  boss.fired += 1;
  events.push({ type: "roachking-throw", ...from });
}

/** The body ran against the boiler. */
function hitBoiler(boss: RoachKing, events: SimEvent[]): void {
  boss.dents += 1;
  boss.wary = true;
  setState(boss, "dizzy");
  aimAt(boss, { x: boss.x, y: boss.y + 100 });
  events.push({ type: "roachking-boiler", x: boss.x, y: BOSS.boiler.bonkY + 50 });
}

/** The body starts to run: through the mark of the head, or against the boiler when the order is wrong. */
export function startCharge(state: GameState, boss: RoachKing, events: SimEvent[]): void {
  const head = headOf(state);
  const through = { x: head?.markX ?? 0, y: head?.markY ?? -200 };
  boss.path = boss.wrong
    ? [{ x: BOSS.boiler.x, y: BOSS.boiler.bonkY }]
    : chargePath(boss, through, BOSS.charge.ways);
  boss.leg = 0;
  setState(boss, "charging");
  events.push({ type: "roachking-charge", x: boss.x, y: boss.y });
}

/** The body runs for one tick. */
function charge(state: GameState, boss: RoachKing, events: SimEvent[]): void {
  const next = boss.path[boss.leg];
  if (next !== undefined) aimAt(boss, next);
  const corner = followPath(boss, boss.wrong ? BOSS.charge.wildSpeed : BOSS.charge.speed);
  if (!corner) return;
  if (boss.leg >= boss.path.length) {
    if (boss.wrong) hitBoiler(boss, events);
    else {
      boss.wary = false;
      startStrut(boss);
    }
    return;
  }
  events.push({ type: "roachking-bounce", x: boss.x, y: boss.y });
  // The head is angry about its stupid body: it swears at each second bounce.
  if (boss.leg % 2 === 0) swear(state, events);
}

/** True while the light can stop him: not in his entrance, his cries, and not when he is in a weak moment already. */
function canCower(boss: RoachKing): boolean {
  return !isRoachKingUntouchable(boss) && !isRoachKingOpen(boss) && boss.state !== "cowering";
}

/** What the big light does to him. The head is blind, the flight ends in a crash, and else he covers his eyes. */
function feelLight(state: GameState, boss: RoachKing, events: SimEvent[]): void {
  if (!canCower(boss)) return;
  if (boss.beheaded) {
    // The order of a blind head is wrong.
    blindHead(state, events);
    if (boss.wrong || boss.state === "dizzy") return;
    boss.wrong = true;
    startCharge(state, boss, events);
    return;
  }
  if (boss.state === "fluttering") {
    crash(boss, events);
    return;
  }
  setState(boss, "cowering");
  boss.path = [];
  events.push({ type: "roachking-cower", x: boss.x, y: boss.y });
}

/** He falls out of the air and lies on his back. */
function crash(boss: RoachKing, events: SimEvent[]): void {
  setState(boss, "upended");
  boss.path = [];
  faceDown(boss);
  events.push({ type: "roachking-crash", x: boss.x, y: boss.y });
}

/** The big light for one tick: he hates it, and after some time a servant comes to the cord. */
function tendLight(state: GameState, boss: RoachKing, events: SimEvent[]): void {
  const lamp = state.lamps.find(({ ball }) => ball !== null);
  if (lamp === undefined) return;
  if (lamp.flareTicks === 0) {
    boss.servantTicks = ticksOf(ROACH_SERVANT.comesSeconds);
    return;
  }
  feelLight(state, boss, events);
  if (hasServant(state)) {
    boss.servantTicks = ticksOf(ROACH_SERVANT.nextSeconds);
    return;
  }
  boss.servantTicks -= 1;
  if (boss.servantTicks <= 0) sendServant(state, lamp);
}

/** The light of his entrance: it is on while he sleeps, and a servant switches it off. */
function sleepInLight(state: GameState, boss: RoachKing, left: number, events: SimEvent[]): void {
  const lamp = state.lamps.find(({ ball }) => ball !== null);
  if (lamp === undefined) return;
  const { servantSeconds } = BOSS.entrance;
  if (left <= 0) {
    switchOff(lamp, events);
    return;
  }
  // It shines on until he wakes up.
  if (boss.stateTicks <= 1) {
    lamp.flareTicks = ticksOf(SWITCHED.seconds + BOSS.entrySeconds);
    lamp.shine = 1;
  }
  if (left <= servantSeconds && boss.fired === 0) {
    boss.fired = 1;
    sendServant(state, lamp);
  }
}

/** His entrance in one tick: he sleeps in the light, a servant switches it off, he wakes up, gets up and cries out. */
function enterArena(
  state: GameState,
  boss: RoachKing,
  group: RoachKingGroup,
  events: SimEvent[],
): void {
  const times = entranceTimes(state, BOSS.entrance, BOSS.entrySeconds);
  const { floorY } = BOSS.entrance;
  const seconds = boss.stateTicks * TICK_SECONDS;
  if (boss.state === "waiting") {
    setState(boss, "entering");
  } else if (boss.state === "entering") {
    boss.x = 0;
    boss.y = floorY + (times.arrival > 0 ? arrivalLeft(seconds) : 0);
    const left = times.arrival + times.unaware - seconds;
    if (!state.round.again) sleepInLight(state, boss, left, events);
    if (left > 0) return;
    setState(boss, "noticing");
    events.push({ type: "roachking-wake", x: boss.x, y: boss.y });
  } else if (boss.state === "noticing") {
    if (seconds < times.notice) return;
    setWay(boss, 0, group.top);
    setState(boss, "rising");
  } else if (boss.state === "rising") {
    boss.up = moveOnWay(boss, times.rise);
    if (boss.up < 1) return;
    boss.fired = 0;
    roar(boss, events);
  }
}

/** One tick of his cry of rage: his head comes off, or it comes back. */
function rage(state: GameState, boss: RoachKing, group: RoachKingGroup, events: SimEvent[]): void {
  moveOnWay(boss, BOSS.rageSeconds * BOSS.plopPart * 0.8);
  if (boss.fired === 0 && after(boss, BOSS.rageSeconds * BOSS.plopPart)) {
    boss.fired = 1;
    const at = feelerRoot(boss);
    if (boss.phase === 2) {
      boss.beheaded = true;
      popOff(state, at);
      events.push({ type: "roachking-plop", ...at });
    } else {
      boss.beheaded = false;
      headJoins(state);
      events.push({ type: "roachking-join", x: boss.x, y: boss.y });
    }
  }
  if (boss.phase === 3) faceDown(boss);
  if (!after(boss, BOSS.rageSeconds)) return;
  if (boss.beheaded) startStrut(boss);
  else startReturn(boss, group);
}

/** Phase 3: the boiler is too hot, and one valve after the other blows by itself. */
function boilOver(state: GameState, boss: RoachKing, events: SimEvent[]): void {
  const { hotSeconds } = phaseOf(boss);
  if (hotSeconds === null || isRoachKingUntouchable(boss)) return;
  boss.hotTicks -= 1;
  if (boss.hotTicks > 0) return;
  boss.hotTicks = ticksOf(hotSeconds);
  const valves = valvesNear(boss, state.player);
  const valve = valves[Math.floor(random(state) * 4)];
  if (valve !== undefined) openValve(boss, valve, events);
}

/** He stamps on the pipes: the valves near Seven hiss, from different sides. */
function callSteam(state: GameState, boss: RoachKing, events: SimEvent[]): void {
  const valves = valvesNear(boss, state.player);
  for (const index of [0, 1, 3, 5].slice(0, phaseOf(boss).jets)) {
    const valve = valves[index];
    if (valve !== undefined) openValve(boss, valve, events);
  }
}

/** Moves the Cockroach King for one tick. */
export function moveRoachKing(
  state: GameState,
  boss: RoachKing,
  group: RoachKingGroup,
  events: SimEvent[],
): void {
  followHit(boss);
  moveThings(state, boss, events);
  if (!isShielded(boss) && boss.state !== "rising") tendLight(state, boss, events);
  boilOver(state, boss, events);
  const phase = phaseOf(boss);
  const { whip, rummage, command, stamp, order, flutter } = BOSS;
  switch (boss.state) {
    case "waiting":
    case "entering":
    case "noticing":
    case "rising":
      enterArena(state, boss, group, events);
      return;
    case "roaring":
      if (after(boss, BOSS.roarSeconds)) startStrut(boss);
      return;
    case "raging":
      rage(state, boss, group, events);
      return;
    case "strutting":
      strut(state, boss, group);
      // The blind head gives no order.
      if (boss.beheaded && isLightOn(state)) return;
      boss.attackTicks -= 1;
      if (boss.attackTicks <= 0) attack(state, boss, events);
      return;
    case "returning":
      faceSeven(state, boss);
      if (moveOnWay(boss, 0.7) >= 1) startStrut(boss);
      return;
    case "winding":
      if (!after(boss, windSeconds(boss))) return;
      setState(boss, "whipping");
      events.push({ type: "roachking-whip", x: boss.x + boss.side * 200, y: boss.y - 100 });
      return;
    case "whipping":
      if (!after(boss, whip.sweepSeconds)) return;
      boss.fired += 1;
      if (boss.fired < phase.sweeps) {
        startWhip(state, boss, events);
        return;
      }
      setState(boss, "tangled");
      events.push({ type: "roachking-tangle", ...feelerRoot(boss) });
      return;
    case "tangled":
      if (after(boss, whip.tangleSeconds)) startStrut(boss);
      return;
    case "rummaging":
      faceSeven(state, boss);
      if (after(boss, rummage.seconds)) setState(boss, "throwing");
      return;
    case "throwing": {
      faceSeven(state, boss);
      const count = boss.gift === "bone" ? phase.bones : phase.potatoes;
      if (boss.fired < count) {
        if (after(boss, rummage.everySeconds * boss.fired)) throwGift(state, boss, events);
      } else if (after(boss, rummage.everySeconds * count + rummage.afterSeconds)) startStrut(boss);
      return;
    }
    case "commanding":
      if (boss.fired === 0 && after(boss, command.callAt)) {
        boss.fired = 1;
        if (boss.phase === 3) callStampede(state, boss.count, events);
        else callParade(state, phase.files, events);
      }
      if (after(boss, command.seconds)) startStrut(boss);
      return;
    case "stamping":
      if (boss.fired === 0 && after(boss, stamp.callAt)) {
        boss.fired = 1;
        callSteam(state, boss, events);
      }
      if (after(boss, stamp.seconds)) startStrut(boss);
      return;
    case "cowering":
      if (!isLightOn(state)) startStrut(boss);
      return;
    case "pawing": {
      const head = headOf(state);
      if (after(boss, order.seconds - order.turnSeconds))
        aimAt(boss, boss.wrong ? { x: BOSS.boiler.x, y: BOSS.boiler.y } : headMark(head));
      if (after(boss, order.seconds)) startCharge(state, boss, events);
      return;
    }
    case "charging":
      charge(state, boss, events);
      return;
    case "dizzy":
      if (!after(boss, BOSS.dizzySeconds)) return;
      // The wrong order is over: the light can make the next one wrong too.
      boss.wrong = false;
      startStrut(boss);
      return;
    case "idling": {
      const { warnSeconds, everySeconds, volleys } = BOSS.curse;
      if (after(boss, warnSeconds + everySeconds * volleys + 0.2)) startStrut(boss);
      return;
    }
    case "spreading":
      if (!after(boss, flutter.spreadSeconds)) return;
      setState(boss, "fluttering");
      return;
    case "fluttering": {
      const seconds = boss.stateTicks * TICK_SECONDS;
      const at = flutterAt(boss, seconds);
      // His head is the wrong way round: he flies with his back part first.
      if (Math.hypot(at.x - boss.x, at.y - boss.y) > 1)
        aimAt(boss, { x: 2 * boss.x - at.x, y: 2 * boss.y - at.y });
      boss.x = at.x;
      boss.y = at.y;
      if (seconds >= flutterSeconds(boss)) crash(boss, events);
      return;
    }
    case "upended":
      if (after(boss, flutter.upendedSeconds)) startReturn(boss, group);
      return;
  }
}

const headMark = (head: { markX: number; markY: number } | undefined): Point => ({
  x: head?.markX ?? 0,
  y: head?.markY ?? -200,
});

/**
 * After a hit on him or on his head (phase 2): he flinches. A new phase starts with a cry of rage: at phase 2 his head comes
 * off, at phase 3 it comes back, the wrong way round, and a drop falls for Seven.
 */
export function hurtRoachKing(
  state: GameState,
  boss: RoachKing,
  before: number,
  events: SimEvent[],
): void {
  flinch(boss, before, isRoachKingOpen(boss) || boss.state === "cowering");
  if (!nextPhase(boss, events)) return;
  boss.count = 0;
  boss.fired = 0;
  boss.path = [];
  boss.leg = 0;
  boss.wrong = false;
  boss.wary = false;
  boss.bones = [];
  boss.potatoes = [];
  boss.jets = [];
  boss.hotTicks = ticksOf(BOSS.rageSeconds);
  const wide = FIELD.width / 2 - 260;
  setWay(boss, clamp(boss.x, -wide, wide) * 0.4, 150);
  if (boss.phase === 3) dropHelp(state, boss.x, boss.y);
}

/** His death: the light goes on and stays on, and a shower of pollen. */
export function roachKingDied(state: GameState, boss: RoachKing): void {
  for (const lamp of state.lamps) if (lamp.ball !== null) lamp.flareTicks = ticksOf(60);
  dropShower(state, boss.x, boss.y, BOSS.lootClumps);
}
