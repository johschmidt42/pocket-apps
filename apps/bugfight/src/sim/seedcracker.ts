import {
  SEED_CRACKER as BOSS,
  type SeedCrackerAttack,
  type SeedCrackerGroup,
  type SeedCrackerPhase,
} from "../content/enemies.ts";
import { newBigSeed, tossAngles } from "./bigseeds.ts";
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
import { setState, ticksOf, type Heading, type Point } from "./enemy-helpers.ts";
import type { SimEvent } from "./events.ts";
import { FIELD, TICK_SECONDS } from "./field.ts";
import { dropShower } from "./loot.ts";
import { random } from "./random.ts";
import type { Enemy, GameState, SeedCracker } from "./state.ts";

/**
 * The seed cracker, the mini boss of chapter 1: its entrance, its line, its four attacks and its three phases. See
 * `SEED_CRACKER` in `content/enemies.ts`.
 */

/** Adds the seed cracker of a boss fight to the list. It waits over the field. */
export function addSeedCracker(_group: SeedCrackerGroup, enemies: Enemy[]): void {
  const start = entryStart(BOSS);
  enemies.push({
    kind: "seedcracker",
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
    lift: 0,
    up: 0,
    ...newBossParts(BOSS.hitPoints),
  });
}

/** The rules of its phase now. */
function phaseOf(boss: SeedCracker): SeedCrackerPhase {
  return BOSS.phases[boss.phase];
}

/** True while nothing can hurt it: in its entrance (also while it rises off its pile) and its cries. */
export function isSeedCrackerUntouchable(boss: SeedCracker): boolean {
  return isShielded(boss) || boss.state === "rising";
}

/** True while its weak spot is open: it squeezes a seed (its head is down), or it is dazed after its leap. */
export function isSeedCrackerOpen(boss: SeedCracker): boolean {
  return boss.state === "squeezing" || boss.state === "dazed";
}

/** The part of the damage of a hit that it takes: none in its cries, much on its weak spot, little else. */
export function seedCrackerDamage(boss: SeedCracker, damage: number): number {
  if (isSeedCrackerUntouchable(boss)) return 0;
  return damage * (isSeedCrackerOpen(boss) ? BOSS.openDamage : BOSS.closedDamage);
}

/** True while its body does not hurt Seven: in its cries, and in the air of its leap (it is over him). */
export function isSeedCrackerHarmless(boss: SeedCracker): boolean {
  return isSeedCrackerUntouchable(boss) || boss.state === "leaping";
}

/** The length of its cry now, or null: its roar at its entrance and its cry of rage at a new phase. */
export function seedCrackerCry(boss: SeedCracker): number | null {
  switch (boss.state) {
    case "roaring":
      return BOSS.roarSeconds;
    case "raging":
      return BOSS.rageSeconds;
    case "waiting":
    case "entering":
    case "noticing":
    case "rising":
    case "hovering":
    case "squeezing":
    case "cracked":
    case "winding":
    case "tossed":
    case "slamming":
    case "shaking":
    case "crouching":
    case "leaping":
    case "dazed":
    case "returning":
      return null;
  }
}

/**
 * The mark of its leap while it aims and jumps: the place where it lands, and the part of its aim and its jump that is
 * over (0 to 1). The view draws it on the floor. Null at other times.
 */
export function leapMark(boss: SeedCracker): (Point & { part: number }) | null {
  const aim = ticksOf(BOSS.leap.aimSeconds);
  const total = aim + ticksOf(BOSS.leap.flightSeconds);
  if (boss.state === "crouching")
    return { x: boss.toX, y: boss.toY, part: boss.stateTicks / total };
  if (boss.state === "leaping") {
    return { x: boss.toX, y: boss.toY, part: Math.min((aim + boss.stateTicks) / total, 1) };
  }
  return null;
}

/**
 * The line of its leap while it aims and jumps: from its place to the mark. The bot gets out of the line, and thus off
 * the mark. Null at other times.
 */
export function leapLine(boss: SeedCracker): Heading | null {
  if (boss.state !== "crouching" && boss.state !== "leaping") return null;
  const dx = boss.toX - boss.x;
  const dy = boss.toY - boss.y;
  const length = Math.hypot(dx, dy);
  if (length < 1) return { x: boss.x, y: boss.y, aimX: 0, aimY: -1 };
  return { x: boss.x, y: boss.y, aimX: dx / length, aimY: dy / length };
}

/** A number between `low` and `high`. */
function within(value: number, low: number, high: number): number {
  return Math.min(Math.max(value, low), high);
}

/** The farthest that it goes to the side. */
const SIDE = FIELD.width / 2 - BOSS.edge;

/** On its line: it hovers, the next attack comes after the wait of its phase. */
function startHover(boss: SeedCracker): void {
  setState(boss, "hovering");
  boss.attackTicks = ticksOf(phaseOf(boss).waitSeconds);
}

/**
 * It hovers on its line: it follows Seven to the side at the speed of its phase, and it climbs back to its line when it
 * is under it (after a cry in its leap). It bobs a little. Returns true when it is on its line: only then its next
 * attack comes nearer.
 */
function hover(state: GameState, boss: SeedCracker, group: SeedCrackerGroup): boolean {
  const { bob, bobPerSecond, climb, near } = BOSS.hover;
  const step = phaseOf(boss).follow * TICK_SECONDS;
  boss.x = within(boss.x + within(state.player.x - boss.x, -step, step), -SIDE, SIDE);
  const line = group.top + Math.sin(state.tick * TICK_SECONDS * 2 * Math.PI * bobPerSecond) * bob;
  const up = climb * TICK_SECONDS;
  boss.y += within(line - boss.y, -up, up);
  return Math.abs(boss.y - group.top) <= near;
}

/** The part of a fan for the item `index` of `count`: from -0.5 (one side) to 0.5 (the other side), 0 alone. */
function spreadPart(index: number, count: number): number {
  return count > 1 ? index / (count - 1) - 0.5 : 0;
}

/** Its jaws, with the seed: the shards and the big seeds come out of them. */
function jaws(boss: SeedCracker): Point {
  return { x: boss.x, y: boss.y + BOSS.mouthY };
}

/** One shard: from a point, in a direction (radians), at a speed. */
function addDrop(state: GameState, at: Point, angle: number, speed: number, radius: number): void {
  state.drops.push({
    x: at.x,
    y: at.y,
    prevX: at.x,
    prevY: at.y,
    speedX: Math.cos(angle) * speed,
    speedY: Math.sin(angle) * speed,
    radius,
  });
}

/** A fan of shards from its jaws at Seven. */
function crack(state: GameState, boss: SeedCracker, events: SimEvent[]): void {
  const { shards } = phaseOf(boss);
  const at = jaws(boss);
  const middle = Math.atan2(state.player.y - at.y, state.player.x - at.x);
  for (let shard = 0; shard < shards; shard++) {
    const { shardSpeed, shardRadius, arc } = BOSS.crack;
    addDrop(state, at, middle + spreadPart(shard, shards) * arc, shardSpeed, shardRadius);
  }
  boss.fired += 1;
  events.push({ type: "seed-crack", x: at.x, y: at.y });
}

/** Its big seeds fly at Seven, always down: one, or two a little apart. */
function toss(state: GameState, boss: SeedCracker, events: SimEvent[]): void {
  const { seeds } = phaseOf(boss);
  const at = jaws(boss);
  const aim = Math.atan2(state.player.y - at.y, state.player.x - at.x);
  for (const angle of tossAngles(aim, seeds, BOSS.toss.spread)) {
    state.enemies.push(newBigSeed(state.nextId, at, angle));
    state.nextId += 1;
  }
  events.push({ type: "seed-toss", x: at.x, y: at.y });
}

/** A row of grains from the top edge, across the field, with one gap near Seven. */
function rainRow(state: GameState, boss: SeedCracker): void {
  const { spacing, gap, gapReach, grainRadius } = BOSS.rain;
  const half = FIELD.width / 2;
  const gapX = within(state.player.x + (random(state) * 2 - 1) * gapReach, -half + gap, half - gap);
  const top = FIELD.height / 2 + grainRadius;
  for (let x = -half + spacing / 2; x < half; x += spacing) {
    if (Math.abs(x - gapX) < gap / 2) continue;
    const speedY = -phaseOf(boss).rainSpeed;
    state.drops.push({
      x,
      y: top,
      prevX: x,
      prevY: top,
      speedX: 0,
      speedY,
      radius: grainRadius,
      look: "grain",
    });
  }
  boss.fired += 1;
}

/** Its landing: a ring of shards out of its place. */
function landRing(state: GameState, boss: SeedCracker, events: SimEvent[]): void {
  const { ringShards, ringSpeed } = BOSS.leap;
  const start = random(state) * 2 * Math.PI;
  for (let shard = 0; shard < ringShards; shard++) {
    const angle = start + (shard / ringShards) * 2 * Math.PI;
    addDrop(state, boss, angle, ringSpeed, BOSS.crack.shardRadius);
  }
  events.push({ type: "leap-land", x: boss.x, y: boss.y });
}

/** The mark of a leap: under Seven, in the field, but not too low. */
function aimLeap(state: GameState, boss: SeedCracker): void {
  boss.fromX = boss.x;
  boss.fromY = boss.y;
  boss.toX = within(state.player.x, -FIELD.width / 2 + BOSS.radius, FIELD.width / 2 - BOSS.radius);
  boss.toY = Math.max(state.player.y, BOSS.leap.lowest);
}

/** After a cry in the air of its leap, its size sinks back in this time. */
const LIFT_FADE_SECONDS = 0.3;

/** Its next attack in the order of its phase. */
function attack(state: GameState, boss: SeedCracker): void {
  const { attacks } = phaseOf(boss);
  const next: SeedCrackerAttack = attacks[boss.attacks % attacks.length] ?? "crack";
  boss.attacks += 1;
  boss.fired = 0;
  switch (next) {
    case "crack":
      setState(boss, "squeezing");
      return;
    case "toss":
      setState(boss, "winding");
      return;
    case "rain":
      setState(boss, "slamming");
      return;
    case "leap":
      aimLeap(state, boss);
      setState(boss, "crouching");
      return;
  }
}

/** A smooth way from 0 to 1: slow at the start and at the end. */
function smooth(part: number): number {
  return part * part * (3 - 2 * part);
}

/**
 * It moves on its way from its start (`fromX`, `fromY`) to its end (`toX`, `toY`): the part of the time `seconds` that
 * is over, slow at the start and at the end. Returns the part, from 0 to 1.
 */
function moveOnWay(boss: SeedCracker, seconds: number): number {
  const part = Math.min(boss.stateTicks / ticksOf(seconds), 1);
  const way = smooth(part);
  boss.x = boss.fromX + (boss.toX - boss.fromX) * way;
  boss.y = boss.fromY + (boss.toY - boss.fromY) * way;
  return part;
}

/** Its jump to the mark: an arc toward the camera, slow at its top. At the end it lands. */
function leap(state: GameState, boss: SeedCracker, events: SimEvent[]): void {
  const part = moveOnWay(boss, BOSS.leap.flightSeconds);
  boss.lift = Math.sin(Math.PI * part);
  if (part < 1) return;
  boss.lift = 0;
  landRing(state, boss, events);
  setState(boss, "dazed");
}

/** After its daze: it flies back up to its line. */
function startReturn(boss: SeedCracker, group: SeedCrackerGroup): void {
  boss.fromX = boss.x;
  boss.fromY = boss.y;
  boss.toX = within(boss.x, -SIDE, SIDE);
  boss.toY = group.top;
  setState(boss, "returning");
}

/** Its way back up to its line. Returns true at its end. */
function goBack(boss: SeedCracker): boolean {
  return moveOnWay(boss, BOSS.leap.backSeconds) >= 1;
}

/** The times of its entrance in seconds: the first time, or short in a new try after a death (`again`). */
export function seedCrackerEntrance(state: GameState): {
  arrival: number;
  unaware: number;
  notice: number;
  rise: number;
} {
  const { unawareSeconds, noticeSeconds, riseSeconds, again } = BOSS.entrance;
  if (state.round.again) {
    return {
      arrival: 0,
      unaware: again.unawareSeconds,
      notice: again.noticeSeconds,
      rise: again.riseSeconds,
    };
  }
  return {
    arrival: BOSS.entrySeconds,
    unaware: unawareSeconds,
    notice: noticeSeconds,
    rise: riseSeconds,
  };
}

/**
 * Its entrance in one tick: it sits on its pile, which comes with the ground in the arrival, and cracks grains. Then
 * it sees Seven, lifts off and flies up to its line, and cries out.
 */
function enterArena(
  state: GameState,
  boss: SeedCracker,
  group: SeedCrackerGroup,
  events: SimEvent[],
): void {
  const times = seedCrackerEntrance(state);
  const { pileY } = BOSS.entrance;
  const seconds = boss.stateTicks * TICK_SECONDS;
  if (boss.state === "waiting") {
    setState(boss, "entering");
    return;
  }
  if (boss.state === "entering") {
    boss.x = 0;
    boss.y = pileY + (times.arrival > 0 ? arrivalLeft(seconds) : 0);
    if (seconds >= times.arrival + times.unaware) setState(boss, "noticing");
    return;
  }
  if (boss.state === "noticing") {
    boss.y = pileY;
    if (seconds < times.notice) return;
    boss.fromX = boss.x;
    boss.fromY = pileY;
    boss.toX = boss.x;
    boss.toY = group.top;
    setState(boss, "rising");
    return;
  }
  boss.up = moveOnWay(boss, times.rise);
  if (boss.up >= 1) roar(boss, events);
}

/** True when the time of the state is over: `seconds` after its start. */
function after(boss: SeedCracker, seconds: number): boolean {
  return boss.stateTicks >= ticksOf(seconds);
}

/** Moves the seed cracker for one tick. */
export function moveSeedCracker(
  state: GameState,
  boss: SeedCracker,
  group: SeedCrackerGroup,
  events: SimEvent[],
): void {
  followHit(boss);
  // A cry in the air of its leap: it sinks back to its size, it does not jump to it.
  if (boss.state !== "leaping")
    boss.lift = Math.max(boss.lift - TICK_SECONDS / LIFT_FADE_SECONDS, 0);
  const { fans, rows } = phaseOf(boss);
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
      if (after(boss, BOSS.rageSeconds)) startHover(boss);
      return;
    case "hovering":
      // Under its line (after a cry in its leap), it climbs back first: no attack comes from low in the field.
      if (!hover(state, boss, group)) return;
      boss.attackTicks -= 1;
      if (boss.attackTicks <= 0) attack(state, boss);
      return;
    case "squeezing":
      if (!after(boss, BOSS.crack.squeezeSeconds)) return;
      crack(state, boss, events);
      setState(boss, "cracked");
      return;
    case "cracked": {
      const { fanGapSeconds, afterSeconds } = BOSS.crack;
      if (boss.fired < fans && after(boss, boss.fired * fanGapSeconds)) crack(state, boss, events);
      if (after(boss, afterSeconds + (fans - 1) * fanGapSeconds)) startHover(boss);
      return;
    }
    case "winding":
      if (!after(boss, BOSS.toss.windSeconds)) return;
      toss(state, boss, events);
      setState(boss, "tossed");
      return;
    case "tossed":
      if (after(boss, BOSS.toss.afterSeconds)) startHover(boss);
      return;
    case "slamming":
      if (!after(boss, BOSS.rain.slamSeconds)) return;
      rainRow(state, boss);
      events.push({ type: "seed-slam", x: boss.x, y: boss.y });
      setState(boss, "shaking");
      return;
    case "shaking": {
      const { rowGapSeconds, afterSeconds } = BOSS.rain;
      if (boss.fired < rows && after(boss, boss.fired * rowGapSeconds)) rainRow(state, boss);
      if (after(boss, afterSeconds + (rows - 1) * rowGapSeconds)) startHover(boss);
      return;
    }
    case "crouching":
      if (!after(boss, BOSS.leap.aimSeconds)) return;
      setState(boss, "leaping");
      events.push({ type: "boss-leap", x: boss.x, y: boss.y });
      return;
    case "leaping":
      leap(state, boss, events);
      return;
    case "dazed":
      if (after(boss, BOSS.leap.dazedSeconds)) startReturn(boss, group);
      return;
    case "returning":
      if (goBack(boss)) startHover(boss);
      return;
  }
}

/** After a hit: it flinches. A new phase starts with a cry of rage, and with the first attack of its order. */
export function hurtSeedCracker(boss: SeedCracker, before: number, events: SimEvent[]): void {
  flinch(boss, before, isSeedCrackerOpen(boss));
  if (!nextPhase(boss, events)) return;
  boss.attacks = 0;
}

/** Its death: a shower of pollen. */
export function seedCrackerDied(state: GameState, boss: SeedCracker): void {
  dropShower(state, boss.x, boss.y, BOSS.lootClumps);
}
