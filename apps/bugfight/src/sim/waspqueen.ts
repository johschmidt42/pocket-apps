import {
  PAPER_WALL,
  WASP_GUARD,
  WASP_QUEEN as BOSS,
  type CellPattern,
  type WaspAttack,
  type WaspPhase,
  type WaspQueenGroup,
} from "../content/waspqueen.ts";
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
import { bulge, moveCells, newDance } from "./comb-cells.ts";
import { clamp, smooth } from "./curves.ts";
import {
  aimAt,
  setState,
  ticksOf,
  type Circle,
  type Heading,
  type Point,
} from "./enemy-helpers.ts";
import type { SimEvent } from "./events.ts";
import { FIELD, TICK_SECONDS } from "./field.ts";
import { floorEntrance, moveOnWay } from "./floor-entrance.ts";
import { dropHelp, dropShower } from "./loot.ts";
import { layPaper, WALL_LENGTH, wallX } from "./paper-walls.ts";
import type { Enemy, GameState, GuardFormation, WaspQueen } from "./state.ts";
import { callGuard, GUARD_CELLS, livingGuards } from "./wasp-guard.ts";

/**
 * The wasp queen, the boss of chapter 3: her entrance out of her cell, her duel (the combo of lunges and feints, the
 * fans of stings, the parry), the cells of her board, her walls of paper, her guard and her five phases. See `WASP_QUEEN`
 * in `content/waspqueen.ts`. The board is in `comb-cells.ts`, the walls in `paper-walls.ts`, the guard in
 * `wasp-guard.ts`.
 */

/** Adds the wasp queen of a boss fight to the list. She waits. */
export function addWaspQueen(_group: WaspQueenGroup, enemies: Enemy[]): void {
  const start = entryStart(BOSS);
  enemies.push({
    kind: "waspqueen",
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
    breathTicks: 0,
    ripostes: 0,
    riposteTicks: 0,
    swayTicks: 0,
    cells: [],
    dance: null,
    patterns: 0,
    rows: 0,
    buildSide: 1,
    formation: "ring",
    formationTicks: 0,
    ringTurn: 0,
    ...newBossParts(BOSS.hitPoints),
    phase: 1,
  });
}

/** The rules of her phase now. */
function phaseOf(boss: WaspQueen): WaspPhase {
  return BOSS.phases[boss.phase];
}

/** True while nothing can hurt her: in her entrance (also while she climbs out and salutes) and her cries. */
export function isWaspUntouchable(boss: WaspQueen): boolean {
  return isShielded(boss) || boss.state === "rising" || boss.state === "saluting";
}

/**
 * True while her body does not hurt Seven: also while she flies back to her line after her combo. She flies high over the
 * floor then: she often passes Seven on her way.
 */
export function isWaspHarmless(boss: WaspQueen): boolean {
  return isWaspUntouchable(boss) || boss.state === "returning";
}

/** True under the cap of her cell: no weapon finds her. */
export function isUnderCap(boss: WaspQueen): boolean {
  return isEntering(boss);
}

/** True while she is out of breath: her weak moment. */
export function isOutOfBreath(boss: WaspQueen): boolean {
  return boss.state === "panting";
}

/** True while she holds the cross of her parry: each hit comes back. Do not shoot. */
export function isParrying(boss: WaspQueen): boolean {
  return boss.state === "parrying";
}

/** True while the bot does not take her as its target. */
export function botIgnoresWaspQueen(boss: WaspQueen): boolean {
  return isWaspUntouchable(boss) || isParrying(boss) || boss.state === "lunging";
}

/** The part of the damage of a hit that she takes. */
export function waspQueenDamage(boss: WaspQueen, damage: number): number {
  if (isWaspUntouchable(boss) || isParrying(boss)) return 0;
  return damage * (isOutOfBreath(boss) ? BOSS.openDamage : BOSS.closedDamage);
}

/** The length of her cry now, or null: her cry at her entrance and her cry of rage at a new phase. */
export function waspQueenCry(boss: WaspQueen): number | null {
  if (boss.state === "roaring") return BOSS.roarSeconds;
  return boss.state === "raging" ? BOSS.rageSeconds : null;
}

/** The parts of her body out of the circle of her radius: her back part, and in a lunge her sting in front of her. */
export function waspQueenParts(boss: WaspQueen): Circle[] {
  const { tail, tailRadius, sting, stingRadius } = BOSS.parts;
  if (boss.state === "lunging") {
    const at = { x: boss.x + boss.aimX * sting, y: boss.y + boss.aimY * sting };
    return [{ ...at, radius: stingRadius }];
  }
  return [{ x: boss.x - boss.aimX * tail, y: boss.y - boss.aimY * tail, radius: tailRadius }];
}

/** The ticks in which the lane of her lunge shows: shorter for the next ones of a combo. */
function aimTicks(boss: WaspQueen): number {
  const { aimSeconds, nextAimSeconds } = phaseOf(boss);
  return ticksOf(boss.fired === 0 ? aimSeconds : nextAimSeconds);
}

/** True when the lane is fixed: a moment before the lunge, and in it. */
function isLaneLocked(boss: WaspQueen): boolean {
  return (
    boss.state !== "aiming" || boss.stateTicks >= aimTicks(boss) - ticksOf(BOSS.lunge.lockSeconds)
  );
}

/** True if the step of her combo now is a feint. */
export function isFeint(boss: WaspQueen): boolean {
  return phaseOf(boss).combo[boss.fired] === "feint";
}

/**
 * The lane of her lunge for the view: its start, its end, the part of the warning that is over (0 to 1), true when it is
 * fixed, true for a feint, and true while she shoots along it. Null at other times.
 */
export function waspLane(boss: WaspQueen): {
  from: Point;
  to: Point;
  part: number;
  locked: boolean;
  feint: boolean;
  lunging: boolean;
} | null {
  const { state } = boss;
  if (state !== "aiming" && state !== "lunging") return null;
  return {
    from: { x: boss.fromX, y: boss.fromY },
    to: { x: boss.toX, y: boss.toY },
    part: state === "lunging" ? 1 : Math.min(boss.stateTicks / aimTicks(boss), 1),
    locked: isLaneLocked(boss),
    feint: isFeint(boss),
    lunging: state === "lunging",
  };
}

/** The line of her lunge while the lane shows and she shoots along it: the bot gets out of it. Null at other times. */
export function waspQueenLine(boss: WaspQueen): Heading | null {
  return waspLane(boss) === null || isFeint(boss)
    ? null
    : { x: boss.x, y: boss.y, aimX: boss.aimX, aimY: boss.aimY };
}

/** The distance that the bot keeps from her middle. */
export function waspQueenKeep(boss: WaspQueen): number | null {
  return isWaspHarmless(boss) || boss.state === "lunging" ? null : BOSS.hover.keep;
}

/** How dark the hall is now (0 to 1): the gloom of the view. */
export function hallGloom(boss: WaspQueen): number {
  if (isEntering(boss)) return BOSS.gloom[1];
  const now = BOSS.gloom[boss.phase];
  if (boss.state !== "raging" || boss.phase === 1) return now;
  const before = { 2: BOSS.gloom[1], 3: BOSS.gloom[2], 4: BOSS.gloom[3], 5: BOSS.gloom[4] };
  const was = before[boss.phase];
  return was + (now - was) * Math.min(boss.stateTicks / ticksOf(BOSS.rageSeconds), 1);
}

/** The farthest that she hovers to the side. */
const SIDE = FIELD.width / 2 - BOSS.hover.edge;

/** True when the time of the state is over: `seconds` after its start. */
function after(boss: WaspQueen, seconds: number): boolean {
  return boss.stateTicks >= ticksOf(seconds);
}

/** She turns her head and her sting to Seven, at most `turn` to the side of straight down. */
function faceSeven(state: GameState, boss: WaspQueen): void {
  const { player } = state;
  const { turn } = BOSS.hover;
  const angle = clamp(Math.atan2(player.x - boss.x, Math.max(boss.y - player.y, 1)), -turn, turn);
  boss.aimX = Math.sin(angle);
  boss.aimY = -Math.cos(angle);
}

/** She floats over Seven for one tick: to his column on her line. She sways to the side, as a fencer on her toes. */
function hover(state: GameState, boss: WaspQueen, group: WaspQueenGroup, speedPart = 1): void {
  const { speed, sway, swayPerSecond } = BOSS.hover;
  const step = speed * speedPart * TICK_SECONDS;
  boss.swayTicks += 1;
  const turn = boss.swayTicks * TICK_SECONDS * swayPerSecond * 2 * Math.PI;
  boss.x += clamp(clamp(state.player.x, -SIDE, SIDE) - boss.x, -step, step);
  boss.x += Math.cos(turn) * sway * swayPerSecond * 2 * Math.PI * TICK_SECONDS;
  boss.y += clamp(group.top + Math.sin(turn * 2) * sway * 0.5 - boss.y, -step, step);
  faceSeven(state, boss);
}

/** She hovers: her next attack comes after `seconds`. */
function startHover(boss: WaspQueen, seconds: number): void {
  setState(boss, "hovering");
  boss.attackTicks = ticksOf(seconds);
}

/** Her way from her place now to a point. */
function setWay(boss: WaspQueen, toX: number, toY: number): void {
  boss.fromX = boss.x;
  boss.fromY = boss.y;
  boss.toX = toX;
  boss.toY = toY;
}

/** The lane follows Seven: from her through his place and `past` beyond it, but not out of the field. */
function aimLane(state: GameState, boss: WaspQueen): void {
  const { past, least, edge } = BOSS.lunge;
  const { player } = state;
  aimAt(boss, player);
  const far = Math.max(Math.hypot(player.x - boss.x, player.y - boss.y) + past, least);
  // The way to the edge of the field along the lane.
  const room = (at: number, aim: number, most: number) =>
    aim === 0 ? Infinity : (Math.sign(aim) * most - at) / aim;
  const free = Math.max(
    Math.min(
      room(boss.x, boss.aimX, FIELD.width / 2 - edge),
      room(boss.y, boss.aimY, FIELD.height / 2 - edge),
    ),
    0,
  );
  const length = Math.min(far, free);
  setWay(boss, boss.x + boss.aimX * length, boss.y + boss.aimY * length);
}

/** En garde: the lane of the next step of her combo shows. */
function startAim(state: GameState, boss: WaspQueen, events: SimEvent[]): void {
  aimLane(state, boss);
  setState(boss, "aiming");
  events.push({ type: "wasp-queen-guard", x: boss.x, y: boss.y });
}

/** Her lunge in one tick: straight and very fast. Returns true at its end. */
function lunge(boss: WaspQueen): boolean {
  const way = Math.hypot(boss.toX - boss.fromX, boss.toY - boss.fromY);
  const part = Math.min((boss.stateTicks * TICK_SECONDS * BOSS.lunge.speed) / Math.max(way, 1), 1);
  boss.x = boss.fromX + (boss.toX - boss.fromX) * part;
  boss.y = boss.fromY + (boss.toY - boss.fromY) * part;
  return part >= 1;
}

/** Her feint in one tick: a short twitch forward and back. Returns true at its end. */
function twitch(boss: WaspQueen): boolean {
  const { feintSeconds, twitch: far } = BOSS.lunge;
  const part = Math.min(boss.stateTicks / ticksOf(feintSeconds), 1);
  const out = Math.sin(part * Math.PI) * far;
  boss.x = boss.fromX + boss.aimX * out;
  boss.y = boss.fromY + boss.aimY * out;
  return part >= 1;
}

/** After a step of her combo: the next step, or she flies back to her line. */
function nextStep(
  state: GameState,
  boss: WaspQueen,
  group: WaspQueenGroup,
  events: SimEvent[],
): void {
  boss.fired += 1;
  if (boss.fired < phaseOf(boss).combo.length) {
    startAim(state, boss, events);
    return;
  }
  setWay(boss, clamp(boss.x * 0.6, -SIDE, SIDE), group.top);
  setState(boss, "returning");
}

/** She is out of breath for `seconds`. */
function loseBreath(boss: WaspQueen, seconds: number): void {
  boss.breathTicks = ticksOf(seconds);
  setState(boss, "panting");
}

/** A sting that flies from a point along an angle. */
function shootSting(state: GameState, from: Point, angle: number, speed: number): void {
  const { x, y } = from;
  state.drops.push({
    x,
    y,
    prevX: x,
    prevY: y,
    speedX: Math.cos(angle) * speed,
    speedY: Math.sin(angle) * speed,
    radius: BOSS.volley.radius,
    look: "spine",
  });
}

/** The tip of her sting, when it points forward. */
function tipOf(boss: WaspQueen): Point {
  const { from } = BOSS.volley;
  return { x: boss.x + boss.aimX * from, y: boss.y + boss.aimY * from };
}

/** She shoots a fan of stings at Seven. Each second fan is turned by half a gap. */
function shootFan(state: GameState, boss: WaspQueen, events: SimEvent[]): void {
  const { spread, speed } = BOSS.volley;
  const { stings } = phaseOf(boss);
  const tip = tipOf(boss);
  const gap = spread / (stings - 1);
  const middle = Math.atan2(boss.aimY, boss.aimX) + (boss.fired % 2 === 0 ? 0 : gap / 2);
  for (let index = 0; index < stings; index++)
    shootSting(state, tip, middle - spread / 2 + index * gap, speed);
  boss.fired += 1;
  setState(boss, "stinging");
  events.push({ type: "wasp-queen-volley", x: tip.x, y: tip.y });
}

/** A hit on her parry comes back as a sting. */
function riposte(state: GameState, boss: WaspQueen, events: SimEvent[]): void {
  boss.ripostes += 1;
  if (boss.riposteTicks > 0) return;
  boss.riposteTicks = ticksOf(BOSS.parry.riposteSeconds);
  const at = { x: boss.x + boss.aimX * 80, y: boss.y + boss.aimY * 80 };
  const { player } = state;
  shootSting(state, at, Math.atan2(player.y - at.y, player.x - at.x), BOSS.parry.speed);
  events.push({ type: "wasp-queen-riposte", x: at.x, y: at.y });
}

/** Her guard takes a new formation. */
function form(boss: WaspQueen, formation: GuardFormation): void {
  if (boss.formation === formation) return;
  boss.formation = formation;
  boss.formationTicks = 0;
}

/** True if she can start this attack now: the fan and the phalanx need a guard. */
function canDo(state: GameState, next: WaspAttack): boolean {
  switch (next) {
    case "guard":
      return livingGuards(state).length <= WASP_GUARD.count / 2;
    case "fan":
    case "phalanx":
      return livingGuards(state).length > 0;
    case "cells":
    case "combo":
    case "volley":
    case "parry":
    case "walls":
      return true;
  }
}

/** Her next attack in the order of her phase. */
function nextAttack(state: GameState, boss: WaspQueen): WaspAttack {
  const { attacks } = phaseOf(boss);
  for (let tried = 0; tried < attacks.length; tried++) {
    const next = attacks[boss.attacks % attacks.length];
    boss.attacks += 1;
    if (next !== undefined && canDo(state, next)) return next;
  }
  return "combo";
}

/** She starts her next attack. */
function attack(state: GameState, boss: WaspQueen, events: SimEvent[]): void {
  boss.fired = 0;
  boss.rows = 0;
  const next = nextAttack(state, boss);
  // Her guard leaves her the stage for the duel.
  form(boss, next === "fan" || next === "phalanx" ? next : next === "combo" ? "parade" : "ring");
  switch (next) {
    case "combo":
      startAim(state, boss, events);
      return;
    case "volley":
      setState(boss, "curling");
      return;
    case "parry":
      setState(boss, "raising");
      events.push({ type: "wasp-queen-parry", x: boss.x, y: boss.y });
      return;
    case "cells":
      setState(boss, "conducting");
      events.push({ type: "wasp-queen-call", x: boss.x, y: boss.y });
      return;
    case "walls":
      startWall(state, boss);
      return;
    case "guard":
      callCells(boss);
      callGuard(state, phaseOf(boss).warnSeconds);
      setState(boss, "commanding");
      events.push({ type: "wasp-queen-call", x: boss.x, y: boss.y });
      return;
    case "fan":
    case "phalanx":
      setState(boss, "commanding");
      events.push({ type: "wasp-queen-call", x: boss.x, y: boss.y });
      return;
  }
}

/** The cells around her bulge and burst: her guard climbs out of them. */
function callCells(boss: WaspQueen): void {
  const cells = GUARD_CELLS.map((cell) => ({ ...cell, after: 0 }));
  boss.cells = bulge(boss.cells, cells, phaseOf(boss).warnSeconds, false);
}

/** The seconds that she stands and points for the command of her guard now. */
function commandSeconds(boss: WaspQueen): number {
  const { callSeconds, fanSeconds, phalanxSeconds } = BOSS.command;
  if (boss.formation === "fan") return fanSeconds;
  return boss.formation === "phalanx" ? phalanxSeconds : callSeconds;
}

/** She flies to the side from which she builds her wall. */
function startWall(state: GameState, boss: WaspQueen): void {
  // From the side that is far from Seven: he sees the wall come.
  boss.buildSide = boss.rows === 0 ? (state.player.x > 0 ? 1 : -1) : boss.buildSide === 1 ? -1 : 1;
  boss.fired = 0;
  setWay(boss, -boss.buildSide * BOSS.build.reach, BOSS.build.top);
  setState(boss, "building");
}

/** The seconds in which she flies to the start of the wall: longer for the first one. */
function toWallSeconds(boss: WaspQueen): number {
  return boss.rows === 0 ? BOSS.build.startSeconds : BOSS.build.nextSeconds;
}

/** She flies along the top of the field and lays one hexagon after the other. Returns true when the wall is complete. */
function build(state: GameState, boss: WaspQueen, events: SimEvent[]): boolean {
  const { buildSeconds, reach } = BOSS.build;
  const start = toWallSeconds(boss);
  const seconds = boss.stateTicks * TICK_SECONDS;
  boss.aimX = 0;
  boss.aimY = -1;
  if (seconds <= start) {
    moveOnWay(boss, start);
    return false;
  }
  const part = Math.min((seconds - start) / buildSeconds, 1);
  boss.x = boss.toX + boss.buildSide * 2 * reach * part;
  while (boss.fired < WALL_LENGTH) {
    const index = boss.buildSide === 1 ? boss.fired : WALL_LENGTH - 1 - boss.fired;
    if ((wallX(index) - boss.x) * boss.buildSide > 0) break;
    // All hexagons of the wall sink together.
    const left = buildSeconds * (1 - part) + PAPER_WALL.holdSeconds;
    layPaper(state, index, left, events);
    boss.fired += 1;
  }
  return part >= 1;
}

/** Her entrance in one tick: the cap, the cut, the climb, the salute and the cry. */
function enterHall(
  state: GameState,
  boss: WaspQueen,
  group: WaspQueenGroup,
  events: SimEvent[],
): void {
  if (boss.state === "waiting") {
    setState(boss, "entering");
    return;
  }
  if (boss.state !== "entering" && boss.state !== "noticing" && boss.state !== "rising") return;
  const next = floorEntrance(state, boss, boss.state, BOSS.entrance, BOSS.entrySeconds, group.top);
  if (next === boss.state) return;
  if (next === "noticing") events.push({ type: "wasp-queen-cut", x: boss.x, y: boss.y });
  if (next === "rising") events.push({ type: "wasp-queen-emerge", x: boss.x, y: boss.y });
  if (next !== "roar") {
    setState(boss, next);
    return;
  }
  // In a new try after a death, she does not salute again.
  if (state.round.again) {
    roar(boss, events);
    return;
  }
  setState(boss, "saluting");
  events.push({ type: "wasp-queen-salute", x: boss.x, y: boss.y });
}

/** The part of her cry of rage in which she slides back into the field, for example after a hit at the end of a lane. */
const SLIDE_SECONDS = 0.6;

/** Moves the wasp queen for one tick. */
export function moveWaspQueen(
  state: GameState,
  boss: WaspQueen,
  group: WaspQueenGroup,
  events: SimEvent[],
): void {
  followHit(boss);
  const { hoverSeconds, overlapSeconds, fans, patterns, beats, rows, warnSeconds } = phaseOf(boss);
  moveCells(state, boss, warnSeconds, events);
  boss.riposteTicks = Math.max(boss.riposteTicks - 1, 0);
  boss.formationTicks += 1;
  boss.ringTurn += WASP_GUARD.turnsPerSecond * 2 * Math.PI * TICK_SECONDS;
  switch (boss.state) {
    case "waiting":
    case "entering":
    case "noticing":
    case "rising":
      enterHall(state, boss, group, events);
      return;
    case "saluting":
      if (after(boss, BOSS.saluteSeconds)) roar(boss, events);
      return;
    case "roaring":
      if (after(boss, BOSS.roarSeconds)) startHover(boss, hoverSeconds);
      return;
    case "raging":
      moveOnWay(boss, SLIDE_SECONDS);
      if (after(boss, BOSS.rageSeconds)) startHover(boss, hoverSeconds);
      return;
    case "hovering":
      hover(state, boss, group);
      boss.attackTicks -= 1;
      if (boss.attackTicks <= 0) attack(state, boss, events);
      return;
    case "aiming":
      if (!isLaneLocked(boss)) aimLane(state, boss);
      if (boss.stateTicks < aimTicks(boss)) return;
      if (isFeint(boss)) {
        setState(boss, "feinting");
        events.push({ type: "wasp-queen-feint", x: boss.x, y: boss.y });
        return;
      }
      setState(boss, "lunging");
      events.push({ type: "wasp-queen-lunge", x: boss.x, y: boss.y });
      return;
    case "lunging":
      if (lunge(boss)) setState(boss, "recovering");
      return;
    case "feinting":
      if (twitch(boss)) nextStep(state, boss, group, events);
      return;
    case "recovering":
      if (after(boss, BOSS.lunge.restSeconds)) nextStep(state, boss, group, events);
      return;
    case "returning":
      faceSeven(state, boss);
      if (moveOnWay(boss, BOSS.lunge.backSeconds) >= 1) loseBreath(boss, BOSS.breath.comboSeconds);
      return;
    case "panting":
      faceSeven(state, boss);
      if (boss.stateTicks >= boss.breathTicks) startHover(boss, hoverSeconds);
      return;
    case "curling":
      hover(state, boss, group, 0.4);
      if (after(boss, boss.fired === 0 ? BOSS.volley.windSeconds : BOSS.volley.nextSeconds))
        shootFan(state, boss, events);
      return;
    case "stinging":
      if (!after(boss, BOSS.volley.afterSeconds)) return;
      if (boss.fired < fans) setState(boss, "curling");
      else startHover(boss, hoverSeconds);
      return;
    case "raising":
      faceSeven(state, boss);
      if (!after(boss, BOSS.parry.raiseSeconds)) return;
      boss.ripostes = 0;
      boss.riposteTicks = 0;
      setState(boss, "parrying");
      return;
    case "parrying":
      faceSeven(state, boss);
      if (!after(boss, BOSS.parry.holdSeconds)) return;
      // Nobody fell for it: she drops her guard for a moment.
      if (boss.ripostes === 0) loseBreath(boss, BOSS.breath.parrySeconds);
      else startHover(boss, hoverSeconds);
      return;
    case "conducting": {
      hover(state, boss, group, 0.3);
      if (!after(boss, BOSS.cells.raiseSeconds)) return;
      const pattern: CellPattern = patterns[boss.patterns % patterns.length] ?? "stripes";
      boss.patterns += 1;
      boss.dance = newDance(state, pattern, beats);
      startHover(boss, overlapSeconds);
      return;
    }
    case "building":
      if (!build(state, boss, events)) return;
      boss.rows += 1;
      if (boss.rows < rows) {
        startWall(state, boss);
        return;
      }
      setWay(boss, clamp(state.player.x, -SIDE, SIDE), group.top);
      startHover(boss, overlapSeconds);
      return;
    case "commanding":
      hover(state, boss, group, 0.4);
      if (!after(boss, commandSeconds(boss))) return;
      form(boss, "ring");
      startHover(boss, overlapSeconds);
      return;
  }
}

/** At a new phase, she jumps back to at least this height: Seven has room for the next attack. */
const RAGE_LOW = 130;

/**
 * After a hit: she flinches, and her parry gives the hit back. A new phase starts with a cry of rage, and with the first
 * attack of its order. Her cry ends her pattern of cells. With some phases, a drop falls for Seven.
 */
export function hurtWaspQueen(
  state: GameState,
  boss: WaspQueen,
  before: number,
  events: SimEvent[],
): void {
  flinch(boss, before, isOutOfBreath(boss));
  if (isParrying(boss)) riposte(state, boss, events);
  if (!nextPhase(boss, events)) return;
  boss.attacks = 0;
  boss.fired = 0;
  boss.patterns = 0;
  boss.dance = null;
  boss.cells = boss.cells.filter((cell) => cell.ticks >= cell.burstAt);
  form(boss, "ring");
  setWay(boss, clamp(boss.x, -SIDE, SIDE), clamp(boss.y, RAGE_LOW, 240));
  if (BOSS.helpPhases.includes(boss.phase)) dropHelp(state, boss.x, boss.y);
}

/** When the last wasp of her guard dies, she is shocked: her weak moment. But not in the middle of a lunge or a cry. */
export function guardDied(state: GameState, id: number): void {
  if (livingGuards(state).some((guard) => guard.id !== id)) return;
  const boss = state.enemies.find((enemy): enemy is WaspQueen => enemy.kind === "waspqueen");
  if (boss === undefined || (boss.state !== "hovering" && boss.state !== "commanding")) return;
  loseBreath(boss, BOSS.breath.shockSeconds);
}

/** How far she is out of her cell: 0 in it, 1 in the air. For the view. */
export function climbed(boss: WaspQueen): number {
  return isUnderCap(boss) ? 0 : smooth(boss.up);
}

/** Her death: a shower of pollen. */
export function waspQueenDied(state: GameState, boss: WaspQueen): void {
  dropShower(state, boss.x, boss.y, BOSS.lootClumps);
}
