import {
  GIANT_CUTTER as BOSS,
  type GiantCutterAttack,
  type GiantCutterGroup,
  type GiantCutterPhase,
} from "../content/minibosses.ts";
import {
  entryStart,
  flinch,
  followHit,
  isShielded,
  newBossParts,
  nextPhase,
  roar,
} from "./boss.ts";
import { setState, ticksOf, type Circle, type Point } from "./enemy-helpers.ts";
import type { SimEvent } from "./events.ts";
import { FIELD, TICK_SECONDS } from "./field.ts";
import { floorEntrance, moveOnWay } from "./floor-entrance.ts";
import { bladeBends, newLeafBlade } from "./leafblades.ts";
import { dropShower } from "./loot.ts";
import { random } from "./random.ts";
import type { Enemy, GameState, GiantCutter } from "./state.ts";

/**
 * The giant leafcutter, a prototype of a mini boss: her entrance on her pile of leaves, her glide on her line, her two
 * attacks (the throw of leaf blades, the whirl) and her three phases. See `GIANT_CUTTER` in `content/minibosses.ts`.
 */

/** Adds the giant leafcutter of a boss fight to the list. She waits over the field. */
export function addGiantCutter(_group: GiantCutterGroup, enemies: Enemy[]): void {
  const start = entryStart(BOSS);
  enemies.push({
    kind: "giantcutter",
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
    attacks: 0,
    fired: 0,
    fromX: 0,
    fromY: 0,
    toX: 0,
    toY: 0,
    up: 0,
    markX: 0,
    markY: 0,
    spin: 0,
    ring: 0,
    leg: 0,
    endX: 0,
    endY: 0,
    ...newBossParts(BOSS.hitPoints),
  });
}

/** The rules of her phase now. */
function phaseOf(boss: GiantCutter): GiantCutterPhase {
  return BOSS.phases[boss.phase];
}

/** True while nothing can hurt her: in her entrance (also while she rises) and her cries. */
export function isCutterUntouchable(boss: GiantCutter): boolean {
  return isShielded(boss) || boss.state === "rising";
}

/** True while her weak spot is open: she whets her jaws after her throw, or she is dizzy after her whirl. */
export function isCutterOpen(boss: GiantCutter): boolean {
  return boss.state === "whetting" || boss.state === "dizzy";
}

/** True while the ring of her whirl turns around her: it catches each shot. */
export function isRingUp(boss: GiantCutter): boolean {
  return boss.state === "spinning" || boss.state === "whirling";
}

/** True while no weapon hurts her: in her entrance, her cries, and while her ring catches the shots. */
export function isCutterShielded(boss: GiantCutter): boolean {
  return isCutterUntouchable(boss) || isRingUp(boss);
}

/**
 * The radius in which the weapons hit her: in her whirl, the outer edge of her ring. There her ring catches the shots,
 * the beam and the bursts.
 */
export function cutterTargetRadius(boss: GiantCutter): number {
  if (!isRingUp(boss)) return BOSS.radius;
  return Math.max(BOSS.radius, BOSS.whirl.reach * boss.ring + BOSS.whirl.pieceRadius);
}

/**
 * The part of the damage of a hit that she takes: none in her cries and in her whirl, much on her weak spot, little
 * else.
 */
export function cutterDamage(boss: GiantCutter, damage: number): number {
  if (isCutterShielded(boss)) return 0;
  return damage * (isCutterOpen(boss) ? BOSS.openDamage : BOSS.closedDamage);
}

/** The length of her cry now, or null: her roar at her entrance and her cry of rage at a new phase. */
export function cutterCry(boss: GiantCutter): number | null {
  switch (boss.state) {
    case "roaring":
      return BOSS.roarSeconds;
    case "raging":
      return BOSS.rageSeconds;
    case "waiting":
    case "entering":
    case "noticing":
    case "rising":
    case "gliding":
    case "winding":
    case "throwing":
    case "whetting":
    case "spinning":
    case "whirling":
    case "dizzy":
    case "returning":
      return null;
  }
}

/** A number between `low` and `high`. */
function within(value: number, low: number, high: number): number {
  return Math.min(Math.max(value, low), high);
}

/** The farthest that she goes to the side. */
const SIDE = FIELD.width / 2 - BOSS.edge;

/** The ticks of her wind-up: shorter for the next volley in a row. */
function windTicks(boss: GiantCutter): number {
  const { windSeconds, nextWindSeconds } = BOSS.throw;
  return ticksOf(boss.fired === 0 ? windSeconds : nextWindSeconds);
}

/**
 * The mark of her throw for the view: the place where her blades meet, and the part of her wind-up that is over (0 to
 * 1; 1 while the blades fly). Null at other times.
 */
export function throwMark(boss: GiantCutter): (Point & { part: number }) | null {
  if (boss.state === "winding") {
    return { x: boss.markX, y: boss.markY, part: Math.min(boss.stateTicks / windTicks(boss), 1) };
  }
  if (boss.state === "throwing") return { x: boss.markX, y: boss.markY, part: 1 };
  return null;
}

/** The pieces of leaf that circle around her in her whirl: each one hurts Seven. None at other times. */
export function whirlPieces(boss: GiantCutter): Circle[] {
  if (boss.state !== "spinning" && boss.state !== "whirling") return [];
  const { pieces } = phaseOf(boss);
  const reach = BOSS.whirl.reach * boss.ring;
  return Array.from({ length: pieces }, (_, index) => {
    const angle = boss.spin + (index / pieces) * 2 * Math.PI;
    return {
      x: boss.x + Math.cos(angle) * reach,
      y: boss.y + Math.sin(angle) * reach,
      radius: BOSS.whirl.pieceRadius,
    };
  });
}

/** The distance that the bot keeps from her: out of the ring of her whirl. Null at other times. */
export function cutterKeep(boss: GiantCutter): number | null {
  if (boss.state !== "spinning" && boss.state !== "whirling") return null;
  return BOSS.whirl.reach + BOSS.whirl.pieceRadius + 80;
}

/** Her jaws: the blades come out of them. */
function jaws(boss: GiantCutter): Point {
  return { x: boss.x, y: boss.y + BOSS.mouthY };
}

/** She glides to a new place on her line, at least `least` from her place: her next attack comes at its end. */
function startGlide(state: GameState, boss: GiantCutter, group: GiantCutterGroup): void {
  const { least } = BOSS.glide;
  let toX = (random(state) * 2 - 1) * SIDE;
  if (Math.abs(toX - boss.x) < least) toX = boss.x > 0 ? boss.x - least : boss.x + least;
  boss.fromX = boss.x;
  boss.fromY = boss.y;
  boss.toX = within(toX, -SIDE, SIDE);
  boss.toY = group.top;
  setState(boss, "gliding");
}

/** Her glide in one tick, with a little bob. Returns true at its end. */
function glide(state: GameState, boss: GiantCutter): boolean {
  const part = moveOnWay(boss, phaseOf(boss).glideSeconds);
  const { bob, bobPerSecond } = BOSS.glide;
  boss.y += Math.sin(state.tick * TICK_SECONDS * 2 * Math.PI * bobPerSecond) * bob;
  return part >= 1;
}

/** She fans out her blades: the mark of her throw is at the place of Seven now. */
function startWind(state: GameState, boss: GiantCutter): void {
  boss.markX = state.player.x;
  boss.markY = state.player.y;
  setState(boss, "winding");
}

/** A volley of leaf blades from her jaws: they fly in arcs from both sides to the mark. */
function throwBlades(state: GameState, boss: GiantCutter, events: SimEvent[]): void {
  const from = jaws(boss);
  const mark = { x: boss.markX, y: boss.markY };
  for (const bend of bladeBends(phaseOf(boss).blades, BOSS.throw.bend)) {
    state.enemies.push(newLeafBlade(state.nextId, from, mark, bend));
    state.nextId += 1;
  }
  boss.fired += 1;
  events.push({ type: "blade-throw", x: from.x, y: from.y });
}

/** The end of her whirl: twice as many pieces of leaf as in her ring fly off, away from her, all around. */
function burstRing(state: GameState, boss: GiantCutter, events: SimEvent[]): void {
  const { flySpeed, flyRadius, reach } = BOSS.whirl;
  const count = phaseOf(boss).pieces * 2;
  for (let index = 0; index < count; index++) {
    const angle = boss.spin + (index / count) * 2 * Math.PI;
    const x = boss.x + Math.cos(angle) * reach * boss.ring;
    const y = boss.y + Math.sin(angle) * reach * boss.ring;
    state.drops.push({
      x,
      y,
      prevX: x,
      prevY: y,
      speedX: Math.cos(angle) * flySpeed,
      speedY: Math.sin(angle) * flySpeed,
      radius: flyRadius,
      look: "leaf",
    });
  }
  boss.ring = 0;
  events.push({ type: "whirl-burst", x: boss.x, y: boss.y });
}

/** Her next attack in the order of her phase. */
function attack(state: GameState, boss: GiantCutter, events: SimEvent[]): void {
  const { attacks } = phaseOf(boss);
  const next: GiantCutterAttack = attacks[boss.attacks % attacks.length] ?? "throw";
  boss.attacks += 1;
  boss.fired = 0;
  switch (next) {
    case "throw":
      startWind(state, boss);
      return;
    case "whirl":
      setState(boss, "spinning");
      events.push({ type: "whirl-spin", x: boss.x, y: boss.y });
      return;
  }
}

/** True when the time of the state is over: `seconds` after its start. */
function after(boss: GiantCutter, seconds: number): boolean {
  return boss.stateTicks >= ticksOf(seconds);
}

/** Her ring turns. */
function turnRing(boss: GiantCutter): void {
  boss.spin += BOSS.whirl.turnsPerSecond * 2 * Math.PI * TICK_SECONDS;
}

/**
 * Her sweep: first down to her side of the field, at the height of Seven, then across the whole field to the other
 * side. A sweep from the middle goes to the side away from Seven first.
 */
function startSweep(state: GameState, boss: GiantCutter): void {
  const { sweepX, above, lowest, highest } = BOSS.whirl;
  const side = boss.x === 0 ? (state.player.x > 0 ? -1 : 1) : Math.sign(boss.x);
  const y = within(state.player.y + above, lowest, highest);
  boss.fromX = boss.x;
  boss.fromY = boss.y;
  boss.toX = side * sweepX;
  boss.toY = y;
  boss.endX = -side * sweepX;
  boss.endY = y;
  boss.leg = 0;
  setState(boss, "whirling");
}

/** Her sweep in one tick, at her speed on each part of its way. Returns true at its end. */
function sweep(boss: GiantCutter): boolean {
  const way = Math.hypot(boss.toX - boss.fromX, boss.toY - boss.fromY);
  if (moveOnWay(boss, way / BOSS.whirl.speed) < 1) return false;
  if (boss.leg > 0) return true;
  // The first part is over: now across the field.
  boss.leg = 1;
  boss.fromX = boss.x;
  boss.fromY = boss.y;
  boss.toX = boss.endX;
  boss.toY = boss.endY;
  boss.stateTicks = 0;
  return false;
}

/** After she is dizzy: she flies back up to her line. */
function startReturn(boss: GiantCutter, group: GiantCutterGroup): void {
  boss.fromX = boss.x;
  boss.fromY = boss.y;
  boss.toX = within(boss.x, -SIDE, SIDE);
  boss.toY = group.top;
  setState(boss, "returning");
}

/** Her entrance in one tick: she sits on the floor, sees Seven, lifts off and cries out. */
function enterArena(
  state: GameState,
  boss: GiantCutter,
  group: GiantCutterGroup,
  events: SimEvent[],
): void {
  if (boss.state === "waiting") {
    setState(boss, "entering");
    return;
  }
  if (boss.state !== "entering" && boss.state !== "noticing" && boss.state !== "rising") return;
  const next = floorEntrance(state, boss, boss.state, BOSS.entrance, BOSS.entrySeconds, group.top);
  if (next === "roar") roar(boss, events);
  else if (next !== boss.state) setState(boss, next);
}

/** Moves the giant leafcutter for one tick. */
export function moveGiantCutter(
  state: GameState,
  boss: GiantCutter,
  group: GiantCutterGroup,
  events: SimEvent[],
): void {
  followHit(boss);
  const { volleys } = phaseOf(boss);
  switch (boss.state) {
    case "waiting":
    case "entering":
    case "noticing":
    case "rising":
      enterArena(state, boss, group, events);
      return;
    case "roaring":
      if (after(boss, BOSS.roarSeconds)) startGlide(state, boss, group);
      return;
    case "raging":
      if (after(boss, BOSS.rageSeconds)) startGlide(state, boss, group);
      return;
    case "gliding":
      if (glide(state, boss)) attack(state, boss, events);
      return;
    case "winding":
      if (boss.stateTicks < windTicks(boss)) return;
      throwBlades(state, boss, events);
      setState(boss, "throwing");
      return;
    case "throwing":
      if (!after(boss, BOSS.throw.afterSeconds)) return;
      if (boss.fired < volleys) startWind(state, boss);
      else setState(boss, "whetting");
      return;
    case "whetting":
      if (after(boss, BOSS.throw.whetSeconds)) startGlide(state, boss, group);
      return;
    case "spinning":
      turnRing(boss);
      boss.ring = Math.min(boss.stateTicks / ticksOf(BOSS.whirl.spinSeconds), 1);
      if (boss.ring >= 1) startSweep(state, boss);
      return;
    case "whirling":
      turnRing(boss);
      if (!sweep(boss)) return;
      burstRing(state, boss, events);
      setState(boss, "dizzy");
      return;
    case "dizzy":
      if (after(boss, BOSS.whirl.dizzySeconds)) startReturn(boss, group);
      return;
    case "returning":
      if (moveOnWay(boss, BOSS.whirl.backSeconds) >= 1) startGlide(state, boss, group);
      return;
  }
}

/**
 * While her ring turns, it catches each hit: the place where it catches it, at the side of the ring to Seven. Null at
 * other times. A caught hit does nothing to her: no damage, no flinch, no sound of a hit (`hurt()` in `hits.ts`).
 */
export function ringCatch(state: GameState, boss: GiantCutter): Point | null {
  if (!isRingUp(boss)) return null;
  const angle = Math.atan2(state.player.y - boss.y, state.player.x - boss.x);
  const reach = Math.max(BOSS.whirl.reach * boss.ring, BOSS.radius * 0.6);
  return { x: boss.x + Math.cos(angle) * reach, y: boss.y + Math.sin(angle) * reach };
}

/** After a hit: she flinches. A new phase starts with a cry of rage, and with the first attack of its order. */
export function hurtGiantCutter(boss: GiantCutter, before: number, events: SimEvent[]): void {
  flinch(boss, before, isCutterOpen(boss));
  if (!nextPhase(boss, events)) return;
  boss.attacks = 0;
  // Her cry stops her whirl: the pieces fall away.
  boss.ring = 0;
}

/** Her death: a shower of pollen. */
export function giantCutterDied(state: GameState, boss: GiantCutter): void {
  dropShower(state, boss.x, boss.y, BOSS.lootClumps);
}
