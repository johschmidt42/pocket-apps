import {
  STAG_BEETLE as BOSS,
  type StagAttack,
  type StagBeetleGroup,
  type StagPhase,
} from "../content/stagbeetle.ts";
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
import { addChafers, firstChaferAttack } from "./chafers.ts";
import { exitOf } from "./bulletant.ts";
import { clamp } from "./curves.ts";
import {
  aimAt,
  joinFight,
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
import { random } from "./random.ts";
import { newStagBranch } from "./stagbranches.ts";
import {
  PLAYER_HIT_RADIUS,
  type Drop,
  type Enemy,
  type GameState,
  type StagBeetle,
} from "./state.ts";
import { moveRings, newRing } from "./year-rings.ts";

/**
 * The stag beetle, the boss of chapter 2: his entrance at the flow of sap, his walk on the stump, his five attacks (the
 * snap, the toss, the stamps, the sap and the flight), his armor and his five phases. See `STAG_BEETLE` in
 * `content/stagbeetle.ts`. The waves of his stamps are in `year-rings.ts`, his pieces of bark in `stagbranches.ts`.
 */

/** Adds the stag beetle of a boss fight to the list. He waits over the field. */
export function addStagBeetle(_group: StagBeetleGroup, enemies: Enemy[]): void {
  const start = entryStart(BOSS);
  enemies.push({
    kind: "stagbeetle",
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
    // He licks the sap at the top edge: his back is to Seven.
    aimX: 0,
    aimY: 1,
    markX: 0,
    markY: 0,
    caught: false,
    plates: 0,
    plateDamage: 0,
    plateTicks: 0,
    rings: [],
    gapSide: 1,
    sapLeft: 0,
    sapTicks: 0,
    chaferTicks: ticksOf(BOSS.chafers.firstSeconds),
    ...newBossParts(BOSS.hitPoints),
    phase: 1,
  });
}

/** The rules of his phase now. */
function phaseOf(boss: StagBeetle): StagPhase {
  return BOSS.phases[boss.phase];
}

/** True while nothing can hurt him: in his entrance (also while he walks to his line) and his cries. */
export function isStagUntouchable(boss: StagBeetle): boolean {
  return isShielded(boss) || boss.state === "rising";
}

/** The states in which his wing covers are open: his soft back is bare. */
const BARE_BACK: ReadonlySet<StagBeetle["state"]> = new Set([
  "unfolding",
  "leaving",
  "aiming",
  "charging",
  "arriving",
  "folding",
]);

/** True while he is in his weak moment: his antlers stick in the wood, or his wing covers are open. */
export function isStagOpen(boss: StagBeetle): boolean {
  return boss.state === "stuck" || BARE_BACK.has(boss.state);
}

/** True while his armor takes most of a hit: he has plates left, and he is not in his weak moment. */
export function isStagArmored(boss: StagBeetle): boolean {
  return boss.plates > 0 && !isStagOpen(boss) && !isStagUntouchable(boss);
}

/** True while he is out of the field: no target for the bot. */
function isAway(boss: StagBeetle): boolean {
  return boss.state === "leaving" || boss.state === "aiming";
}

/** True while the bot does not take him as its target. */
export function botIgnoresStag(boss: StagBeetle): boolean {
  return isStagUntouchable(boss) || isAway(boss) || boss.state === "charging";
}

/** The part of the damage of a hit that he takes. */
export function stagDamage(boss: StagBeetle, damage: number): number {
  if (isStagUntouchable(boss)) return 0;
  if (isStagOpen(boss)) return damage * BOSS.openDamage;
  return damage * (isStagArmored(boss) ? BOSS.armoredDamage : BOSS.closedDamage);
}

/** The length of his cry now, or null: his cry at his entrance and his cry of rage at a new phase. */
export function stagCry(boss: StagBeetle): number | null {
  if (boss.state === "roaring") return BOSS.roarSeconds;
  return boss.state === "raging" ? BOSS.rageSeconds : null;
}

/**
 * The states in which his antlers do not hurt: they stick in the wood, he cries out, or he walks back up. Seven is often
 * close under him then, to use his weak moment.
 */
const CALM_ANTLERS: ReadonlySet<StagBeetle["state"]> = new Set(["stuck", "raging", "returning"]);

/**
 * The parts of his body out of the circle of his radius: his antlers (but not in `CALM_ANTLERS`) and his back part. When
 * the antlers snap shut, they hurt in their whole reach.
 */
export function stagParts(boss: StagBeetle): Circle[] {
  const { antlers, antlersRadius, tail, tailRadius } = BOSS.parts;
  const parts: Circle[] = [
    { x: boss.x - boss.aimX * tail, y: boss.y - boss.aimY * tail, radius: tailRadius },
  ];
  if (!CALM_ANTLERS.has(boss.state)) {
    const at = { x: boss.x + boss.aimX * antlers, y: boss.y + boss.aimY * antlers };
    parts.push({ ...at, radius: antlersRadius });
  }
  return parts;
}

/** True while the antlers snap shut: Seven must be out of the circle of their mark. */
export function snapHurts(state: GameState): boolean {
  return state.enemies.some(
    (enemy) =>
      enemy.kind === "stagbeetle" &&
      enemy.state === "biting" &&
      enemy.stateTicks < ticksOf(BOSS.snap.biteSeconds) &&
      isInReach(state, enemy),
  );
}

/** True if Seven is in the reach of the antlers now. */
function isInReach(state: GameState, boss: StagBeetle): boolean {
  const { player } = state;
  const reach = BOSS.snap.reach + PLAYER_HIT_RADIUS;
  return Math.hypot(player.x - boss.markX, player.y - boss.markY) < reach;
}

/** The ticks in which he opens his antlers: shorter for the next lunge in a row. */
function openTicks(boss: StagBeetle): number {
  const { openSeconds, nextOpenSeconds } = phaseOf(boss);
  return ticksOf(boss.fired === 0 ? openSeconds : nextOpenSeconds);
}

/** True when the mark of his snap is fixed: a moment before the lunge, and in it. */
export function isSnapLocked(boss: StagBeetle): boolean {
  if (boss.state !== "opening") return true;
  return boss.stateTicks >= openTicks(boss) - ticksOf(BOSS.snap.lockSeconds);
}

/**
 * The mark of his snap for the view: the middle of the reach of his antlers, the part of the warning that is over (0 to
 * 1), and true when it is fixed. Null at other times.
 */
export function snapMark(boss: StagBeetle): (Point & { part: number; locked: boolean }) | null {
  if (boss.state !== "opening" && boss.state !== "lunging") return null;
  const part = boss.state === "lunging" ? 1 : Math.min(boss.stateTicks / openTicks(boss), 1);
  return { x: boss.markX, y: boss.markY, part, locked: isSnapLocked(boss) };
}

/** The ticks in which a lane of his flight shows before he comes: shorter for the next lanes. */
function aimTicks(boss: StagBeetle): number {
  return ticksOf(boss.fired === 0 ? BOSS.flight.aimSeconds : BOSS.flight.nextAimSeconds);
}

/**
 * The lane of his charge for the view: its start and its end (out of the field), the part of the warning that is over
 * (0 to 1), and true while he flies along it. Null at other times.
 */
export function stagLane(
  boss: StagBeetle,
): { from: Point; to: Point; part: number; charging: boolean } | null {
  if (boss.state !== "aiming" && boss.state !== "charging") return null;
  const charging = boss.state === "charging";
  return {
    from: { x: boss.fromX, y: boss.fromY },
    to: { x: boss.toX, y: boss.toY },
    part: charging ? 1 : Math.min(boss.stateTicks / aimTicks(boss), 1),
    charging,
  };
}

/** The line of his charge while the lane shows and he flies: the bot gets out of it. Null at other times. */
export function stagLine(boss: StagBeetle): Heading | null {
  return stagLane(boss) === null
    ? null
    : { x: boss.x, y: boss.y, aimX: boss.aimX, aimY: boss.aimY };
}

/** The distance that the bot keeps from his middle. In his charge, it gets out of the lane. */
export function stagKeep(boss: StagBeetle): number | null {
  if (isAway(boss) || boss.state === "charging" || isStagUntouchable(boss)) return null;
  return BOSS.walk.keep;
}

/** How dark the dusk of his flight is now (0 to 1): the gloom of the view. */
export function stagDusk(boss: StagBeetle): number {
  if (isEntering(boss)) return 0;
  const now = BOSS.dusk[boss.phase];
  if (boss.state !== "raging" || boss.phase === 1) return now;
  const before = boss.phase === 5 ? BOSS.dusk[4] : boss.phase === 4 ? BOSS.dusk[3] : BOSS.dusk[2];
  return before + (now - before) * Math.min(boss.stateTicks / ticksOf(BOSS.rageSeconds), 1);
}

/** The farthest that he walks to the side. */
const SIDE = FIELD.width / 2 - BOSS.walk.edge;

/** He turns his antlers to Seven, at most `turn` to the side of straight down. */
function faceSeven(state: GameState, boss: StagBeetle): void {
  const { player } = state;
  const { turn } = BOSS.walk;
  const angle = clamp(Math.atan2(player.x - boss.x, Math.max(boss.y - player.y, 1)), -turn, turn);
  boss.aimX = Math.sin(angle);
  boss.aimY = -Math.cos(angle);
}

/** He walks over Seven for one tick: to the column of Seven on his line. */
function walk(state: GameState, boss: StagBeetle, group: StagBeetleGroup): void {
  const step = BOSS.walk.speed * TICK_SECONDS;
  boss.x += clamp(clamp(state.player.x, -SIDE, SIDE) - boss.x, -step, step);
  boss.y += clamp(group.top - boss.y, -step, step);
  faceSeven(state, boss);
}

/** He walks over Seven: his next attack comes after `seconds`. */
function startWalk(boss: StagBeetle, seconds: number): void {
  setState(boss, "walking");
  boss.attackTicks = ticksOf(seconds);
}

/** His way from his place now to a point, for `moveOnWay()`. */
function setWay(boss: StagBeetle, toX: number, toY: number): void {
  boss.fromX = boss.x;
  boss.fromY = boss.y;
  boss.toX = toX;
  boss.toY = toY;
}

/** He walks back up to his line. */
function startReturn(boss: StagBeetle, group: StagBeetleGroup): void {
  setWay(boss, clamp(boss.x, -SIDE, SIDE), group.top);
  setState(boss, "returning");
}

/** He opens his antlers: the mark of their reach starts at Seven. */
function startOpening(state: GameState, boss: StagBeetle, events: SimEvent[]): void {
  aimSnap(state, boss);
  setState(boss, "opening");
  events.push({ type: "stag-open", x: boss.x, y: boss.y });
}

/** The mark of his snap follows Seven. He turns to it. */
function aimSnap(state: GameState, boss: StagBeetle): void {
  const { lowest, highest } = BOSS.snap;
  boss.markX = state.player.x;
  boss.markY = clamp(state.player.y, lowest, highest);
  aimAt(boss, { x: boss.markX, y: boss.markY });
}

/** He lunges: his middle stops behind the mark, so that his antlers close in it. */
function startLunge(boss: StagBeetle): void {
  const { stop } = BOSS.snap;
  setWay(boss, boss.markX - boss.aimX * stop, boss.markY - boss.aimY * stop);
  setState(boss, "lunging");
}

/** The antlers snap shut. */
function snap(state: GameState, boss: StagBeetle, events: SimEvent[]): void {
  boss.fired += 1;
  boss.caught = isInReach(state, boss);
  setState(boss, "biting");
  events.push({ type: "stag-snap", x: boss.markX, y: boss.markY });
}

/** After his snap: the next lunge, or his antlers stick, or he pulls them back (they caught Seven). */
function afterSnap(
  state: GameState,
  boss: StagBeetle,
  group: StagBeetleGroup,
  events: SimEvent[],
): void {
  if (boss.fired < phaseOf(boss).snaps) {
    if (after(boss, BOSS.snap.pullSeconds)) startOpening(state, boss, events);
    return;
  }
  if (boss.caught) {
    if (after(boss, BOSS.snap.pullSeconds)) startReturn(boss, group);
    return;
  }
  if (!after(boss, BOSS.snap.biteSeconds)) return;
  setState(boss, "stuck");
  events.push({ type: "stag-stuck", x: boss.markX, y: boss.markY });
}

/** He throws the piece of bark at Seven. */
function toss(state: GameState, boss: StagBeetle, events: SimEvent[]): void {
  const { from } = BOSS.toss;
  const at = { x: boss.x + boss.aimX * from, y: boss.y + boss.aimY * from };
  state.enemies.push(newStagBranch(state.nextId, at, state.player));
  state.nextId += 1;
  boss.fired += 1;
  setState(boss, "tossing");
  events.push({ type: "stag-toss", x: at.x, y: at.y });
}

/** He stamps: a new wave runs along the year rings. One of its gaps is near Seven, at the other side than the last. */
function stamp(state: GameState, boss: StagBeetle, events: SimEvent[]): void {
  const { least, most } = BOSS.ring;
  const angle = Math.atan2(state.player.y - boss.y, state.player.x - boss.x);
  const off = least + (most - least) * random(state);
  // Near a side of the field, the gap is on the side of the middle.
  const beside = state.player.x > SIDE ? -1 : state.player.x < -SIDE ? 1 : boss.gapSide;
  boss.rings.push(newRing(boss, angle + beside * off));
  boss.gapSide = -beside;
  boss.fired += 1;
  setState(boss, "stamping");
  events.push({ type: "stag-stamp", x: boss.x, y: boss.y });
}

/** The sap falls from here: a little over the top edge (a drop farther out of the field is gone). */
const RAIN_FROM = FIELD.height / 2 + 30;

/** A heavy drop of sap that falls straight down at `speed`. */
function newSapDrop({ x, y }: Point, speed: number): Drop {
  const { radius } = BOSS.sap;
  return { x, y, prevX: x, prevY: y, speedX: 0, speedY: -speed, radius, look: "sap" };
}

/** The sap rains for one tick: slow, heavy drops fall from over the top edge. */
function rainSap(state: GameState, boss: StagBeetle): void {
  if (boss.sapLeft <= 0) return;
  boss.sapTicks -= 1;
  if (boss.sapTicks > 0) return;
  const { speed, width, aimed, rainSeconds } = BOSS.sap;
  const { drops } = phaseOf(boss);
  const atSeven = boss.sapLeft % aimed === 0;
  // The others fall by turns at the left and the right half of the field.
  const side = Math.floor(boss.sapLeft / aimed) % 2 === 0 ? 1 : -1;
  const half = side * random(state) * (width / 2);
  const x = atSeven ? state.player.x : half;
  state.drops.push(newSapDrop({ x, y: RAIN_FROM }, speed));
  boss.sapLeft -= 1;
  boss.sapTicks = ticksOf(rainSeconds / Math.max(drops, 1));
}

/** The direction of the next lane of his flight: by turns from a side of the field and down over the top edge. */
function laneAim(state: GameState, boss: StagBeetle): Point {
  const { slant, steep } = BOSS.flight;
  // From the side that is far from Seven: he sees him come.
  const away = state.player.x > 0 ? 1 : -1;
  const side = boss.fired % 4 < 2 ? away : -away;
  const angle =
    boss.fired % 2 === 0
      ? (random(state) * 2 - 1) * slant
      : -Math.PI / 2 + steep * (0.5 + 0.5 * random(state));
  return { x: Math.cos(angle) * side, y: Math.sin(angle) };
}

/** He is out of the field: the next lane goes through the place of Seven now, from edge to edge. */
function startLane(state: GameState, boss: StagBeetle): void {
  const aim = laneAim(state, boss);
  const { out } = BOSS.flight;
  const { x, y } = state.player;
  const from = exitOf({ x, y }, -aim.x, -aim.y, out);
  const to = exitOf({ x, y }, aim.x, aim.y, out);
  boss.aimX = aim.x;
  boss.aimY = aim.y;
  jumpTo(boss, from);
  setWay(boss, to.x, to.y);
  setState(boss, "aiming");
}

/** Out of sight, he is at another place at once: the view does not draw a way between the two places. */
function jumpTo(boss: StagBeetle, place: Point): void {
  boss.x = place.x;
  boss.y = place.y;
  boss.prevX = place.x;
  boss.prevY = place.y;
}

/** His charge in one tick: straight and fast. He loses drops of sap on his way. Returns true at its end. */
function charge(state: GameState, boss: StagBeetle): boolean {
  const way = Math.hypot(boss.toX - boss.fromX, boss.toY - boss.fromY);
  const partAt = (ticks: number) => Math.min((ticks * TICK_SECONDS * BOSS.flight.speed) / way, 1);
  const part = partAt(boss.stateTicks);
  const { trail } = phaseOf(boss);
  // The drops fall at the same distance from each other, none at the two ends (out of the field).
  const fallen = (at: number) => Math.floor(at * (trail + 1));
  if (part < 1 && fallen(part) > fallen(partAt(boss.stateTicks - 1)))
    state.drops.push(newSapDrop(boss, BOSS.sap.trailSpeed));
  boss.x = boss.fromX + (boss.toX - boss.fromX) * part;
  boss.y = boss.fromY + (boss.toY - boss.fromY) * part;
  return part >= 1;
}

/** After his last lane: he comes back over the top edge to his line, over Seven. */
function startArrival(state: GameState, boss: StagBeetle, group: StagBeetleGroup): void {
  const x = clamp(state.player.x, -SIDE, SIDE);
  jumpTo(boss, { x, y: FIELD.height / 2 + BOSS.flight.out });
  boss.aimX = 0;
  boss.aimY = -1;
  setWay(boss, x, group.top);
  setState(boss, "arriving");
}

/** His next attack in the order of his phase. */
function attack(state: GameState, boss: StagBeetle, group: StagBeetleGroup, events: SimEvent[]) {
  const { attacks } = phaseOf(boss);
  const next: StagAttack = attacks[boss.attacks % attacks.length] ?? "snap";
  boss.attacks += 1;
  boss.fired = 0;
  switch (next) {
    case "snap":
      startOpening(state, boss, events);
      return;
    case "toss":
      setState(boss, "hooking");
      return;
    case "rings":
      setWay(boss, 0, group.top);
      setState(boss, "centering");
      return;
    case "sap":
      setState(boss, "dipping");
      return;
    case "flight":
      setState(boss, "unfolding");
      events.push({ type: "stag-wings", x: boss.x, y: boss.y });
      return;
  }
}

/** True when the time of the state is over: `seconds` after its start. */
function after(boss: StagBeetle, seconds: number): boolean {
  return boss.stateTicks >= ticksOf(seconds);
}

/** His entrance in one tick: he licks the sap, sees Seven, turns round, walks to his line and cries out. */
function enterArena(
  state: GameState,
  boss: StagBeetle,
  group: StagBeetleGroup,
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

/** The part of his cry of rage in which he slides back into the field, for example after a hit at the end of a lane. */
const SLIDE_SECONDS = 0.6;

/** Moves the stag beetle for one tick. */
export function moveStagBeetle(
  state: GameState,
  boss: StagBeetle,
  group: StagBeetleGroup,
  events: SimEvent[],
): void {
  followHit(boss);
  boss.rings = moveRings(boss.rings);
  boss.plateTicks -= 1;
  rainSap(state, boss);
  boss.chaferTicks = chaferTicksOf(state, boss);
  const { walkSeconds, comboSeconds, branches, rings, drops, lanes } = phaseOf(boss);
  switch (boss.state) {
    case "waiting":
    case "entering":
    case "noticing":
    case "rising":
      enterArena(state, boss, group, events);
      return;
    case "roaring":
      if (after(boss, BOSS.roarSeconds)) startWalk(boss, walkSeconds);
      return;
    case "raging":
      moveOnWay(boss, SLIDE_SECONDS);
      if (after(boss, BOSS.rageSeconds)) startReturn(boss, group);
      return;
    case "walking":
      walk(state, boss, group);
      callChafers(state, boss);
      boss.attackTicks -= 1;
      if (boss.attackTicks <= 0) attack(state, boss, group, events);
      return;
    case "opening":
      if (!isSnapLocked(boss)) aimSnap(state, boss);
      if (boss.stateTicks >= openTicks(boss)) startLunge(boss);
      return;
    case "lunging":
      if (moveOnWay(boss, BOSS.snap.lungeSeconds) >= 1) snap(state, boss, events);
      return;
    case "biting":
      afterSnap(state, boss, group, events);
      return;
    case "stuck":
      if (after(boss, BOSS.snap.stuckSeconds)) startReturn(boss, group);
      return;
    case "returning":
      faceSeven(state, boss);
      if (moveOnWay(boss, BOSS.snap.backSeconds) >= 1) startWalk(boss, walkSeconds);
      return;
    case "hooking":
      faceSeven(state, boss);
      if (after(boss, boss.fired === 0 ? BOSS.toss.hookSeconds : BOSS.toss.nextHookSeconds))
        toss(state, boss, events);
      return;
    case "tossing":
      if (!after(boss, BOSS.toss.afterSeconds)) return;
      if (boss.fired < branches) setState(boss, "hooking");
      else startWalk(boss, walkSeconds);
      return;
    case "centering":
      boss.aimX = 0;
      boss.aimY = -1;
      if (moveOnWay(boss, BOSS.stamp.walkSeconds) >= 1) setState(boss, "rearing");
      return;
    case "rearing":
      if (after(boss, boss.fired === 0 ? BOSS.stamp.rearSeconds : BOSS.stamp.nextRearSeconds))
        stamp(state, boss, events);
      return;
    case "stamping":
      if (!after(boss, BOSS.stamp.afterSeconds)) return;
      if (boss.fired < rings) setState(boss, "rearing");
      else startWalk(boss, comboSeconds);
      return;
    case "dipping":
      if (!after(boss, BOSS.sap.windSeconds)) return;
      boss.sapLeft = drops;
      boss.sapTicks = 0;
      setState(boss, "flinging");
      events.push({ type: "stag-sap", x: boss.x, y: boss.y });
      return;
    case "flinging":
      if (after(boss, BOSS.sap.flingSeconds)) startWalk(boss, comboSeconds);
      return;
    case "unfolding":
      if (!after(boss, BOSS.flight.openSeconds)) return;
      setWay(boss, boss.x, FIELD.height / 2 + BOSS.flight.out);
      setState(boss, "leaving");
      return;
    case "leaving":
      if (moveOnWay(boss, BOSS.flight.leaveSeconds) >= 1) startLane(state, boss);
      return;
    case "aiming":
      if (boss.stateTicks < aimTicks(boss)) return;
      setState(boss, "charging");
      events.push({ type: "stag-charge", x: boss.x, y: boss.y });
      return;
    case "charging":
      if (!charge(state, boss)) return;
      boss.fired += 1;
      if (boss.fired < lanes) startLane(state, boss);
      else startArrival(state, boss, group);
      return;
    case "arriving":
      if (moveOnWay(boss, BOSS.flight.arriveSeconds) < 1) return;
      setState(boss, "folding");
      events.push({ type: "stag-land", x: boss.x, y: boss.y });
      return;
    case "folding":
      if (after(boss, BOSS.flight.foldSeconds)) startWalk(boss, walkSeconds);
      return;
  }
}

/** The time to the next rose chafers: it runs in each move of his, but not in phase 1 and not while some live. */
function chaferTicksOf(state: GameState, boss: StagBeetle): number {
  const waits =
    BOSS.chafers.count[boss.phase] === 0 || state.enemies.some((enemy) => enemy.kind === "chafer");
  return waits ? boss.chaferTicks : boss.chaferTicks - 1;
}

/** Now and then a few rose chafers come to his sap (`chafers` in `STAG_BEETLE`). */
function callChafers(state: GameState, boss: StagBeetle): void {
  const { top, width, againSeconds, count } = BOSS.chafers;
  if (boss.chaferTicks > 0) return;
  boss.chaferTicks = ticksOf(againSeconds);
  const chafers = { count: count[boss.phase], top, width };
  state.wave = { ...state.wave, chafers };
  state.attacks.chafer = firstChaferAttack();
  const members: Enemy[] = [];
  addChafers(chafers, members);
  joinFight(state, members);
}

/** At a new phase, he jumps back to at least this height: Seven has room for the next attack. */
const RAGE_LOW = 110;

/** A plate of his armor breaks off. */
function breakPlate(boss: StagBeetle, events: SimEvent[]): void {
  boss.plates -= 1;
  boss.plateDamage = 0;
  boss.plateTicks = ticksOf(BOSS.armor.plateSeconds);
  events.push({ type: "stag-plate", x: boss.x, y: boss.y });
}

/**
 * After a hit: he flinches. In his weak moment, the damage breaks the plates of his armor. A new phase starts with a cry
 * of rage, and with the first attack of its order. At the start of phase 2, his armor closes. At the start of phase 3,
 * the plates that are left break off. With his broken armor and with his broken antler, a drop falls for Seven.
 */
export function hurtStagBeetle(
  state: GameState,
  boss: StagBeetle,
  before: number,
  events: SimEvent[],
): void {
  const open = isStagOpen(boss);
  flinch(boss, before, open);
  if (open && boss.plates > 0) {
    boss.plateDamage += before - boss.hitPoints;
    if (boss.plateDamage >= BOSS.armor.plateHitPoints && boss.plateTicks <= 0)
      breakPlate(boss, events);
  }
  if (!nextPhase(boss, events)) return;
  boss.attacks = 0;
  boss.fired = 0;
  // His cry ends his waves and his sap. At the end of a lane, he slides back into the field.
  boss.rings = [];
  boss.sapLeft = 0;
  setWay(boss, clamp(boss.x, -SIDE, SIDE), clamp(boss.y, RAGE_LOW, 230));
  while (boss.plates > 0) breakPlate(boss, events);
  if (boss.phase === 2) boss.plates = BOSS.armor.plates;
  if (BOSS.helpPhases.includes(boss.phase)) dropHelp(state, boss.x, boss.y);
}

/** His death: a shower of pollen. */
export function stagBeetleDied(state: GameState, boss: StagBeetle): void {
  dropShower(state, boss.x, boss.y, BOSS.lootClumps);
}
