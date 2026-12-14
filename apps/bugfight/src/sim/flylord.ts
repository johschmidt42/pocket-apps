import {
  CREAM_GLOB,
  FLYLORD as BOSS,
  type FlylordAttack,
  type FlylordGroup,
  type FlylordPhase,
} from "../content/flylord.ts";
import {
  entryStart,
  flinch,
  followHit,
  isShielded,
  newBossParts,
  nextPhase,
  roar,
} from "./boss.ts";
import { callCourtiers } from "./courtiers.ts";
import { globsHurt, moveGlobs, newGlob, pushCream, splashRing } from "./cream-globs.ts";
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
import { dashWay, followWay, isWayOver, rollWay } from "./flylord-ways.ts";
import { dropHelp, dropShower } from "./loot.ts";
import { rollPupae } from "./pupae.ts";
import { random } from "./random.ts";
import { PLAYER_HIT_RADIUS, type Enemy, type Flylord, type GameState } from "./state.ts";

/**
 * The Lord of the Flies, the first mini boss of chapter 3: his entrance on the cake, his fat, his meals, his heavy
 * attacks while he is fat, his fast ones while he is thin, and his three phases. See `FLYLORD` in `content/flylord.ts`.
 * His ways are in `flylord-ways.ts`, his cream in `cream-globs.ts`, his helpers in `courtiers.ts` and `pupae.ts`.
 */

/** Adds the Lord of the Flies of a boss fight to the list. He waits over the field. */
export function addFlylord(_group: FlylordGroup, enemies: Enemy[]): void {
  const start = entryStart(BOSS);
  enemies.push({
    kind: "flylord",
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
    fat: 1,
    // He eats in the middle of his cake: his back is to Seven.
    aimX: 0,
    aimY: 1,
    attackTicks: 0,
    courses: 0,
    heavy: 0,
    fast: 0,
    fired: 0,
    markX: 0,
    markY: 0,
    path: [],
    leg: 0,
    stopTicks: 0,
    spin: 0,
    jerkX: 0,
    jerkTicks: 0,
    fireTicks: 0,
    choke: 0,
    crumbTicks: 0,
    meals: 0,
    globs: [],
    fromX: 0,
    fromY: 0,
    toX: 0,
    toY: 0,
    up: 0,
    ...newBossParts(BOSS.hitPoints),
  });
}

/** The rules of his phase now. */
function phaseOf(boss: Flylord): FlylordPhase {
  return BOSS.phases[boss.phase];
}

/** The Lord of the Flies in the field, if there is one. */
export function flylordOf(state: GameState): Flylord | undefined {
  return state.enemies.find((enemy): enemy is Flylord => enemy.kind === "flylord");
}

/** The radius of his body now: it grows with his fat. */
export function flylordRadius(boss: Flylord): number {
  return BOSS.radius + (BOSS.fatRadius - BOSS.radius) * boss.fat;
}

/** True while nothing can hurt him: in his entrance (also while he flies to his line) and his cries. */
export function isFlylordUntouchable(boss: Flylord): boolean {
  return isShielded(boss) || boss.state === "rising";
}

/** The states of his weak moments. */
const OPEN: ReadonlySet<Flylord["state"]> = new Set(["flat", "dizzy", "choking", "sick"]);

/** True while he is in his weak moment: he lies flat, he is dizzy, or his meal comes up. */
export function isFlylordOpen(boss: Flylord): boolean {
  return OPEN.has(boss.state);
}

/** The part of the damage of a hit that he takes: his fat is a cushion. */
export function flylordDamage(boss: Flylord, damage: number): number {
  if (isFlylordUntouchable(boss)) return 0;
  if (isFlylordOpen(boss)) return damage * BOSS.openDamage;
  return damage * (BOSS.thinDamage + (BOSS.fatDamage - BOSS.thinDamage) * boss.fat);
}

/** The length of his cry now, or null: his cry at his entrance and his cry of rage at a new phase. */
export function flylordCry(boss: Flylord): number | null {
  if (boss.state === "roaring") return BOSS.roarSeconds;
  return boss.state === "raging" ? BOSS.rageSeconds : null;
}

/** True while his body does not hurt: in his entrance and his cries, and high in the air in his belly flop. */
export function isFlylordHarmless(boss: Flylord): boolean {
  return isFlylordUntouchable(boss) || boss.state === "leaping";
}

/** His head: it reaches out of the circle of his body. It does not while he rolls. */
export function flylordParts(boss: Flylord): Circle[] {
  if (boss.state === "rolling") return [];
  const { reach, perFat, radius } = BOSS.head;
  const far = reach + perFat * boss.fat;
  return [{ x: boss.x + boss.aimX * far, y: boss.y + boss.aimY * far, radius }];
}

/** The place of his mouth now. */
function mouthAt(boss: Flylord): Point {
  const far = BOSS.head.reach + BOSS.head.perFat * boss.fat + 20;
  return { x: boss.x + boss.aimX * far, y: boss.y + boss.aimY * far };
}

/** True while his belly flop lands on Seven, or one of his blobs of cream bursts on him. */
export function flylordStrikes(state: GameState): boolean {
  const boss = flylordOf(state);
  if (boss === undefined) return false;
  const { player } = state;
  const { hitSeconds, reach } = BOSS.flop;
  const lands = boss.state === "flat" && boss.stateTicks < ticksOf(hitSeconds);
  const far = Math.hypot(player.x - boss.x, player.y - boss.y);
  return (lands && far < reach + PLAYER_HIT_RADIUS * 0.5) || globsHurt(state, boss);
}

/** The ticks in which he crouches: shorter for the next jump in a row. */
function squatTicks(boss: Flylord): number {
  const { squatSeconds, nextSquatSeconds } = BOSS.flop;
  return ticksOf(boss.fired === 0 ? squatSeconds : nextSquatSeconds);
}

/** True when the mark of his belly flop is fixed: in the last part of the jump. */
export function isFlopLocked(boss: Flylord): boolean {
  const { flightSeconds, lockPart } = BOSS.flop;
  return boss.state === "leaping" && boss.stateTicks >= ticksOf(flightSeconds * lockPart);
}

/**
 * The mark of his belly flop for the view and the bot: its middle, the part of the warning that is over (0 to 1), and
 * true when it is fixed. Null at other times.
 */
export function flopMark(boss: Flylord): (Point & { part: number; locked: boolean }) | null {
  if (boss.state !== "squatting" && boss.state !== "leaping") return null;
  const squat = squatTicks(boss);
  const passed = boss.state === "leaping" ? squat + boss.stateTicks : boss.stateTicks;
  const part = Math.min(passed / (squat + ticksOf(BOSS.flop.flightSeconds)), 1);
  return { x: boss.markX, y: boss.markY, part, locked: isFlopLocked(boss) };
}

/** How high he is in his jump now: 0 on the ground, 1 at the top. */
export function flopHeight(boss: Flylord): number {
  if (boss.state !== "leaping") return 0;
  const part = Math.min(boss.stateTicks / ticksOf(BOSS.flop.flightSeconds), 1);
  return 4 * part * (1 - part);
}

/** How much fire his meal got already: 0 for none, 1 when he chokes. The view paints his cheeks with it. */
export function chokePart(boss: Flylord): number {
  if (boss.state === "choking") return 1;
  return boss.state === "eating" ? Math.min(boss.choke / ticksOf(BOSS.meal.chokeSeconds), 1) : 0;
}

/** The states in which his attack goes through the field: the bot gets out of its way, and does not follow him. */
const ON_THE_WAY: ReadonlySet<Flylord["state"]> = new Set(["leaping", "rolling", "dashing"]);

/** True while the bot does not take him as its target. */
export function botIgnoresFlylord(boss: Flylord): boolean {
  return isFlylordUntouchable(boss) || ON_THE_WAY.has(boss.state);
}

/** The distance that the bot keeps from his middle. In his attacks, `bot-flylord.ts` knows better. */
export function flylordKeep(boss: Flylord): number | null {
  if (isFlylordHarmless(boss) || ON_THE_WAY.has(boss.state)) return null;
  return flylordRadius(boss) + BOSS.hover.keep;
}

/** The farthest that he hovers to the side. */
const SIDE = FIELD.width / 2 - BOSS.hover.edge;

/** He turns his head to Seven, at most `turn` to the side of straight down. */
function faceSeven(state: GameState, boss: Flylord): void {
  const { player } = state;
  const { turn } = BOSS.hover;
  const angle = clamp(Math.atan2(player.x - boss.x, Math.max(boss.y - player.y, 1)), -turn, turn);
  boss.aimX = Math.sin(angle);
  boss.aimY = -Math.cos(angle);
}

/** True while his heavy attacks come: he is fat enough. */
export function isFat(boss: Flylord): boolean {
  return boss.fat >= BOSS.fat.heavyFrom;
}

/** A new place for his jerks: up to `jerk` beside Seven. */
function newJerk(state: GameState, boss: Flylord): void {
  boss.jerkX = (random(state) * 2 - 1) * BOSS.hover.jerk;
  boss.jerkTicks = ticksOf(BOSS.hover.jerkSeconds);
}

/** He flies over Seven for one tick: slowly after him while he is fat, with jerks while he is thin. */
function hover(state: GameState, boss: Flylord, group: FlylordGroup): void {
  const { fatSpeed, thinSpeed } = BOSS.hover;
  const fat = isFat(boss);
  boss.jerkTicks -= 1;
  if (!fat && boss.jerkTicks <= 0) newJerk(state, boss);
  const step = (fat ? fatSpeed : thinSpeed) * TICK_SECONDS;
  const beside = fat ? 0 : boss.jerkX;
  boss.x += clamp(clamp(state.player.x + beside, -SIDE, SIDE) - boss.x, -step, step);
  boss.y += clamp(group.top + Math.abs(beside) * 0.15 - boss.y, -step, step);
  faceSeven(state, boss);
}

/** He flies over Seven: his next attack comes after the pause of his phase. */
function startHover(boss: Flylord): void {
  setState(boss, "hovering");
  boss.attackTicks = ticksOf(phaseOf(boss).hoverSeconds);
}

/** His way from his place now to a point, for `moveOnWay()`. */
function setWay(boss: Flylord, toX: number, toY: number): void {
  boss.fromX = boss.x;
  boss.fromY = boss.y;
  boss.toX = toX;
  boss.toY = toY;
}

/** He flies back to his line. */
function startReturn(boss: Flylord, group: FlylordGroup): void {
  setWay(boss, clamp(boss.x, -SIDE, SIDE), group.top);
  setState(boss, "returning");
}

/** True when the time of the state is over: `seconds` after its start. */
function after(boss: Flylord, seconds: number): boolean {
  return boss.stateTicks >= ticksOf(seconds);
}

/** He is hungry: he turns over in the flight and lands on his cake. */
function startMeal(boss: Flylord): void {
  setWay(boss, BOSS.cake.x, BOSS.cake.eatY);
  boss.courses = 0;
  setState(boss, "landing");
}

/** He sits on the cake: the meal starts, and his court comes out of the cake. */
function startEating(state: GameState, boss: Flylord, events: SimEvent[]): void {
  boss.choke = 0;
  boss.fireTicks = 0;
  boss.crumbTicks = ticksOf(BOSS.meal.crumbSeconds);
  boss.meals += 1;
  setState(boss, "eating");
  events.push({ type: "flylord-land", x: boss.x, y: boss.y });
  events.push({ type: "flylord-clap", x: boss.x, y: boss.y });
  callCourtiers(state, boss, phaseOf(boss).courtiers);
}

/** One tick of his meal: he gets fatter, drops fall off his mouth, and fire makes him choke. */
function eat(state: GameState, boss: Flylord, events: SimEvent[]): void {
  const { crumbSeconds, crumbSpeed, crumbRadius, crumbSpread, chokeSeconds } = BOSS.meal;
  const { eatSeconds } = phaseOf(boss);
  faceSeven(state, boss);
  boss.fat = Math.min(boss.fat + TICK_SECONDS / eatSeconds, 1);
  if (boss.fireTicks > 0) boss.choke += 1;
  if (boss.choke >= ticksOf(chokeSeconds)) {
    setState(boss, "choking");
    events.push({ type: "flylord-choke", x: boss.x, y: boss.y });
    return;
  }
  boss.crumbTicks -= 1;
  if (boss.crumbTicks <= 0) {
    boss.crumbTicks = ticksOf(crumbSeconds);
    const at = mouthAt(boss);
    const { player } = state;
    const angle = Math.atan2(player.y - at.y, player.x - at.x);
    const beside = (random(state) * 2 - 1) * crumbSpread;
    pushCream(state, at, angle + beside, crumbSpeed, crumbRadius);
    events.push({ type: "flylord-slurp", ...at });
  }
  if (!after(boss, eatSeconds)) return;
  setState(boss, "burping");
  events.push({ type: "flylord-burp", ...mouthAt(boss) });
}

/** The part of his weak moment after a meal in which the cream comes up: then he is thin. */
const SPEW_SECONDS = 0.6;

/** One tick of the second part of his cry of rage: he sucks in a piece of his cake and is fat again at its end. */
function gorge(boss: Flylord): void {
  const seconds = BOSS.rageSeconds * (1 - BOSS.gorgeFrom) * 0.85;
  boss.fat = Math.min(boss.fat + TICK_SECONDS / seconds, 1);
}

/** The mark of his belly flop follows Seven. */
function aimFlop(state: GameState, boss: Flylord): void {
  const { lowest, highest } = BOSS.flop;
  boss.markX = clamp(state.player.x, -FIELD.width / 2 + 90, FIELD.width / 2 - 90);
  boss.markY = clamp(state.player.y, lowest, highest);
}

/** He lands on his belly: cream splashes to all sides. */
function landFlop(state: GameState, boss: Flylord, events: SimEvent[]): void {
  const { splash, splashSpeed, splashRadius, reach, loses } = BOSS.flop;
  boss.fired += 1;
  boss.fat = Math.max(boss.fat - loses, 0);
  setState(boss, "flat");
  splashRing(state, boss, splash, splashSpeed, splashRadius, reach * 0.8, random(state) * Math.PI);
  events.push({ type: "flylord-flop", x: boss.x, y: boss.y });
}

/** He rolls for one tick. At each wall, drops of cream fly off into the field. Returns true at the end of his way. */
function roll(state: GameState, boss: Flylord, events: SimEvent[]): boolean {
  const { speed, splash, splashArc, splashSpeed } = BOSS.roll;
  const side = Math.sign(boss.x - boss.prevX) || 1;
  boss.spin += ((speed * TICK_SECONDS) / flylordRadius(boss)) * side;
  if (!followWay(boss, speed)) return false;
  if (isWayOver(boss)) return true;
  const wall = boss.x > 0 ? 1 : -1;
  const at = { x: boss.x + wall * flylordRadius(boss) * 0.7, y: boss.y };
  for (let number = 0; number < splash; number++) {
    const part = splash > 1 ? number / (splash - 1) - 0.5 : 0;
    const angle = (wall > 0 ? Math.PI : 0) + part * splashArc;
    pushCream(state, at, angle, splashSpeed, BOSS.flop.splashRadius);
  }
  events.push({ type: "flylord-bounce", ...at });
  return false;
}

/** He spits a blob: the first one at Seven, the others beside him, all around. */
function lob(state: GameState, boss: Flylord, events: SimEvent[]): void {
  const { least, most } = BOSS.lob;
  const { player } = state;
  const angle = (boss.fired * 2.4 + boss.heavy) % (2 * Math.PI);
  const far = boss.fired === 0 ? 0 : least + (most - least) * random(state);
  const to = { x: player.x + Math.cos(angle) * far, y: player.y + Math.sin(angle) * far * 0.7 };
  const from = mouthAt(boss);
  boss.globs.push(newGlob(from, to));
  boss.fired += 1;
  events.push({ type: "flylord-lob", ...from });
}

/** He darts along his zigzag for one tick: he stops at each corner for a moment. Returns true at its end. */
function dash(boss: Flylord, events: SimEvent[]): boolean {
  const { speed, cornerSeconds } = BOSS.dash;
  const next = boss.path[boss.leg];
  if (next !== undefined) aimAt(boss, next);
  if (boss.stopTicks > 0) {
    boss.stopTicks -= 1;
    if (boss.stopTicks === 0) events.push({ type: "flylord-dash", x: boss.x, y: boss.y });
    return false;
  }
  if (!followWay(boss, speed)) return false;
  boss.stopTicks = ticksOf(cornerSeconds);
  return isWayOver(boss);
}

/** He jerks to a new place for his next aimed drop. */
function startAim(state: GameState, boss: Flylord): void {
  newJerk(state, boss);
  setState(boss, "aiming");
}

/** He spits at Seven from his place now. */
function spit(state: GameState, boss: Flylord, events: SimEvent[]): void {
  const { speed, radius, fan, apart } = BOSS.spit;
  const at = mouthAt(boss);
  const angle = Math.atan2(state.player.y - at.y, state.player.x - at.x);
  const count = fan[boss.phase];
  for (let number = 0; number < count; number++) {
    pushCream(state, at, angle + (number - (count - 1) / 2) * apart, speed, radius);
  }
  boss.fired += 1;
  events.push({ type: "flylord-spit", ...at });
}

/** His next attack: the next one in the list for his body now. Thus no attack comes two times in a row. */
function nextAttack(boss: Flylord): FlylordAttack {
  const { fat, thin } = phaseOf(boss);
  if (isFat(boss)) {
    boss.heavy += 1;
    return fat[(boss.heavy - 1) % fat.length] ?? "flop";
  }
  boss.fast += 1;
  return thin[(boss.fast - 1) % thin.length] ?? "dash";
}

/** He is still full: he does not eat yet. */
const FULL = 0.72;

/** His next attack, or a meal when he is hungry. */
function attack(state: GameState, boss: Flylord, group: FlylordGroup, events: SimEvent[]): void {
  const phase = phaseOf(boss);
  if (boss.courses >= phase.courses && boss.fat < FULL) {
    startMeal(boss);
    return;
  }
  const next = nextAttack(boss);
  boss.courses += 1;
  boss.fired = 0;
  boss.leg = 0;
  switch (next) {
    case "flop":
      aimFlop(state, boss);
      setState(boss, "squatting");
      return;
    case "roll":
      boss.path = rollWay(state, boss, phase.walls, flylordRadius(boss), group.top);
      setState(boss, "tucking");
      return;
    case "lob":
      setState(boss, "gulping");
      return;
    case "dash":
      boss.path = dashWay(state, boss, phase.corners, group.top);
      setState(boss, "twitching");
      return;
    case "spit":
      startAim(state, boss);
      return;
    case "pupae":
      setState(boss, "knocking");
      events.push({ type: "flylord-knock", x: boss.x, y: boss.y });
      return;
  }
}

/** His entrance in one tick: he eats, sees Seven, turns round, flies to his line and cries out. */
function enterArena(
  state: GameState,
  boss: Flylord,
  group: FlylordGroup,
  events: SimEvent[],
): void {
  if (boss.state === "waiting") {
    setState(boss, "entering");
    return;
  }
  if (boss.state !== "entering" && boss.state !== "noticing" && boss.state !== "rising") return;
  const next = floorEntrance(state, boss, boss.state, BOSS.entrance, BOSS.entrySeconds, group.top);
  if (next === "noticing" && boss.state === "entering") faceSeven(state, boss);
  if (next === "roar") roar(boss, events);
  else if (next !== boss.state) setState(boss, next);
}

/** In his cry of rage, he slides back into the field for this time, for example from a corner of his dash. */
const SLIDE_SECONDS = 0.6;

/** Moves the Lord of the Flies for one tick. */
export function moveFlylord(
  state: GameState,
  boss: Flylord,
  group: FlylordGroup,
  events: SimEvent[],
): void {
  followHit(boss);
  moveGlobs(state, boss, events);
  const phase = phaseOf(boss);
  switch (boss.state) {
    case "waiting":
    case "entering":
    case "noticing":
    case "rising":
      enterArena(state, boss, group, events);
      return;
    case "roaring":
      if (after(boss, BOSS.roarSeconds)) startHover(boss);
      return;
    case "raging":
      moveOnWay(boss, SLIDE_SECONDS);
      faceSeven(state, boss);
      if (after(boss, BOSS.rageSeconds * BOSS.gorgeFrom)) gorge(boss);
      if (after(boss, BOSS.rageSeconds)) startReturn(boss, group);
      return;
    case "hovering":
      hover(state, boss, group);
      boss.attackTicks -= 1;
      if (boss.attackTicks <= 0) attack(state, boss, group, events);
      return;
    case "returning":
      faceSeven(state, boss);
      boss.up = Math.max(boss.up, moveOnWay(boss, BOSS.flop.backSeconds));
      if (boss.up >= 1 && after(boss, BOSS.flop.backSeconds)) startHover(boss);
      return;
    case "landing":
      boss.up = 1 - smooth(moveOnWay(boss, BOSS.meal.landSeconds));
      faceSeven(state, boss);
      if (after(boss, BOSS.meal.landSeconds)) startEating(state, boss, events);
      return;
    case "eating":
      boss.fireTicks -= 1;
      eat(state, boss, events);
      return;
    case "burping":
      if (after(boss, BOSS.meal.burpSeconds)) startReturn(boss, group);
      return;
    case "choking":
      if (!after(boss, BOSS.meal.chokingSeconds)) return;
      setState(boss, "sick");
      events.push({ type: "flylord-spew", ...mouthAt(boss) });
      return;
    case "sick":
      boss.fat = Math.max(boss.fat - TICK_SECONDS / SPEW_SECONDS, 0);
      if (after(boss, BOSS.meal.sickSeconds)) startReturn(boss, group);
      return;
    case "squatting":
      aimFlop(state, boss);
      faceSeven(state, boss);
      if (boss.stateTicks < squatTicks(boss)) return;
      setWay(boss, boss.markX, boss.markY);
      setState(boss, "leaping");
      events.push({ type: "flylord-jump", x: boss.x, y: boss.y });
      return;
    case "leaping":
      if (!isFlopLocked(boss)) aimFlop(state, boss);
      boss.toX = boss.markX;
      boss.toY = boss.markY;
      if (moveOnWay(boss, BOSS.flop.flightSeconds) >= 1) landFlop(state, boss, events);
      return;
    case "flat":
      if (boss.fired < phase.flops) {
        if (after(boss, BOSS.flop.nextFlatSeconds)) setState(boss, "squatting");
      } else if (after(boss, BOSS.flop.flatSeconds)) startReturn(boss, group);
      return;
    case "tucking":
      if (!after(boss, BOSS.roll.tuckSeconds)) return;
      setState(boss, "rolling");
      events.push({ type: "flylord-roll", x: boss.x, y: boss.y });
      return;
    case "rolling":
      if (!roll(state, boss, events)) return;
      boss.spin = 0;
      setState(boss, "dizzy");
      return;
    case "dizzy":
      if (after(boss, BOSS.roll.dizzySeconds)) startHover(boss);
      return;
    case "gulping":
      faceSeven(state, boss);
      if (after(boss, BOSS.lob.gulpSeconds)) setState(boss, "lobbing");
      return;
    case "lobbing":
      faceSeven(state, boss);
      if (boss.fired < phase.globs) {
        if (after(boss, BOSS.lob.everySeconds * boss.fired)) lob(state, boss, events);
      } else if (after(boss, BOSS.lob.everySeconds * phase.globs + BOSS.lob.afterSeconds))
        startHover(boss);
      return;
    case "twitching":
      if (!after(boss, BOSS.dash.twitchSeconds)) return;
      boss.stopTicks = 0;
      setState(boss, "dashing");
      events.push({ type: "flylord-dash", x: boss.x, y: boss.y });
      return;
    case "dashing":
      if (dash(boss, events)) startHover(boss);
      return;
    case "aiming":
      hover(state, boss, group);
      if (!after(boss, BOSS.spit.aimSeconds)) return;
      spit(state, boss, events);
      if (boss.fired < phase.shots) startAim(state, boss);
      else setState(boss, "spitting");
      return;
    case "spitting":
      if (after(boss, BOSS.spit.afterSeconds)) startHover(boss);
      return;
    case "knocking":
      faceSeven(state, boss);
      if (after(boss, BOSS.knock.knockSeconds) && boss.fired === 0) {
        boss.fired = 1;
        rollPupae(state, phase.pupae);
      }
      if (after(boss, BOSS.knock.knockSeconds + BOSS.knock.afterSeconds)) startHover(boss);
      return;
  }
}

/** At a new phase, he flies back to at least this height: Seven has room for the next attack. */
const RAGE_LOW = 110;

/**
 * After a hit: he flinches, and he loses fat. While he eats, the hit is fire on his meal. A new phase starts with a cry of
 * rage: he sucks in a big piece of his cake and is fat again. At phase 2 he loses his crown, at phase 3 his collar, and
 * a drop falls for Seven.
 */
export function hurtFlylord(
  state: GameState,
  boss: Flylord,
  before: number,
  events: SimEvent[],
): void {
  flinch(boss, before, isFlylordOpen(boss));
  boss.fat = Math.max(boss.fat - Math.max(before - boss.hitPoints, 0) / BOSS.fat.hitPoints, 0);
  if (boss.state === "eating") boss.fireTicks = ticksOf(BOSS.meal.fireSeconds);
  if (!nextPhase(boss, events)) return;
  boss.heavy = 0;
  boss.fast = 0;
  boss.courses = 0;
  boss.fired = 0;
  boss.path = [];
  boss.spin = 0;
  boss.globs = boss.globs.filter((glob) => glob.ticks >= ticksOf(CREAM_GLOB.flightSeconds));
  setWay(boss, clamp(boss.x, -SIDE, SIDE), clamp(boss.y, RAGE_LOW, 230));
  if (boss.phase === 2) {
    events.push({ type: "flylord-crown", x: boss.x, y: boss.y });
    return;
  }
  events.push({ type: "flylord-collar", x: boss.x, y: boss.y });
  dropHelp(state, boss.x, boss.y);
}

/** His death: a shower of pollen. */
export function flylordDied(state: GameState, boss: Flylord): void {
  dropShower(state, boss.x, boss.y, BOSS.lootClumps);
}

/** The line of his dash while he darts: the view turns him at once to it. Null at other times. */
export function flylordLine(boss: Flylord): Heading | null {
  return boss.state === "dashing" ? boss : null;
}
