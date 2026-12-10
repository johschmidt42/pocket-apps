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
import { setState, ticksOf, type Circle, type Heading, type Point } from "./enemy-helpers.ts";
import type { SimEvent } from "./events.ts";
import { FIELD, TICK_SECONDS } from "./field.ts";
import { floorEntrance, moveOnWay } from "./floor-entrance.ts";
import { dropShower } from "./loot.ts";
import { random } from "./random.ts";
import type { Enemy, GameState, GiantCutter } from "./state.ts";

/**
 * The giant leafcutter, a prototype of a mini boss: her entrance, her glide on her line, her three attacks (the
 * scissor cut, the wall of leaves, the whirl) and her three phases. See `GIANT_CUTTER` in `content/minibosses.ts`.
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
    cutX: 0,
    cutY: 0,
    aimX: 0,
    aimY: -1,
    gapX: 0,
    spin: 0,
    ring: 0,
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

/** True while her weak spot is open: her jaws stick after her cuts, or she is dizzy after her whirl. */
export function isCutterOpen(boss: GiantCutter): boolean {
  return boss.state === "stuck" || boss.state === "dizzy";
}

/** The part of the damage of a hit that she takes: none in her cries, much on her weak spot, little else. */
export function cutterDamage(boss: GiantCutter, damage: number): number {
  if (isCutterUntouchable(boss)) return 0;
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
    case "aiming":
    case "cutting":
    case "stuck":
    case "shredding":
    case "walling":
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

/** A cut reaches this far out of the field: its line ends out of sight. */
const CUT_BEYOND = 60;

/** The length of a cut: from its start to the edge of the field (and a little more), along its line. */
function cutLength(from: Point, aimX: number, aimY: number): number {
  const halfWidth = FIELD.width / 2 + CUT_BEYOND;
  const halfHeight = FIELD.height / 2 + CUT_BEYOND;
  const reach = (place: number, aim: number, half: number) =>
    aim === 0 ? Infinity : ((aim > 0 ? half : -half) - place) / aim;
  return Math.max(Math.min(reach(from.x, aimX, halfWidth), reach(from.y, aimY, halfHeight)), 0);
}

/**
 * The line of her cut while she aims and cuts: from her jaws in a fixed direction. The bot gets out of it. Null at other
 * times.
 */
export function cutLine(boss: GiantCutter): Heading | null {
  if (boss.state !== "aiming" && boss.state !== "cutting") return null;
  return { x: boss.cutX, y: boss.cutY, aimX: boss.aimX, aimY: boss.aimY };
}

/**
 * The mark of her cut for the view: its line, its length, the part of the aim that is over (0 to 1), and true while the
 * cut hurts. Null at other times.
 */
export function cutMark(
  boss: GiantCutter,
): (Heading & { length: number; part: number; cutting: boolean }) | null {
  const line = cutLine(boss);
  if (line === null) return null;
  const cutting = boss.state === "cutting";
  const part = cutting ? 1 : Math.min(boss.stateTicks / aimTicks(boss), 1);
  return { ...line, length: cutLength(line, line.aimX, line.aimY), part, cutting };
}

/** The ticks of her aim: shorter for the next cut in a row. */
function aimTicks(boss: GiantCutter): number {
  const { aimSeconds, nextAimSeconds } = BOSS.cut;
  return ticksOf(boss.fired === 0 ? aimSeconds : nextAimSeconds);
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

/** The circles along the line of her cut while it hurts. None at other times. */
function cutCircles(boss: GiantCutter): Circle[] {
  if (boss.state !== "cutting") return [];
  const { width } = BOSS.cut;
  const length = cutLength({ x: boss.cutX, y: boss.cutY }, boss.aimX, boss.aimY);
  const count = Math.ceil(length / width) + 1;
  return Array.from({ length: count }, (_, index) => ({
    x: boss.cutX + boss.aimX * index * width,
    y: boss.cutY + boss.aimY * index * width,
    radius: width,
  }));
}

/** The parts of her attacks that hurt Seven, besides her body: her cut and the pieces of her whirl. */
export function cutterParts(boss: GiantCutter): Circle[] {
  return [...cutCircles(boss), ...whirlPieces(boss)];
}

/** The distance that the bot keeps from her: out of the ring of her whirl. Null at other times. */
export function cutterKeep(boss: GiantCutter): number | null {
  if (boss.state !== "spinning" && boss.state !== "whirling") return null;
  return BOSS.whirl.reach + BOSS.whirl.pieceRadius + 80;
}

/** Her jaws: the cuts come out of them. */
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

/** She aims a cut: from her jaws through the place of Seven now. */
function aimCut(state: GameState, boss: GiantCutter): void {
  const from = jaws(boss);
  const dx = state.player.x - from.x;
  const dy = state.player.y - from.y;
  const length = Math.hypot(dx, dy);
  boss.cutX = from.x;
  boss.cutY = from.y;
  boss.aimX = length < 1 ? 0 : dx / length;
  boss.aimY = length < 1 ? -1 : dy / length;
  setState(boss, "aiming");
}

/** The middle of the gap of a wall: near Seven, and for a second wall at least `shift` from the gap of the first. */
function gapOf(state: GameState, boss: GiantCutter): number {
  const { gap, gapReach, shift } = BOSS.wall;
  const half = FIELD.width / 2 - gap / 2;
  let gapX = state.player.x + (random(state) * 2 - 1) * gapReach;
  if (boss.fired > 0 && Math.abs(gapX - boss.gapX) < shift) {
    gapX = boss.gapX > 0 ? boss.gapX - shift : boss.gapX + shift;
  }
  return within(gapX, -half, half);
}

/** A wall of leaf pieces from the top edge, across the field, with one gap. */
function wallRow(state: GameState, boss: GiantCutter): void {
  const { spacing, gap, pieceRadius } = BOSS.wall;
  const half = FIELD.width / 2;
  const gapX = gapOf(state, boss);
  const top = FIELD.height / 2 + pieceRadius;
  const speedY = -phaseOf(boss).wallSpeed;
  for (let x = -half + spacing / 2; x < half; x += spacing) {
    if (Math.abs(x - gapX) < gap / 2) continue;
    state.drops.push({
      x,
      y: top,
      prevX: x,
      prevY: top,
      speedX: 0,
      speedY,
      radius: pieceRadius,
      look: "leaf",
    });
  }
  boss.gapX = gapX;
  boss.fired += 1;
}

/** The end of her whirl: the pieces of leaf fly off, away from her. */
function burstRing(state: GameState, boss: GiantCutter, events: SimEvent[]): void {
  const { flySpeed } = BOSS.whirl;
  for (const piece of whirlPieces(boss)) {
    const angle = Math.atan2(piece.y - boss.y, piece.x - boss.x);
    state.drops.push({
      x: piece.x,
      y: piece.y,
      prevX: piece.x,
      prevY: piece.y,
      speedX: Math.cos(angle) * flySpeed,
      speedY: Math.sin(angle) * flySpeed,
      radius: BOSS.wall.pieceRadius,
      look: "leaf",
    });
  }
  boss.ring = 0;
  events.push({ type: "whirl-burst", x: boss.x, y: boss.y });
}

/** Her next attack in the order of her phase. */
function attack(state: GameState, boss: GiantCutter, events: SimEvent[]): void {
  const { attacks } = phaseOf(boss);
  const next: GiantCutterAttack = attacks[boss.attacks % attacks.length] ?? "cut";
  boss.attacks += 1;
  boss.fired = 0;
  switch (next) {
    case "cut":
      aimCut(state, boss);
      return;
    case "wall":
      setState(boss, "shredding");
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

/** She cuts her way down to Seven: to a place a little over him, no lower than `lowest`. */
function startDive(state: GameState, boss: GiantCutter): void {
  const { above, lowest } = BOSS.whirl;
  boss.fromX = boss.x;
  boss.fromY = boss.y;
  boss.toX = within(state.player.x, -FIELD.width / 2 + BOSS.radius, FIELD.width / 2 - BOSS.radius);
  boss.toY = Math.max(state.player.y + above, lowest);
  setState(boss, "whirling");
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
  const { cuts, walls } = phaseOf(boss);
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
    case "aiming":
      if (boss.stateTicks < aimTicks(boss)) return;
      setState(boss, "cutting");
      events.push({ type: "scissor-cut", x: boss.cutX, y: boss.cutY });
      return;
    case "cutting":
      if (!after(boss, BOSS.cut.cutSeconds)) return;
      boss.fired += 1;
      if (boss.fired < cuts) aimCut(state, boss);
      else setState(boss, "stuck");
      return;
    case "stuck":
      if (after(boss, BOSS.cut.stuckSeconds)) startGlide(state, boss, group);
      return;
    case "shredding":
      if (!after(boss, BOSS.wall.shredSeconds)) return;
      wallRow(state, boss);
      events.push({ type: "leaf-wall", x: boss.x, y: boss.y });
      setState(boss, "walling");
      return;
    case "walling": {
      const { wallGapSeconds, afterSeconds } = BOSS.wall;
      if (boss.fired < walls && after(boss, boss.fired * wallGapSeconds)) wallRow(state, boss);
      if (after(boss, afterSeconds + (walls - 1) * wallGapSeconds)) startGlide(state, boss, group);
      return;
    }
    case "spinning":
      turnRing(boss);
      boss.ring = Math.min(boss.stateTicks / ticksOf(BOSS.whirl.spinSeconds), 1);
      if (boss.ring >= 1) startDive(state, boss);
      return;
    case "whirling":
      turnRing(boss);
      if (moveOnWay(boss, BOSS.whirl.diveSeconds) < 1) return;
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
