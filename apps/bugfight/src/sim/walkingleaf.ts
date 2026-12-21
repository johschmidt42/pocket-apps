import {
  WALKING_LEAF as BOSS,
  type WalkingLeafAttack,
  type WalkingLeafGroup,
  type WalkingLeafPhase,
} from "../content/walkingleaf.ts";
import {
  entryStart,
  flinch,
  followHit,
  isShielded,
  newBossParts,
  nextPhase,
  roar,
} from "./boss.ts";
import { setState, ticksOf, type Point } from "./enemy-helpers.ts";
import type { SimEvent } from "./events.ts";
import { FIELD, TICK_SECONDS } from "./field.ts";
import { floorEntrance, moveOnWay } from "./floor-entrance.ts";
import { dropShower } from "./loot.ts";
import { random } from "./random.ts";
import type { Enemy, GameState, WalkingLeaf } from "./state.ts";
import { blowAway, blownLeaf, leavesOf, newEgg, restLeaves } from "./walkingleaf-brood.ts";
import { aimOf, drift, hidePlaces, onCurve, sendTo, swayOf } from "./walkingleaf-hide.ts";

/**
 * The Walking Leaf, the first mini boss of chapter 6: her entrance as a leaf among leaves, her walk on her line, her
 * four attacks (the hide, the gust of dry leaves, the clutch of eggs, the glide) and her three phases. See
 * `WALKING_LEAF` in `content/walkingleaf.ts`.
 */

const { hide, gust, eggs, glide, walk } = BOSS;

/** The farthest that she goes to the side. */
const SIDE = walk.side;
/** Her head is this far in front of her middle: the dry leaves fly from there. Her eggs come from her back end. */
const HEAD = 70;
const TAIL = 82;
/** The mark of her glide stays this far in the field. */
const MARK_EDGE = 90;

/** Adds the Walking Leaf of a boss fight to the list. She waits over the field. */
export function addWalkingLeaf(_group: WalkingLeafGroup, enemies: Enemy[]): void {
  const start = entryStart(BOSS);
  enemies.push({
    kind: "walkingleaf",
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
    aimX: 0,
    aimY: -1,
    attacks: 0,
    fired: 0,
    fromX: 0,
    fromY: 0,
    toX: 0,
    toY: 0,
    up: 0,
    markX: 0,
    markY: 0,
    lift: 0,
    hideTicks: 0,
    shuffles: 0,
    homeX: 0,
    homeY: 0,
    bend: 0,
    spin: 0.35,
    turn: 0.35,
    ...newBossParts(BOSS.hitPoints),
  });
}

/** The rules of her phase now. */
function phaseOf(boss: WalkingLeaf): WalkingLeafPhase {
  return BOSS.phases[boss.phase];
}

/** True while nothing can hurt her: in her entrance (also while she stands up) and her cries. */
export function isLeafUntouchable(boss: WalkingLeaf): boolean {
  return isShielded(boss) || boss.state === "rising";
}

/** True while she hides as a leaf among the leaves: a hit finds her. */
export function isHiding(boss: WalkingLeaf): boolean {
  return boss.state === "gathering" || boss.state === "hiding" || boss.state === "shuffling";
}

/** True in her weak moments: startled after a hit found her, or flat on the floor after her glide. */
export function isLeafOpen(boss: WalkingLeaf): boolean {
  return boss.state === "startled" || boss.state === "landed";
}

/** The part of the damage of a hit that she takes: none in her cries, more in her weak moments. */
export function walkingLeafDamage(boss: WalkingLeaf, damage: number): number {
  if (isLeafUntouchable(boss)) return 0;
  if (boss.state === "startled") return damage * BOSS.damage.startled;
  if (boss.state === "landed") return damage * BOSS.damage.landed;
  return damage * BOSS.damage.normal;
}

/**
 * The bot needs this long to find her in her hide, as a player who watches the tells. The bot knows where she is. Thus it
 * waits this long before it shoots at her.
 */
const BOT_SEARCH_SECONDS = 2.2;

/** True while the bot does not shoot at her: in her cries, while she runs to her place, and early in her hide. */
export function botSkipsLeaf(boss: WalkingLeaf): boolean {
  if (isLeafUntouchable(boss) || boss.state === "gathering" || boss.state === "shuffling")
    return true;
  return boss.state === "hiding" && boss.stateTicks < ticksOf(BOT_SEARCH_SECONDS);
}

/** True while her body does not hurt Seven: in her entrance, while she hides, and high in her glide. */
export function isLeafHarmless(boss: WalkingLeaf): boolean {
  return isLeafUntouchable(boss) || isHiding(boss) || boss.lift > 0.3;
}

/** True while her landing hurts: just after she lands. */
function isLanding(boss: WalkingLeaf): boolean {
  return boss.state === "landed" && boss.stateTicks < ticksOf(glide.hitSeconds);
}

/** The radius of her body that hurts Seven: larger in her landing. */
export function walkingLeafRadius(boss: WalkingLeaf): number {
  return isLanding(boss) ? glide.reach : BOSS.radius;
}

/** The length of her cry now, or null: her roar at her entrance and her cry of rage at a new phase. */
export function walkingLeafCry(boss: WalkingLeaf): number | null {
  switch (boss.state) {
    case "roaring":
      return BOSS.roarSeconds;
    case "raging":
      return BOSS.rageSeconds;
    case "waiting":
    case "entering":
    case "noticing":
    case "rising":
    case "walking":
    case "gathering":
    case "hiding":
    case "shuffling":
    case "startled":
    case "winding":
    case "throwing":
    case "curling":
    case "flicking":
    case "lifting":
    case "gliding":
    case "landed":
    case "returning":
      return null;
  }
}

/** A number between `low` and `high`. */
function within(value: number, low: number, high: number): number {
  return Math.min(Math.max(value, low), high);
}

/** True when the time of the state is over: `seconds` after its start. */
function after(boss: WalkingLeaf, seconds: number): boolean {
  return boss.stateTicks >= ticksOf(seconds);
}

/** She turns her head to a place, at most at her turn speed. */
function faceTo(boss: WalkingLeaf, place: Point): void {
  const dx = place.x - boss.x;
  const dy = place.y - boss.y;
  if (Math.hypot(dx, dy) < 1) return;
  const now = Math.atan2(boss.aimY, boss.aimX);
  let gap = Math.atan2(dy, dx) - now;
  gap = Math.atan2(Math.sin(gap), Math.cos(gap));
  const step = walk.turnSpeed * TICK_SECONDS;
  const angle = now + within(gap, -step, step);
  boss.aimX = Math.cos(angle);
  boss.aimY = Math.sin(angle);
}

/** The place of Seven. */
function seven(state: GameState): Point {
  return { x: state.player.x, y: state.player.y };
}

/** A place a part of her length in front of her middle (a negative length: behind it). */
function along(boss: WalkingLeaf, length: number): Point {
  return { x: boss.x + boss.aimX * length, y: boss.y + boss.aimY * length };
}

/** She walks on her line: she follows Seven to the side, and she faces him. */
function walkOnLine(state: GameState, boss: WalkingLeaf, group: WalkingLeafGroup): void {
  const want = within(state.player.x, -SIDE, SIDE);
  const step = walk.speed * TICK_SECONDS;
  boss.x += within(want - boss.x, -step, step);
  boss.y = group.top;
  faceTo(boss, seven(state));
}

/** She walks on her line for the pause of her phase, then her next attack comes. */
function startWalk(boss: WalkingLeaf): void {
  setState(boss, "walking");
}

/** After a cry or a weak moment: she walks back to her line, or she is on it. */
function toLine(boss: WalkingLeaf, group: WalkingLeafGroup): void {
  if (Math.abs(boss.y - group.top) < 4 && boss.lift === 0) {
    startWalk(boss);
    return;
  }
  boss.fromX = boss.x;
  boss.fromY = boss.y;
  boss.toX = within(boss.x, -SIDE, SIDE);
  boss.toY = group.top;
  setState(boss, "returning");
}

/** Her hide: a gust blows the leaves in, and she runs to her own place among them. */
function startHide(state: GameState, boss: WalkingLeaf, events: SimEvent[]): void {
  const { leaves } = phaseOf(boss);
  const places = hidePlaces(state, leaves + 1);
  const [own, ...others] = places;
  sendTo(state, boss, { x: boss.x, y: boss.y }, own ?? { x: 0, y: hide.high });
  for (const place of others) {
    state.enemies.push(blownLeaf(state, place, Math.floor(random(state) * 30)));
  }
  boss.hideTicks = 0;
  boss.shuffles = 0;
  setState(boss, "gathering");
  events.push({ type: "leaf-gust", x: 0, y: FIELD.height / 2 });
}

/** A gust moves all leaves and her to new places. */
function startShuffle(state: GameState, boss: WalkingLeaf, events: SimEvent[]): void {
  const leaves = leavesOf(state).filter((leaf) => leaf.state === "lying");
  const [own, ...others] = hidePlaces(state, leaves.length + 1);
  sendTo(state, boss, { x: boss.x, y: boss.y }, own ?? { x: 0, y: hide.high });
  leaves.forEach((leaf, index) => {
    const place = others[index];
    if (place === undefined) return;
    sendTo(state, leaf, { x: leaf.x, y: leaf.y }, place);
    setState(leaf, "shuffling");
  });
  boss.shuffles += 1;
  setState(boss, "shuffling");
  events.push({ type: "leaf-gust", x: 0, y: FIELD.height / 2 });
}

/** She hides for one tick: she drifts and sways in the wind, a little later than the leaves. */
function lieHidden(state: GameState, boss: WalkingLeaf): void {
  drift(boss);
  const at = swayOf(boss, state.tick, hide.lag);
  boss.x = at.x;
  boss.y = at.y;
  boss.turn = at.turn;
  Object.assign(boss, aimOf(at.turn));
}

/** On her way to her place among the leaves: she runs, her head along her way, then she lies down as a leaf. */
function runToPlace(boss: WalkingLeaf, seconds: number): boolean {
  const part = Math.min(boss.stateTicks / ticksOf(seconds), 1);
  const at = onCurve(boss, part);
  if (part < 0.8) faceTo(boss, at);
  else Object.assign(boss, aimOf(boss.spin));
  boss.x = at.x;
  boss.y = at.y;
  boss.turn = boss.spin;
  return part >= 1;
}

/** The ticks of her hide in each part between two shuffles. */
function shuffleEvery(boss: WalkingLeaf): number {
  const { hideSeconds, shuffles } = phaseOf(boss);
  return ticksOf(hideSeconds / (shuffles + 1));
}

/** One tick of her hide: she lies hidden, a gust shuffles all, or nobody found her in time and she comes out. */
function stayHidden(state: GameState, boss: WalkingLeaf, events: SimEvent[]): void {
  lieHidden(state, boss);
  boss.hideTicks += 1;
  const { hideSeconds, shuffles } = phaseOf(boss);
  if (boss.hideTicks >= ticksOf(hideSeconds)) {
    blowAway(state);
    startLift(state, boss, events);
    return;
  }
  if (boss.shuffles < shuffles && boss.hideTicks >= (boss.shuffles + 1) * shuffleEvery(boss))
    startShuffle(state, boss, events);
}

/** A shot found her: she jumps up, and a gust blows the leaves away. Her weak moment. */
function found(state: GameState, boss: WalkingLeaf, events: SimEvent[]): void {
  blowAway(state);
  setState(boss, "startled");
  events.push({ type: "leaf-found", x: boss.x, y: boss.y });
}

/** The fan of dry leaves from her head at Seven. Each second fan is turned by half a gap. */
function throwFan(state: GameState, boss: WalkingLeaf, events: SimEvent[]): void {
  const from = along(boss, HEAD);
  const { shards } = phaseOf(boss);
  const toward = Math.atan2(state.player.y - from.y, state.player.x - from.x);
  const shift = boss.fired % 2 === 1 ? gust.apart / 2 : 0;
  for (let index = 0; index < shards; index++) {
    const angle = toward + (index - (shards - 1) / 2) * gust.apart + shift;
    state.drops.push({
      x: from.x,
      y: from.y,
      prevX: from.x,
      prevY: from.y,
      speedX: Math.cos(angle) * gust.speed,
      speedY: Math.sin(angle) * gust.speed,
      radius: gust.radius,
      look: "dryleaf",
    });
  }
  boss.fired += 1;
  events.push({ type: "leaf-throw", x: from.x, y: from.y });
}

/** The place where an egg lands: around Seven, `near` to `far` from him, each egg in its own direction. */
function eggPlace(state: GameState, boss: WalkingLeaf): Point {
  const { eggs: count } = phaseOf(boss);
  const angle = (boss.fired / count) * 2 * Math.PI + random(state) * 0.8;
  const far = eggs.near + random(state) * (eggs.far - eggs.near);
  const edge = MARK_EDGE;
  return {
    x: within(
      state.player.x + Math.cos(angle) * far,
      -FIELD.width / 2 + edge,
      FIELD.width / 2 - edge,
    ),
    y: within(
      state.player.y + Math.sin(angle) * far,
      -FIELD.height / 2 + edge,
      FIELD.height / 2 - edge,
    ),
  };
}

/** One tick of her clutch: she flicks her eggs one by one from her back end. Returns true at its end. */
function flickEggs(state: GameState, boss: WalkingLeaf, events: SimEvent[]): boolean {
  const { eggs: count } = phaseOf(boss);
  const due = Math.min(Math.floor(boss.stateTicks / ticksOf(eggs.everySeconds)) + 1, count);
  while (boss.fired < due) {
    const from = along(boss, -TAIL);
    state.enemies.push(newEgg(state, from, eggPlace(state, boss)));
    boss.fired += 1;
    events.push({ type: "leaf-egg", x: from.x, y: from.y });
  }
  return after(boss, count * eggs.everySeconds + eggs.afterSeconds);
}

/** The mark of her glide follows Seven, at most at its speed. */
function followMark(state: GameState, boss: WalkingLeaf): void {
  const dx = state.player.x - boss.markX;
  const dy = state.player.y - boss.markY;
  const far = Math.hypot(dx, dy);
  const step = glide.follow * TICK_SECONDS;
  if (far <= step) {
    boss.markX = state.player.x;
    boss.markY = state.player.y;
    return;
  }
  boss.markX += (dx / far) * step;
  boss.markY += (dy / far) * step;
}

/** She spreads her lobes and rises: the mark of her glide shows at the place of Seven. */
function startLift(state: GameState, boss: WalkingLeaf, events: SimEvent[]): void {
  boss.markX = within(state.player.x, -FIELD.width / 2 + MARK_EDGE, FIELD.width / 2 - MARK_EDGE);
  boss.markY = within(state.player.y, -FIELD.height / 2 + MARK_EDGE, FIELD.height / 2 - MARK_EDGE);
  boss.fromX = boss.x;
  boss.fromY = boss.y;
  setState(boss, "lifting");
  events.push({ type: "leaf-lift", x: boss.x, y: boss.y });
}

/**
 * The mark of her glide for the view: the place where she lands, the part of her glide that is over (0 to 1, from the
 * start of her lift), and true when the mark is fixed. Null at other times.
 */
export function glideMark(boss: WalkingLeaf): (Point & { part: number; locked: boolean }) | null {
  const lift = ticksOf(glide.liftSeconds);
  const fly = ticksOf(glide.flySeconds);
  const mark = { x: boss.markX, y: boss.markY };
  if (boss.state === "lifting")
    return {
      ...mark,
      part: (Math.min(boss.stateTicks / lift, 1) * lift) / (lift + fly),
      locked: false,
    };
  if (boss.state === "gliding") {
    const part = (lift + Math.min(boss.stateTicks, fly)) / (lift + fly);
    return { ...mark, part, locked: boss.stateTicks >= fly - ticksOf(glide.lockSeconds) };
  }
  return null;
}

/** The place on her glide at `part` (0 to 1): to the mark, in swings that get smaller, as a leaf that falls. */
function glidePlace(boss: WalkingLeaf, part: number): Point {
  const dx = boss.markX - boss.fromX;
  const dy = boss.markY - boss.fromY;
  const length = Math.max(Math.hypot(dx, dy), 1);
  const out = glide.swing * Math.sin(Math.PI * glide.swings * part) * (1 - part);
  return {
    x: boss.fromX + dx * part - (dy / length) * out,
    y: boss.fromY + dy * part + (dx / length) * out,
  };
}

/** One tick of her glide. Returns true when she lands. */
function glideDown(state: GameState, boss: WalkingLeaf): boolean {
  const fly = ticksOf(glide.flySeconds);
  if (boss.stateTicks < fly - ticksOf(glide.lockSeconds)) followMark(state, boss);
  const part = Math.min(boss.stateTicks / fly, 1);
  const at = glidePlace(boss, part);
  // Her head points along her way to the mark, and she rocks as a leaf in each swing.
  const toward = Math.atan2(boss.markY - boss.fromY, boss.markX - boss.fromX);
  const rock = 0.5 * Math.cos(Math.PI * glide.swings * part) * (1 - part);
  boss.aimX = Math.cos(toward + rock);
  boss.aimY = Math.sin(toward + rock);
  boss.x = at.x;
  boss.y = at.y;
  boss.lift = 1 - part * part;
  return part >= 1;
}

/** She lands: her landing hurts, and a ring of dry leaves flies off. */
function land(state: GameState, boss: WalkingLeaf, events: SimEvent[]): void {
  boss.x = boss.markX;
  boss.y = boss.markY;
  boss.lift = 0;
  boss.fired += 1;
  const { landShards } = phaseOf(boss);
  const turn = random(state) * Math.PI;
  for (let index = 0; index < landShards; index++) {
    const angle = turn + (index / landShards) * 2 * Math.PI;
    state.drops.push({
      x: boss.x,
      y: boss.y,
      prevX: boss.x,
      prevY: boss.y,
      speedX: Math.cos(angle) * glide.shardSpeed,
      speedY: Math.sin(angle) * glide.shardSpeed,
      radius: gust.radius,
      look: "dryleaf",
    });
  }
  setState(boss, "landed");
  events.push({ type: "leaf-land", x: boss.x, y: boss.y });
}

/** She lies flat after a landing: shortly between two glides of a chain, longer after the last one. */
function landedSeconds(boss: WalkingLeaf): number {
  return boss.fired < phaseOf(boss).glides ? glide.nextSeconds : glide.landSeconds;
}

/** Her next attack in the order of her phase. */
function attack(state: GameState, boss: WalkingLeaf, events: SimEvent[]): void {
  const { attacks } = phaseOf(boss);
  const next: WalkingLeafAttack = attacks[boss.attacks % attacks.length] ?? "gust";
  boss.attacks += 1;
  boss.fired = 0;
  switch (next) {
    case "hide":
      startHide(state, boss, events);
      return;
    case "gust":
      setState(boss, "winding");
      events.push({ type: "leaf-rustle", x: boss.x, y: boss.y });
      return;
    case "eggs":
      setState(boss, "curling");
      return;
    case "glide":
      startLift(state, boss, events);
      return;
  }
}

/** Her entrance in one tick: she lies as a leaf among leaves, sees Seven, stands up and walks to her line. */
function enterArena(
  state: GameState,
  boss: WalkingLeaf,
  group: WalkingLeafGroup,
  events: SimEvent[],
): void {
  if (boss.state === "waiting") {
    setState(boss, "entering");
    return;
  }
  if (boss.state !== "entering" && boss.state !== "noticing" && boss.state !== "rising") return;
  const { entrance } = BOSS;
  const step = boss.state;
  const next = floorEntrance(state, boss, step, entrance, BOSS.entrySeconds, group.top);
  if (step === "entering") {
    restLeaves(state, boss.y - entrance.floorY);
    // She lies as a leaf, and she sways a little later than the leaves around her.
    const at = swayOf({ ...boss, homeX: 0, homeY: boss.y }, state.tick, hide.lag);
    boss.x = at.x;
    Object.assign(boss, aimOf(at.turn));
  } else faceTo(boss, seven(state));
  if (next === "roar") {
    roar(boss, events);
    // Her cry blows the leaves of her entrance away.
    blowAway(state);
  } else if (next !== boss.state) setState(boss, next);
}

/** Moves the Walking Leaf for one tick. */
export function moveWalkingLeaf(
  state: GameState,
  boss: WalkingLeaf,
  group: WalkingLeafGroup,
  events: SimEvent[],
): void {
  followHit(boss);
  switch (boss.state) {
    case "waiting":
    case "entering":
    case "noticing":
    case "rising":
      enterArena(state, boss, group, events);
      return;
    case "roaring":
      faceTo(boss, seven(state));
      if (after(boss, BOSS.roarSeconds)) toLine(boss, group);
      return;
    case "raging":
      faceTo(boss, seven(state));
      if (after(boss, BOSS.rageSeconds)) toLine(boss, group);
      return;
    case "walking":
      walkOnLine(state, boss, group);
      if (after(boss, phaseOf(boss).pauseSeconds)) attack(state, boss, events);
      return;
    case "gathering":
      if (runToPlace(boss, hide.gatherSeconds)) setState(boss, "hiding");
      return;
    case "hiding":
      stayHidden(state, boss, events);
      return;
    case "shuffling":
      if (runToPlace(boss, hide.shuffleSeconds)) setState(boss, "hiding");
      return;
    case "startled":
      faceTo(boss, seven(state));
      if (after(boss, hide.startledSeconds)) toLine(boss, group);
      return;
    case "winding":
      faceTo(boss, seven(state));
      if (!after(boss, boss.fired === 0 ? gust.windSeconds : gust.nextWindSeconds)) return;
      throwFan(state, boss, events);
      setState(boss, "throwing");
      return;
    case "throwing":
      if (!after(boss, gust.afterSeconds)) return;
      if (boss.fired < phaseOf(boss).volleys) {
        setState(boss, "winding");
        events.push({ type: "leaf-rustle", x: boss.x, y: boss.y });
      } else startWalk(boss);
      return;
    case "curling":
      faceTo(boss, seven(state));
      if (after(boss, eggs.curlSeconds)) setState(boss, "flicking");
      return;
    case "flicking":
      if (flickEggs(state, boss, events)) startWalk(boss);
      return;
    case "lifting":
      followMark(state, boss);
      faceTo(boss, { x: boss.markX, y: boss.markY });
      boss.lift = Math.min(boss.stateTicks / ticksOf(glide.liftSeconds), 1);
      if (boss.lift < 1) return;
      boss.fromX = boss.x;
      boss.fromY = boss.y;
      setState(boss, "gliding");
      return;
    case "gliding":
      if (glideDown(state, boss)) land(state, boss, events);
      return;
    case "landed":
      if (!after(boss, landedSeconds(boss))) return;
      if (boss.fired < phaseOf(boss).glides) startLift(state, boss, events);
      else toLine(boss, group);
      return;
    case "returning":
      boss.lift = Math.max(boss.lift - 2 * TICK_SECONDS, 0);
      faceTo(boss, seven(state));
      if (moveOnWay(boss, walk.backSeconds) >= 1 && boss.lift === 0) startWalk(boss);
      return;
  }
}

/**
 * After a hit: a hit while she lies hidden finds her. A hit on her way to her place does not: the stones that are on
 * their way at the start of her hide must not end it. She flinches. A new phase starts with a cry of rage, and with the first
 * attack of its order: the leaves fly away.
 */
export function hurtWalkingLeaf(
  state: GameState,
  boss: WalkingLeaf,
  before: number,
  events: SimEvent[],
): void {
  if (boss.state === "hiding" && boss.hitPoints < before) found(state, boss, events);
  flinch(boss, before, isLeafOpen(boss));
  if (!nextPhase(boss, events)) return;
  boss.attacks = 0;
  blowAway(state);
}

/** Her death: a shower of pollen. */
export function walkingLeafDied(state: GameState, boss: WalkingLeaf): void {
  dropShower(state, boss.x, boss.y, BOSS.lootClumps);
}

/** The Walking Leaf in the field, or undefined. */
export function walkingLeafOf(state: GameState): WalkingLeaf | undefined {
  return state.enemies.find((enemy): enemy is WalkingLeaf => enemy.kind === "walkingleaf");
}
