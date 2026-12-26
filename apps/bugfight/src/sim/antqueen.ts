import {
  ANT_QUEEN as QUEEN,
  BEARER,
  type AntQueenGroup,
  type QueenAttack,
  type QueenPhase,
  type SquadKind,
} from "../content/enemies.ts";
import { arrivingBearer, bearersOf, newBearer, placeBearers } from "./bearers.ts";
import {
  enter,
  flinch,
  followHit,
  isEntering,
  isShielded,
  newBossParts,
  nextPhase,
  phaseHitPoints,
  roar,
} from "./boss.ts";
import {
  ABOVE_FIELD,
  OUT_OF_FIELD,
  setState,
  ticksOf,
  type Circle,
  type Heading,
  type Point,
} from "./enemy-helpers.ts";
import { smooth } from "./curves.ts";
import type { SimEvent } from "./events.ts";
import { FIELD, TICK_SECONDS } from "./field.ts";
import { dropShower } from "./loot.ts";
import { freeTurn, newSoldier } from "./soldiers.ts";
import { callSquad, squadSize } from "./squads.ts";
import type { AntQueen, Enemy, GameState } from "./state.ts";

/**
 * The queen of the ants, the boss of chapter 1: her entrance, her flights from place to place, her five phases (she is
 * the boss of a chapter), her attacks (fan, ring, ram, soldiers, and from phase 4 on her smash and her whirl), and her
 * fall without carriers. See `ANT_QUEEN` in `content/enemies.ts`. Her carriers are in `bearers.ts`. The parts that all
 * bosses share are in `boss.ts`.
 */

/** Adds the queen of a boss fight to the list. She waits over the field. Her height comes in her moves. */
export function addAntQueen(group: AntQueenGroup, enemies: Enemy[]): void {
  const gather = group.gatherSeconds ?? 0;
  const y = ABOVE_FIELD + QUEEN.radius;
  enemies.push({
    kind: "antqueen",
    id: enemies.length + 1,
    x: 0,
    y,
    prevX: 0,
    prevY: y,
    hitPoints: QUEEN.hitPoints,
    state: "waiting",
    stateTicks: 0,
    delayTicks: 0,
    gasTicks: 0,
    attackTicks: 0,
    attacks: 0,
    sprayAngle: -Math.PI / 2,
    sprayed: 0,
    sent: 0,
    squads: 0,
    squadTicks: ticksOf(QUEEN.squadPauseSeconds),
    squadAge: 0,
    gatherTicks: ticksOf(gather),
    fromHill: gather > 0,
    // In her hall, she and her carriers are not in the picture until she comes up out of the tunnel.
    rise: gather > 0 ? 0 : 1,
    tilt: 0,
    places: 0,
    fromX: 0,
    fromY: y,
    toX: 0,
    toY: group.top,
    flightTicks: 1,
    aimX: 0,
    aimY: -1,
    smashLeft: null,
    whirls: 0,
    rageFrom: null,
    dripTicks: 0,
    replaceTicks: BEARER.slots.map(() => ticksOf(QUEEN.replaceSeconds)),
    ...newBossParts(QUEEN.hitPoints),
  });
}

/** The bot keeps this much more than her radius from her while she rams: her seat and her carriers are around her. */
const BOT_KEEP_MARGIN = 200;

/** The bot keeps this much more than her radius from her while she whirls: the jets are far apart there. */
const BOT_WHIRL_MARGIN = 260;

/** The distances that the bot keeps from her: in her ram and her smash, and in her whirl. */
const RAM_KEEP = QUEEN.radius + BOT_KEEP_MARGIN;
const WHIRL_KEEP = QUEEN.radius + BOT_WHIRL_MARGIN;

/**
 * The facts of each of her states:
 * - `open`: the skin of her back part is open. This is her weak spot.
 * - `cry`: the length of her cry in seconds, or null.
 * - `keep`: the distance that the bot keeps from her, or null.
 * - `afterRage`: what she goes on with when a cry of rage cuts the state short (`rageFrom`).
 */
type QueenStateFacts = {
  open: boolean;
  cry: number | null;
  keep: number | null;
  afterRage: AntQueen["rageFrom"];
};

const NOTHING: QueenStateFacts = { open: false, cry: null, keep: null, afterRage: null };
const OPEN: QueenStateFacts = { ...NOTHING, open: true };

/**
 * The facts of her states. Her command to her soldiers is no cry (the user's rule: a boss cries out only at its
 * entrance and at a new phase): she points with a leg and chirps. After a ram, she rams on after her cry of rage. She
 * also rams on after the stop of her smash in the middle of the field: a flight up from there would cross Seven. After
 * a fall, she falls on.
 */
const QUEEN_STATES: Record<AntQueen["state"], QueenStateFacts> = {
  waiting: NOTHING,
  entering: NOTHING,
  roaring: { ...NOTHING, cry: QUEEN.roarSeconds },
  flying: NOTHING,
  idle: NOTHING,
  bending: OPEN,
  spraying: OPEN,
  swelling: OPEN,
  bursting: OPEN,
  aiming: NOTHING,
  ramming: { ...NOTHING, keep: RAM_KEEP, afterRage: "ramming" },
  halting: { ...OPEN, keep: RAM_KEEP, afterRage: "ramming" },
  blasting: { ...OPEN, keep: RAM_KEEP, afterRage: "ramming" },
  winding: { ...OPEN, keep: WHIRL_KEEP },
  whirling: { ...OPEN, keep: WHIRL_KEEP },
  returning: NOTHING,
  commanding: NOTHING,
  raging: { ...NOTHING, cry: QUEEN.rageSeconds },
  falling: { ...NOTHING, afterRage: "falling" },
  away: NOTHING,
  rising: NOTHING,
};

/** The rules of her phase now. */
function phaseOf(queen: AntQueen): QueenPhase {
  return QUEEN.phases[queen.phase];
}

/**
 * True while nothing can hurt her: in her entrance, in each of her cries (also the cry that commands), and while she is
 * away out of the field.
 */
export function isQueenUntouchable(queen: AntQueen): boolean {
  return isShielded(queen) || queen.state === "commanding" || queen.state === "away";
}

/** True from her fall without carriers until her new carriers brought her back to her next place. */
export function isQueenFallen(queen: AntQueen): boolean {
  return queen.state === "falling" || queen.state === "away" || queen.state === "rising";
}

/**
 * True while the skin of her back part is open: she bends it forward to spray acid, it swells, or she sprays her whirl.
 * Her weak spot.
 */
export function isQueenOpen(queen: AntQueen): boolean {
  return QUEEN_STATES[queen.state].open;
}

/** The part of the damage of a hit that she takes: none in her entrance and her cries, much on her open skin. */
export function queenDamage(queen: AntQueen, damage: number): number {
  if (isQueenUntouchable(queen)) return 0;
  return damage * (isQueenOpen(queen) ? QUEEN.openDamage : QUEEN.closedDamage);
}

/**
 * True while she comes back from the bottom (after a ram or a fall) and only peeks in at the bottom edge: her head and
 * her crown show under the place where she comes up. This is the warning: then she flies up through the field.
 */
export function isQueenPeeking(queen: AntQueen): boolean {
  return isComingBack(queen) && queen.stateTicks <= ticksOf(QUEEN.peekSeconds);
}

/** True while she comes back from the bottom to her next place: after a ram ("returning") or a fall ("rising"). */
function isComingBack(queen: AntQueen): boolean {
  return queen.state === "returning" || queen.state === "rising";
}

/**
 * True while her body does not hurt Seven: in her entrance, in her cries, in her fall, while she is away, and while
 * she peeks in at the bottom edge. She falls through the place of Seven, and Seven can be at the bottom edge where she
 * peeks in: a hit there would not be fair. When she flies up after her warning, her body hurts Seven (the user's
 * wish).
 */
export function isQueenHarmless(queen: AntQueen): boolean {
  return (
    isQueenUntouchable(queen) ||
    queen.state === "falling" ||
    queen.state === "away" ||
    isQueenPeeking(queen)
  );
}

/** The length of her cry now, or null: her roar and her cry of rage. Her command is no cry. */
export function antQueenCry(queen: AntQueen): number | null {
  return QUEEN_STATES[queen.state].cry;
}

/**
 * Her line: while she aims and rams, the line of her ram; while she comes up from the bottom, the line up to her next
 * place. The bot gets out of it. Else null.
 */
export function queenLine(queen: AntQueen): Heading | null {
  if (queen.state === "aiming" || queen.state === "ramming") return queen;
  if (!isComingBack(queen)) return null;
  const length = Math.hypot(queen.toX - queen.fromX, queen.toY - queen.fromY);
  return {
    x: queen.x,
    y: queen.y,
    aimX: (queen.toX - queen.fromX) / length,
    aimY: (queen.toY - queen.fromY) / length,
  };
}

/** Her seat, the cap of an acorn: the circles in the field that hurt Seven, turned with her tilt. */
export function queenSeat(queen: AntQueen): Circle[] {
  const cos = Math.cos(queen.tilt);
  const sin = Math.sin(queen.tilt);
  return QUEEN.seat.map((part) => ({
    x: queen.x + part.x * cos - part.y * sin,
    y: queen.y + part.x * sin + part.y * cos,
    radius: part.radius,
  }));
}

/** The bot does not aim at her while she rams: it only gets out of her way. */
export function botIgnoresQueen(queen: AntQueen): boolean {
  return isQueenUntouchable(queen) || queen.state === "ramming";
}

/**
 * The distance that the bot keeps from her: her body is big. It keeps away while she rams, and while she stops in the
 * middle of the field in her smash (her ring comes out there). While she whirls, it keeps farther: the gaps between her
 * jets are wider far from her. Else null.
 */
export function queenKeep(queen: AntQueen): number | null {
  return QUEEN_STATES[queen.state].keep;
}

/** Her carriers sway her to the sides: her place in x at a tick, from the middle of her place. */
function swayAt(tick: number): number {
  return Math.sin(tick * TICK_SECONDS * ((2 * Math.PI) / QUEEN.swaySeconds)) * QUEEN.swayX;
}

/**
 * Her place number `index`. The golden ratio spreads the places over the upper part of the field: two places one
 * after the other are far apart.
 */
export function queenPlace(index: number): Point {
  const across = (index * 0.618034 + 0.5) % 1;
  const high = (index * 0.381966 + 0.3) % 1;
  return {
    x: (across - 0.5) * QUEEN.placeWidth,
    y: QUEEN.placeLow + high * (QUEEN.placeHigh - QUEEN.placeLow),
  };
}

/**
 * A flight of her carriers starts: from `from` (without her sway) to `to` in `seconds`, in the state "flying",
 * "returning" or "rising".
 */
function startFlight(
  queen: AntQueen,
  from: Point,
  to: Point,
  seconds: number,
  state: "flying" | "returning" | "rising",
): void {
  queen.fromX = from.x;
  queen.fromY = from.y;
  queen.toX = to.x;
  queen.toY = to.y;
  queen.flightTicks = ticksOf(seconds);
  setState(queen, state);
}

/** The speed of her flights: the speed of her phase with all her carriers, slower with fewer. */
function flySpeedOf(state: GameState, queen: AntQueen): number {
  const full = BEARER.slots.length;
  const carriers = Math.min(Math.max(bearersOf(state).length, 1), full);
  const share = QUEEN.oneCarrierSpeed + ((1 - QUEEN.oneCarrierSpeed) * (carriers - 1)) / (full - 1);
  return phaseOf(queen).flySpeed * share;
}

/** Her carriers start to fly her from where she is to her next place. */
function flyOn(state: GameState, queen: AntQueen): void {
  queen.smashLeft = null;
  queen.places += 1;
  const from = { x: queen.x - swayAt(state.tick), y: queen.y };
  const to = queenPlace(queen.places);
  const distance = Math.hypot(to.x - from.x, to.y - from.y);
  const seconds = Math.max(distance / flySpeedOf(state, queen), QUEEN.shortestFlight);
  startFlight(queen, from, to, seconds, "flying");
}

/** In her flights, drops of acid fall from her, straight down, while she is over the field. */
function dripAcid(state: GameState, queen: AntQueen, events: SimEvent[]): void {
  queen.dripTicks -= 1;
  if (queen.dripTicks > 0 || queen.y > FIELD.height / 2) return;
  queen.dripTicks = ticksOf(phaseOf(queen).dripEverySeconds);
  const origin = sprayOrigin(queen);
  addDrop(state, origin, -Math.PI / 2, QUEEN.dripSpeed);
  events.push({ type: "acid-drip", x: origin.x, y: origin.y });
}

/** Under the field: where she falls out, and where she comes up again after a fall and after a ram. */
const UNDER_FIELD = -FIELD.height / 2 - QUEEN.radius - OUT_OF_FIELD;

/** Where she peeks in at the bottom edge before she comes up: only her head and her crown show. */
const PEEK_Y = -FIELD.height / 2 - QUEEN.radius + QUEEN.peekShows;

/**
 * She comes back from the bottom to her next place, in the state "returning" (after a ram) or "rising" (after a fall):
 * first she peeks in at the bottom edge under that place for `peekSeconds`, then she flies up in `seconds`.
 */
function startComeBack(
  queen: AntQueen,
  place: Point,
  seconds: number,
  state: "returning" | "rising",
): void {
  startFlight(queen, { x: place.x, y: PEEK_Y }, place, seconds, state);
  // She jumps from where she went out to under her next place: no trail between them.
  queen.x = place.x;
  queen.y = UNDER_FIELD;
  queen.prevX = place.x;
  queen.prevY = UNDER_FIELD;
}

/** She peeks in at the bottom edge in one tick: she comes up to `PEEK_Y` in the first half of her warning, and waits. */
function peek(queen: AntQueen, tick: number): void {
  const part = Math.min(queen.stateTicks / ticksOf(QUEEN.peekSeconds / 2), 1);
  queen.x = queen.fromX + swayAt(tick);
  queen.y = UNDER_FIELD + (PEEK_Y - UNDER_FIELD) * smooth(part);
}

/** All her carriers are dead: she falls from where she is. Her sway stops. */
function startFall(queen: AntQueen): void {
  queen.smashLeft = null;
  queen.fromX = queen.x;
  queen.fromY = queen.y;
  setState(queen, "falling");
}

/**
 * Her fall costs her a part of the hit points of her phase, once per fall. It can start her next phase: then she cries
 * out, and falls on. It never kills her: her last hit is a hit of Seven.
 */
function loseByFall(queen: AntQueen, events: SimEvent[]): void {
  const before = queen.hitPoints;
  const left = before - phaseHitPoints(queen) * QUEEN.fallLoss;
  queen.hitPoints = Math.max(left, Math.min(before, 1));
  hurtAntQueen(queen, before, events);
}

/** Her fall in one tick: faster and faster, straight down. Out of the field at the bottom, she is away. */
function fall(queen: AntQueen): void {
  const seconds = queen.stateTicks * TICK_SECONDS;
  queen.x = queen.fromX;
  queen.y = queen.fromY - 0.5 * QUEEN.fallAcceleration * seconds * seconds;
  if (queen.y < UNDER_FIELD) setState(queen, "away");
}

/** After her time away: four new carriers fly her up from the bottom to her next place. */
function startRise(state: GameState, queen: AntQueen): void {
  queen.places += 1;
  const place = queenPlace(queen.places);
  startComeBack(queen, place, QUEEN.riseSeconds, "rising");
  for (let slot = 0; slot < BEARER.slots.length; slot++) {
    state.enemies.push(newBearer(state.nextId, slot, queen));
    state.nextId += 1;
  }
}

/**
 * For each empty place at the rim of her cap: after `replaceSeconds`, a new carrier flies in from the top (the user's
 * wish). A place with a carrier starts its time again.
 */
function replaceCarriers(state: GameState, queen: AntQueen): void {
  const carriers = bearersOf(state);
  queen.replaceTicks = queen.replaceTicks.map((ticks, slot) => {
    if (carriers.some((carrier) => carrier.slot === slot)) return ticksOf(QUEEN.replaceSeconds);
    if (ticks > 1) return ticks - 1;
    state.enemies.push(arrivingBearer(state.nextId, slot, queen, QUEEN.arriveSeconds));
    state.nextId += 1;
    return ticksOf(QUEEN.replaceSeconds);
  });
}

/**
 * True in the states in which her carriers carry her: without carriers, she falls then, and a dead carrier gets a new
 * one. In her entrance and her cries she does not fall, and from her fall until she is back she has fallen already.
 * Her way back after a ram counts: her carriers carry her.
 */
function isCarried(queen: AntQueen): boolean {
  return !isQueenUntouchable(queen) && !isQueenFallen(queen);
}

/**
 * Her flight in one tick: slow at the start and at the end. It starts `after` ticks in the state. Returns true at her
 * place.
 */
function fly(queen: AntQueen, tick: number, after = 0): boolean {
  const part = Math.min(Math.max(queen.stateTicks - after, 0) / queen.flightTicks, 1);
  const ease = smooth(part);
  queen.x = queen.fromX + (queen.toX - queen.fromX) * ease + swayAt(tick);
  queen.y = queen.fromY + (queen.toY - queen.fromY) * ease;
  return part >= 1;
}

/** She stays at her place: only her carriers sway her. */
function hold(queen: AntQueen, tick: number): void {
  queen.x = queen.toX + swayAt(tick);
  queen.y = queen.toY;
}

/** At her place: she waits for her next attack. */
function startIdle(queen: AntQueen): void {
  setState(queen, "idle");
  queen.attackTicks = ticksOf(phaseOf(queen).waitSeconds);
}

/** The tip of her back part, bent forward: the acid of a fan comes out of it. */
function sprayOrigin(queen: AntQueen): Point {
  return { x: queen.x, y: queen.y + QUEEN.sprayY };
}

/** The middle of her back part: the rings of acid burst out of it. */
function ringOrigin(queen: AntQueen): Point {
  return { x: queen.x, y: queen.y + QUEEN.sprayY / 2 };
}

/** One drop of acid from a point, in a direction (radians), at a speed. */
function addDrop(state: GameState, at: Point, angle: number, speed: number): void {
  state.drops.push({
    x: at.x,
    y: at.y,
    prevX: at.x,
    prevY: at.y,
    speedX: Math.cos(angle) * speed,
    speedY: Math.sin(angle) * speed,
    radius: QUEEN.dropRadius,
  });
}

/** The direction from a point to Seven (radians). */
function angleToSeven(state: GameState, from: Point): number {
  return Math.atan2(state.player.y - from.y, state.player.x - from.x);
}

/**
 * Her sweep of acid in one tick: the drops that are due now, from one side of the sweep to the other. In phase 3 a
 * second sweep goes the other way: the two sweeps cross.
 */
function spray(state: GameState, queen: AntQueen): void {
  const { shots, sweeps } = phaseOf(queen);
  const due = Math.min(
    Math.floor((queen.stateTicks / ticksOf(QUEEN.spraySeconds)) * shots) + 1,
    shots,
  );
  const at = sprayOrigin(queen);
  for (; queen.sprayed < due; queen.sprayed++) {
    const part = shots > 1 ? queen.sprayed / (shots - 1) - 0.5 : 0;
    addDrop(state, at, queen.sprayAngle + part * QUEEN.sprayArc, QUEEN.dropSpeed);
    if (sweeps === 2) addDrop(state, at, queen.sprayAngle - part * QUEEN.sprayArc, QUEEN.dropSpeed);
  }
}

/**
 * Her rings of acid in one tick: the rings that are due now. One drop of the first ring flies straight at Seven: he
 * must move. The second ring comes a moment later, turned by half a step: it fills the gaps of the first.
 */
function burst(state: GameState, queen: AntQueen): void {
  const { rings, ringShots } = phaseOf(queen);
  const due = Math.min(Math.floor(queen.stateTicks / ticksOf(QUEEN.ringDelaySeconds)) + 1, rings);
  const at = ringOrigin(queen);
  const step = (2 * Math.PI) / ringShots;
  for (; queen.sprayed < due; queen.sprayed++) {
    const start = queen.sprayAngle + queen.sprayed * (step / 2);
    for (let shot = 0; shot < ringShots; shot++) {
      addDrop(state, at, start + shot * step, QUEEN.ringSpeed);
    }
  }
}

/** The time of her burst: her rings, and a short moment after the last one. */
function burstTicks(queen: AntQueen): number {
  return ticksOf((phaseOf(queen).rings - 1) * QUEEN.ringDelaySeconds + QUEEN.burstEndSeconds);
}

/**
 * She aims her ram at Seven, but always down: at least `ramDown` (radians) under the line across the field. Seven
 * cannot lead her up or to the side.
 */
function aimRam(queen: AntQueen, at: Point): void {
  const angle = Math.atan2(at.y - queen.y, at.x - queen.x);
  const left = -Math.PI + QUEEN.ramDown;
  const right = -QUEEN.ramDown;
  // Over her and to the left, the clamp would give the right side: she rams down at the left side.
  const aim = angle > Math.PI / 2 ? left : Math.min(Math.max(angle, left), right);
  queen.aimX = Math.cos(aim);
  queen.aimY = Math.sin(aim);
}

/** She aims longer before her smash than before a ram: the mark of her smash shows. */
function aimSecondsOf(queen: AntQueen): number {
  return queen.smashLeft === null ? QUEEN.aimSeconds : QUEEN.smashAimSeconds;
}

/** True when she is out of the field after her ram. */
function isOut(queen: AntQueen): boolean {
  const margin = QUEEN.radius + OUT_OF_FIELD;
  return (
    queen.y < -FIELD.height / 2 - margin ||
    queen.y > ABOVE_FIELD + QUEEN.radius ||
    Math.abs(queen.x) > FIELD.width / 2 + margin
  );
}

/**
 * Her ram in one tick: straight on in her direction. In her smash, she stops at the mark: there she swells. Out of the
 * field, her carriers bring her back from the bottom, where she went out.
 */
function ram(queen: AntQueen, tick: number): void {
  const step = Math.min(phaseOf(queen).ramSpeed * TICK_SECONDS, queen.smashLeft ?? Infinity);
  queen.x += queen.aimX * step;
  queen.y += queen.aimY * step;
  if (queen.smashLeft !== null) {
    queen.smashLeft -= step;
    if (queen.smashLeft <= 0) {
      halt(queen, tick);
      return;
    }
  }
  if (!isOut(queen)) return;
  queen.places += 1;
  startComeBack(queen, queenPlace(queen.places), QUEEN.returnSeconds, "returning");
}

/** In her smash, she stops at the mark: she stays there (her carriers sway her) and swells. */
function halt(queen: AntQueen, tick: number): void {
  queen.smashLeft = null;
  queen.toX = queen.x - swayAt(tick);
  queen.toY = queen.y;
  setState(queen, "halting");
}

/**
 * The mark of her smash on the floor, while she aims and rams to it: the point where she stops (the player sees where
 * her ring comes), the part of her aim that is over (0 to 1), and true when her aim is fixed. Else null.
 */
export function smashMark(queen: AntQueen): (Point & { part: number; locked: boolean }) | null {
  if (queen.smashLeft === null) return null;
  if (queen.state !== "aiming" && queen.state !== "ramming") return null;
  const aiming = queen.state === "aiming";
  return {
    x: queen.x + queen.aimX * queen.smashLeft,
    y: queen.y + queen.aimY * queen.smashLeft,
    part: aiming ? Math.min(queen.stateTicks / ticksOf(QUEEN.smashAimSeconds), 1) : 1,
    locked: !aiming || queen.stateTicks >= ticksOf(QUEEN.smashAimSeconds - QUEEN.lockSeconds),
  };
}

/** The ring of her smash in one tick: one ring of drops in all directions, at its start. One drop flies at Seven. */
function blast(state: GameState, queen: AntQueen): void {
  if (queen.sprayed > 0) return;
  const at = ringOrigin(queen);
  const step = (2 * Math.PI) / QUEEN.smashShots;
  for (let shot = 0; shot < QUEEN.smashShots; shot++) {
    addDrop(state, at, queen.sprayAngle + shot * step, QUEEN.smashSpeed);
  }
  queen.sprayed = 1;
}

/** The angle between two jets of her whirl (radians). */
const JET_STEP = (2 * Math.PI) / QUEEN.whirlJets;

/** The directions of the jets of her whirl (radians), from the direction of the first jet. */
function jetAngles(first: number): number[] {
  return Array.from({ length: QUEEN.whirlJets }, (_, jet) => first + jet * JET_STEP);
}

/** Her jets turn to the left (1) in her first whirl, to the right (-1) in her next one, and so on. */
function whirlSide(queen: AntQueen): 1 | -1 {
  return queen.whirls % 2 === 1 ? 1 : -1;
}

/**
 * The warning of her whirl, while her back part swells for it: the point where her jets start, their directions
 * (radians) and the part of the warning that is over (0 to 1). The picture draws faint lines there. Else null.
 */
export function whirlWarning(queen: AntQueen): (Point & { angles: number[]; part: number }) | null {
  if (queen.state !== "winding") return null;
  return {
    ...ringOrigin(queen),
    angles: jetAngles(queen.sprayAngle),
    part: Math.min(queen.stateTicks / ticksOf(QUEEN.windSeconds), 1),
  };
}

/** Her whirl in one tick: in each jet, the drops that are due now. The jets turn around her. */
function whirl(state: GameState, queen: AntQueen): void {
  const every = ticksOf(QUEEN.whirlEverySeconds);
  const due = Math.floor(queen.stateTicks / every) + 1;
  const at = ringOrigin(queen);
  const turn = whirlSide(queen) * QUEEN.whirlTurn;
  for (; queen.sprayed < due; queen.sprayed++) {
    const turned = turn * queen.sprayed * every * TICK_SECONDS;
    for (const angle of jetAngles(queen.sprayAngle + turned)) {
      addDrop(state, at, angle, QUEEN.whirlSpeed);
    }
  }
}

/**
 * She commands her soldiers: they fly out of her one after the other, to places spread over the field. Each soldier
 * that she sent counts: the next soldier gets the next free place.
 */
function command(state: GameState, queen: AntQueen, count: number): void {
  for (let index = 0; index < count; index++) {
    const turn = freeTurn(state, queen.sent);
    state.enemies.push(newSoldier(state.nextId, { x: queen.x, y: queen.y }, turn, index * 0.35));
    state.nextId += 1;
    queen.sent = turn + 1;
  }
}

/**
 * The kind of her next ants: the kinds of her phase by turns. A kind with living ants loses its turn: its ants move with
 * the group of the wave. Undefined while ants of all kinds of her phase live.
 */
function nextSquadKind(state: GameState, queen: AntQueen): SquadKind | undefined {
  const { squadKinds } = phaseOf(queen);
  const turn = queen.squads % squadKinds.length;
  return [...squadKinds.slice(turn), ...squadKinds.slice(0, turn)].find(
    (kind) => squadSize(state, kind) === 0,
  );
}

/** The attack number `index` in the order of her phase. */
function attackAt(queen: AntQueen, index: number): QueenAttack {
  const { attacks } = phaseOf(queen);
  return attacks[index % attacks.length] ?? "fan";
}

/** Her next attack in the order of her phase. She skips "command" (her soldiers) while enough of them live. */
function attack(state: GameState, queen: AntQueen, events: SimEvent[]): void {
  const { soldiers } = phaseOf(queen);
  const living = state.enemies.filter((enemy) => enemy.kind === "soldier").length;
  let next = attackAt(queen, queen.attacks);
  queen.attacks += 1;
  // Nothing to command: enough soldiers live.
  if (next === "command" && living >= soldiers) {
    next = attackAt(queen, queen.attacks);
    queen.attacks += 1;
  }
  switch (next) {
    case "fan":
      setState(queen, "bending");
      return;
    case "ring":
      setState(queen, "swelling");
      return;
    case "ram":
      aimRam(queen, state.player);
      queen.smashLeft = null;
      setState(queen, "aiming");
      return;
    case "smash":
      aimRam(queen, state.player);
      queen.smashLeft = QUEEN.smashReach;
      setState(queen, "aiming");
      return;
    case "whirl":
      // Seven is in the middle of the gap between two jets: he has time to see them.
      queen.sprayAngle = angleToSeven(state, ringOrigin(queen)) + JET_STEP / 2;
      // Each whirl counts at its start: also a whirl that a cry of rage cuts short changes the side of the next one.
      queen.whirls += 1;
      setState(queen, "winding");
      return;
    case "command":
      setState(queen, "commanding");
      events.push({ type: "queen-command", x: queen.x, y: queen.y });
      command(state, queen, Math.max(soldiers - living, 0));
      return;
  }
}

/** Moves the queen for one tick. */
export function moveAntQueen(
  state: GameState,
  queen: AntQueen,
  _group: AntQueenGroup,
  events: SimEvent[],
): void {
  moveQueen(state, queen, events);
  tiltQueen(queen);
  drum(state, queen, events);
  callAnts(state, queen, events);
}

/**
 * When none of her ants lives, she calls the next ones after `squadPauseSeconds`, with a chirp: thus each kind of her
 * phase comes. (First she called ants only with her soldiers, once in each round of her attacks: in a real fight,
 * only one kind came in each phase.) When the player lets some ants live, the next ones come after `squadLatestSeconds`,
 * or `squadPhaseSeconds` after the start of a new phase. But she waits while more than `squadLeftMost` of them live.
 */
function callAnts(state: GameState, queen: AntQueen, events: SimEvent[]): void {
  if (isEntering(queen) || queen.state === "roaring" || state.over !== null) return;
  const { squadColumns } = phaseOf(queen);
  const living = squadSize(state);
  queen.squadAge += 1;
  if (living > 0) {
    queen.squadTicks = ticksOf(QUEEN.squadPauseSeconds);
    const late = queen.squadAge >= ticksOf(QUEEN.squadLatestSeconds);
    if (!late || living > QUEEN.squadLeftMost) return;
  } else {
    queen.squadTicks -= 1;
    if (queen.squadTicks > 0) return;
    queen.squadTicks = ticksOf(QUEEN.squadPauseSeconds);
  }
  const kind = nextSquadKind(state, queen);
  // Without a free row, she waits until one is free.
  if (kind === undefined || !callSquad(state, kind, squadColumns)) return;
  queen.squadAge = 0;
  queen.squads = phaseOf(queen).squadKinds.indexOf(kind) + 1;
  events.push({ type: "queen-command", x: queen.x, y: queen.y });
}

/** The beats of the alarm until a tick, in the beat of her phase: its whole part counts the beats. */
function beatsAt(tick: number, queen: AntQueen): number {
  return tick * TICK_SECONDS * QUEEN.alarm.beats[queen.phase];
}

/** The start of her rise out of her hill: she is deep in the tunnel, small, with her carriers around her. */
function intoTunnel(state: GameState, queen: AntQueen, events: SimEvent[]): void {
  const { tunnel, riseFrom } = QUEEN.hall;
  setState(queen, "entering");
  queen.x = tunnel.x;
  queen.y = tunnel.y;
  queen.prevX = tunnel.x;
  queen.prevY = tunnel.y;
  queen.rise = riseFrom;
  placeBearers(state, queen);
  events.push({ type: "queen-emerge", x: tunnel.x, y: tunnel.y });
}

/**
 * Her rise out of the tunnel in one tick (`QUEEN.hall`): low up the tunnel and down its ramp, then she takes off and
 * flies in a curve to the side and up to her first place, and she grows to the camera, a little over her size and
 * back. At the top she roars.
 */
function riseOutOfHill(queen: AntQueen, events: SimEvent[]): void {
  const { tunnel, rampFoot, riseSeconds, riseFrom, crawl, swoop, overshoot } = QUEEN.hall;
  const ticks = ticksOf(riseSeconds);
  const takeoff = Math.round(ticks * crawl.part);
  if (queen.stateTicks < takeoff) {
    const low = smooth(queen.stateTicks / takeoff);
    queen.x = tunnel.x + (rampFoot.x - tunnel.x) * low;
    queen.y = tunnel.y + (rampFoot.y - tunnel.y) * low;
    queen.rise = riseFrom + (crawl.rise - riseFrom) * low;
    return;
  }
  if (queen.stateTicks === takeoff) events.push({ type: "queen-takeoff", ...rampFoot });
  const part = Math.min((queen.stateTicks - takeoff) / (ticks - takeoff), 1);
  const [first, second] = swoop;
  const at = curve([rampFoot, first, second, { x: tunnel.x, y: queen.toY }], smooth(part));
  queen.x = at.x;
  queen.y = at.y;
  queen.rise = crawl.rise + (1 - crawl.rise) * overshot(part, overshoot);
  if (part >= 1) {
    queen.rise = 1;
    roar(queen, events);
  }
}

/** From 0 to 1, a little over 1 near the end and back (`strength`: how far over). */
function overshot(part: number, strength: number): number {
  const rest = part - 1;
  return 1 + (strength + 1) * rest ** 3 + strength * rest ** 2;
}

/** The point at the part `part` of a curve through its first and last points, bent by the two middle points. */
function curve(points: readonly [Point, Point, Point, Point], part: number): Point {
  const [from, first, second, to] = points;
  const rest = 1 - part;
  const weights = [rest ** 3, 3 * rest ** 2 * part, 3 * rest * part ** 2, part ** 3] as const;
  return {
    x: weights[0] * from.x + weights[1] * first.x + weights[2] * second.x + weights[3] * to.x,
    y: weights[0] * from.y + weights[1] * first.y + weights[2] * second.y + weights[3] * to.y,
  };
}

/**
 * At each beat of the alarm, her court drums: from phase 2 on (`antQueenAlarm`). In her last phase, her hall trembles
 * with each beat.
 */
function drum(state: GameState, queen: AntQueen, events: SimEvent[]): void {
  if (QUEEN.alarm.drum[queen.phase] === 0 || isShielded(queen) || state.over !== null) return;
  const beat = Math.floor(beatsAt(state.tick, queen));
  if (beat !== Math.floor(beatsAt(state.tick - 1, queen))) {
    events.push({ type: "court-drum", tremble: QUEEN.alarm.trembles[queen.phase] });
  }
}

/**
 * Her tilt in one tick: into her flight, and to the side of her ram while she aims and rams. It follows softly. Her
 * carriers keep to the rim of her tilted cap (`bearers.ts`).
 */
function tiltQueen(queen: AntQueen): void {
  const speedX = (queen.x - queen.prevX) / TICK_SECONDS;
  const flight = Math.max(Math.min(-speedX * QUEEN.tiltPerSpeed, QUEEN.tiltMost), -QUEEN.tiltMost);
  const ram = queen.state === "aiming" || queen.state === "ramming";
  const wanted = ram ? -queen.aimX * QUEEN.ramTilt : flight;
  queen.tilt += (wanted - queen.tilt) * Math.min(TICK_SECONDS / QUEEN.tiltSeconds, 1);
}

/** Her moves and her attacks in one tick. */
function moveQueen(state: GameState, queen: AntQueen, events: SimEvent[]): void {
  followHit(queen);
  const { tick } = state;
  // Nothing hurts her carriers while nothing hurts her, and while her new carriers bring her back: else she would
  // fall again at once.
  for (const carrier of bearersOf(state)) {
    carrier.shielded =
      isQueenUntouchable(queen) || isQueenFallen(queen) || queen.state === "returning";
    carrier.harmless = isQueenHarmless(queen);
  }
  if (isCarried(queen) && bearersOf(state).length === 0) {
    events.push({ type: "carriers-down", x: queen.x, y: queen.y });
    startFall(queen);
    loseByFall(queen, events);
  }
  if (isCarried(queen)) replaceCarriers(state, queen);
  switch (queen.state) {
    case "waiting":
      // In her hall, she waits until her court stands. Then she comes out of the tunnel.
      if (queen.gatherTicks > 0) {
        queen.gatherTicks -= 1;
        return;
      }
      if (queen.fromHill) {
        intoTunnel(state, queen, events);
        return;
      }
      queen.x = swayAt(tick);
      enter(queen, queen.toY, events);
      return;
    case "entering":
      if (queen.fromHill) {
        riseOutOfHill(queen, events);
        return;
      }
      // Her carriers bring her down from the top edge.
      queen.x = swayAt(tick);
      enter(queen, queen.toY, events);
      return;
    case "roaring":
      hold(queen, tick);
      if (queen.stateTicks >= ticksOf(QUEEN.roarSeconds)) flyOn(state, queen);
      return;
    case "raging":
      // She cries out where her rage found her, and then she goes on with what she did. In the middle of a ram, she rams
      // on: a flight up from there would cross Seven. Without carriers, she falls on.
      if (queen.stateTicks < ticksOf(QUEEN.rageSeconds)) return;
      switch (queen.rageFrom) {
        case "ramming":
          setState(queen, "ramming");
          return;
        case "falling":
          startFall(queen);
          return;
        case null:
          flyOn(state, queen);
          return;
      }
      return;
    case "commanding":
      hold(queen, tick);
      if (queen.stateTicks >= ticksOf(QUEEN.commandSeconds)) flyOn(state, queen);
      return;
    case "flying":
      dripAcid(state, queen, events);
      if (fly(queen, tick)) startIdle(queen);
      return;
    case "returning":
    case "rising":
      if (isQueenPeeking(queen)) peek(queen, tick);
      else {
        if (queen.state === "returning") dripAcid(state, queen, events);
        if (fly(queen, tick, ticksOf(QUEEN.peekSeconds))) startIdle(queen);
      }
      return;
    case "idle":
      hold(queen, tick);
      queen.attackTicks -= 1;
      if (queen.attackTicks <= 0) attack(state, queen, events);
      return;
    case "bending":
      hold(queen, tick);
      if (queen.stateTicks >= ticksOf(QUEEN.bendSeconds)) {
        queen.sprayAngle = angleToSeven(state, sprayOrigin(queen));
        queen.sprayed = 0;
        setState(queen, "spraying");
      }
      return;
    case "spraying":
      hold(queen, tick);
      spray(state, queen);
      if (queen.stateTicks >= ticksOf(QUEEN.spraySeconds)) flyOn(state, queen);
      return;
    case "swelling":
      hold(queen, tick);
      if (queen.stateTicks >= ticksOf(QUEEN.swellSeconds)) {
        queen.sprayAngle = angleToSeven(state, ringOrigin(queen));
        queen.sprayed = 0;
        setState(queen, "bursting");
      }
      return;
    case "bursting":
      hold(queen, tick);
      burst(state, queen);
      if (queen.stateTicks >= burstTicks(queen)) flyOn(state, queen);
      return;
    case "aiming":
      // She follows Seven with her aim. For the last moment her aim is fixed: the line of her ram. Seven can get out.
      hold(queen, tick);
      if (queen.stateTicks < ticksOf(aimSecondsOf(queen) - QUEEN.lockSeconds))
        aimRam(queen, state.player);
      if (queen.stateTicks >= ticksOf(aimSecondsOf(queen))) setState(queen, "ramming");
      return;
    case "ramming":
      ram(queen, tick);
      return;
    case "halting":
      hold(queen, tick);
      if (queen.stateTicks >= ticksOf(QUEEN.haltSeconds)) {
        queen.sprayAngle = angleToSeven(state, ringOrigin(queen));
        queen.sprayed = 0;
        setState(queen, "blasting");
      }
      return;
    case "blasting":
      // After her ring, she rams on in her direction, out of the field.
      hold(queen, tick);
      blast(state, queen);
      if (queen.stateTicks >= ticksOf(QUEEN.burstEndSeconds)) setState(queen, "ramming");
      return;
    case "winding":
      hold(queen, tick);
      if (queen.stateTicks >= ticksOf(QUEEN.windSeconds)) {
        queen.sprayed = 0;
        setState(queen, "whirling");
      }
      return;
    case "whirling":
      hold(queen, tick);
      whirl(state, queen);
      if (queen.stateTicks >= ticksOf(QUEEN.whirlSeconds)) flyOn(state, queen);
      return;
    case "falling":
      fall(queen);
      return;
    case "away":
      if (queen.stateTicks >= ticksOf(QUEEN.awaySeconds)) startRise(state, queen);
      return;
  }
}

/**
 * After a hit: she flinches (`boss.ts`). A new phase starts with the first attack of its order, after her cry of rage.
 */
export function hurtAntQueen(queen: AntQueen, before: number, events: SimEvent[]): void {
  flinch(queen, before, isQueenOpen(queen));
  const was = queen.state;
  if (!nextPhase(queen, events)) return;
  queen.attacks = 0;
  // The first ants of a new phase are of its first kind.
  queen.squads = 0;
  // They come soon also while some ants of the last phase live.
  queen.squadAge = ticksOf(QUEEN.squadLatestSeconds - QUEEN.squadPhaseSeconds);
  queen.rageFrom = QUEEN_STATES[was].afterRage;
}

/** A beat of a heart at the part `part` (0 to 1) of one beat: two thumps, then a rest. From 0 to 1. */
export function heartbeat(part: number): number {
  const thump = (at: number) => Math.exp(-(((part - at) / 0.06) ** 2));
  return Math.max(thump(0.08), 0.7 * thump(0.3));
}

/**
 * The alarm of her nest now (`QUEEN.alarm`): the gloom of her hall (as the clouds of a storm), and how far her court
 * drums to her, from 0 to 1, in the beat of a heart.
 */
export function antQueenAlarm(state: GameState, queen: AntQueen): { gloom: number; drum: number } {
  const { gloom, drum } = QUEEN.alarm;
  if (isEntering(queen)) {
    const entry = ticksOf(QUEEN.entrySeconds);
    const part = queen.state === "waiting" ? 0 : Math.min(queen.stateTicks / entry, 1);
    return { gloom: part * gloom[1], drum: 0 };
  }
  if (queen.state === "roaring" || queen.state === "raging") {
    return { gloom: gloom[queen.phase], drum: 1 };
  }
  const beat = beatsAt(state.tick, queen) % 1;
  return { gloom: gloom[queen.phase], drum: drum[queen.phase] * (0.3 + 0.7 * heartbeat(beat)) };
}

/** Her death: a shower of pollen. */
export function antQueenDied(state: GameState, queen: AntQueen): void {
  dropShower(state, queen.x, queen.y, QUEEN.lootClumps);
}
