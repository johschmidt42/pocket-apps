import {
  WATCH_CRYSTAL,
  WATCHMAN as BOSS,
  type WatchmanAttack,
  type WatchmanGroup,
} from "../content/watchman.ts";
import { arrivalLeft } from "./arrival.ts";
import { flinch, followHit, newBossParts, nextPhase, roar } from "./boss.ts";
import { clamp } from "./curves.ts";
import { setState, ticksOf } from "./enemy-helpers.ts";
import type { SimEvent } from "./events.ts";
import { FIELD, TICK_SECONDS } from "./field.ts";
import { moveOnWay } from "./floor-entrance.ts";
import { dropHelp, dropShower } from "./loot.ts";
import type { Enemy, GameState, Watchman } from "./state.ts";
import { ringCrystal, standingCrystals, watchCrystalsOf } from "./watch-crystals.ts";
import {
  bounceTick,
  chargeTick,
  echoGoesOn,
  echoTick,
  getUp,
  kickTick,
  gropeTick,
  listenTick,
  rampageTick,
  startCharge,
  startGrope,
  startListening,
  startRampage,
  startReturn,
  stompTick,
} from "./watchman-attacks.ts";
import {
  isWatchmanOpen,
  isWatchmanUntouchable,
  moveFeelers,
  setWatchmanWay,
  turnWatchman,
  watchmanAfter,
  watchmanPhase,
} from "./watchman-body.ts";
import { followNoise, hearNoise } from "./watchman-ears.ts";

/**
 * The Blind Watchman, the first mini boss of chapter 8: his entrance as a boulder of amber, his rest on his post, his three
 * phases and his death. He has no eyes: he hears. See `WATCHMAN` in `content/watchman.ts`. His ears are in
 * `watchman-ears.ts`, his attacks in `watchman-attacks.ts`, his body and his feelers in `watchman-body.ts`, and the crystals
 * of his hall in `watch-crystals.ts`.
 */

/** Adds the Watchman of a boss fight to the list. He waits out of the field. */
export function addWatchman(_group: WatchmanGroup, enemies: Enemy[]): void {
  const y = FIELD.height;
  enemies.push({
    kind: "watchman",
    id: enemies.length + 1,
    ...{ x: 0, y, prevX: 0, prevY: y },
    hitPoints: BOSS.hitPoints,
    ...{ state: "waiting", stateTicks: 0, delayTicks: 0, gasTicks: 0 },
    ...{ aimX: 0, aimY: -1, attackTicks: 0, attacks: 0, fired: 0, next: "charge" },
    ...{
      noise: 0,
      heard: null,
      listenSeconds: 0,
      openSeconds: 0,
      rampage: false,
      feinted: false,
      kickTurn: 0,
      broken: 0,
    },
    ...{ fromX: 0, fromY: y, toX: 0, toY: y, speed: 0, gait: 0 },
    ...{ right: { root: 1.15, bend: 0.24 }, left: { root: -1.15, bend: -0.24 } },
    ...{ rings: [], bursts: [] },
    ...newBossParts(BOSS.hitPoints),
  });
}

/** The height of his post. */
function topOf(state: GameState): number {
  return state.wave.watchman?.top ?? 225;
}

/** His entrance in one tick: he comes with the ground, then he hears Seven and taps on a crystal, then he cries. */
function enterHall(state: GameState, boss: Watchman, events: SimEvent[]): void {
  const { entrance, entrySeconds } = BOSS;
  const { again } = state.round;
  const top = topOf(state);
  const { unawareSeconds, noticeSeconds } = again ? entrance.again : entrance;
  if (boss.state === "waiting") setState(boss, "entering");
  if (boss.state === "entering") {
    const arrival = again ? 0 : entrySeconds;
    boss.y = top + (again ? 0 : arrivalLeft(boss.stateTicks * TICK_SECONDS));
    if (!watchmanAfter(boss, arrival + unawareSeconds)) return;
    boss.y = top;
    setState(boss, "noticing");
    boss.heard = { x: state.player.x, y: state.player.y, crystal: null };
    events.push({ type: "watchman-wake", x: boss.x, y: boss.y });
    return;
  }
  // He hears the wings of Seven. Then he taps, a crystal rings, and his feelers and his head go to it at once.
  const tap = ticksOf(noticeSeconds * entrance.tapAt);
  const crystal = standingCrystals(state).at(-1);
  if (boss.stateTicks === tap && crystal !== undefined) {
    events.push({ type: "watchman-tap", x: boss.x, y: boss.y - 60 });
    ringCrystal(state, crystal, noticeSeconds * 0.5, events);
    boss.heard = { x: crystal.x, y: crystal.y, crystal: crystal.id };
  }
  const goal = boss.heard ?? state.player;
  turnWatchman(boss, goal.x - boss.x, goal.y - boss.y, 2.2);
  if (watchmanAfter(boss, noticeSeconds)) roar(boss, events);
}

/** He stands on his post and waits for his next attack. */
function rest(boss: Watchman): void {
  setState(boss, "standing");
  boss.fired = 0;
  boss.rampage = false;
  boss.attackTicks = ticksOf(watchmanPhase(boss).pauseSeconds);
}

/** The attack that comes next in the list of his phase. */
export function nextWatchmanAttack(boss: Watchman): WatchmanAttack {
  const { attacks } = watchmanPhase(boss);
  return attacks[boss.attacks % attacks.length] ?? "charge";
}

/** His next attack. */
function attack(state: GameState, boss: Watchman, events: SimEvent[]): void {
  const next = nextWatchmanAttack(boss);
  boss.attacks += 1;
  boss.fired = 0;
  boss.feinted = false;
  switch (next) {
    case "charge":
    case "stomp":
      startListening(boss, next, watchmanPhase(boss).listenSeconds, events);
      return;
    case "grope":
      startGrope(boss, events);
      return;
    case "echo":
      setState(boss, "echoing");
      events.push({ type: "watchman-rear", x: boss.x, y: boss.y });
      return;
    case "rampage":
      if (standingCrystals(state).length >= BOSS.rampage.least) startRampage(boss, events);
      else startListening(boss, "charge", watchmanPhase(boss).listenSeconds, events);
  }
}

/** On his post, he walks slowly to the side of the noise, and turns his head to it. */
function stand(state: GameState, boss: Watchman): void {
  const { speed, side, follow } = BOSS.post;
  boss.heard = hearNoise(state, boss);
  const step = speed * TICK_SECONDS;
  const goal = clamp((boss.heard?.x ?? 0) * follow, -side, side);
  boss.x += clamp(goal - boss.x, -step, step);
  boss.y += clamp(topOf(state) - boss.y, -step, step);
  const { heard } = boss;
  if (heard === null) turnWatchman(boss, 0, -1, 2);
  else turnWatchman(boss, heard.x - boss.x, Math.min(heard.y - boss.y, -60), 2);
}

/** After his run: again at the noise, to the next crystal of his rampage, or back to his post. */
function brakeTick(state: GameState, boss: Watchman, events: SimEvent[]): void {
  if (!watchmanAfter(boss, boss.rampage ? 0.3 : BOSS.charge.brakeSeconds)) return;
  const { charges } = watchmanPhase(boss);
  if (boss.rampage) startListening(boss, "charge", BOSS.rampage.listenSeconds, events);
  else if (boss.fired < charges) startListening(boss, "charge", BOSS.charge.nextSeconds, events);
  else startReturn(boss, topOf(state));
}

/** He listens. Then he runs or stomps at the noise. If he hears nothing, he searches. */
function listen(state: GameState, boss: Watchman, events: SimEvent[]): void {
  switch (listenTick(state, boss, events)) {
    case "silent":
      // After a first run he goes back to his post: his search starts there.
      if (boss.fired > 0 || boss.rampage) startReturn(boss, topOf(state));
      else startGrope(boss, events);
      return;
    case "charge":
      startCharge(state, boss, events);
      return;
    case "stomp":
      boss.fired = 0;
      setState(boss, "stomping");
      return;
    case null:
  }
}

/** One tick of his state. */
function act(state: GameState, boss: Watchman, events: SimEvent[]): void {
  switch (boss.state) {
    case "waiting":
    case "entering":
    case "noticing":
      enterHall(state, boss, events);
      return;
    case "roaring":
      turnWatchman(boss, 0, -1, 4);
      // His cry makes the whole hall ring.
      if (boss.stateTicks === ticksOf(0.4))
        for (const crystal of standingCrystals(state)) ringCrystal(state, crystal, 1, events);
      if (watchmanAfter(boss, BOSS.roarSeconds)) rest(boss);
      return;
    case "raging":
      moveOnWay(boss, BOSS.rageSeconds * 0.5);
      turnWatchman(boss, 0, -1, 6);
      // His cry shakes the floor: a new crystal grows at each empty place.
      if (boss.stateTicks === ticksOf(0.5)) growAll(state, events);
      if (watchmanAfter(boss, BOSS.rageSeconds)) rest(boss);
      return;
    case "standing":
      stand(state, boss);
      boss.attackTicks -= 1;
      if (boss.attackTicks <= 0) attack(state, boss, events);
      return;
    case "listening":
      listen(state, boss, events);
      return;
    case "charging":
      chargeTick(state, boss, events);
      return;
    case "braking":
      brakeTick(state, boss, events);
      return;
    case "bumped":
    case "stunned":
      bounceTick(boss);
      if (isWatchmanOpen(boss)) kickTick(state, boss, events);
      if (!watchmanAfter(boss, boss.openSeconds)) return;
      if (isWatchmanOpen(boss)) getUp(state, boss, events);
      startReturn(boss, topOf(state));
      return;
    case "returning":
      turnWatchman(boss, 0, -1, 5);
      if (moveOnWay(boss, BOSS.charge.backSeconds) >= 1) rest(boss);
      return;
    case "stomping":
      if (stompTick(state, boss, events)) rest(boss);
      return;
    case "groping":
      grope(state, boss, events);
      return;
    case "echoing":
      if (echoTick(boss, events)) rest(boss);
      return;
    case "toppling":
      rampageTick(state, boss, events);
  }
}

/** He searches. A noise calls him: he turns to it and runs. */
function grope(state: GameState, boss: Watchman, events: SimEvent[]): void {
  const found = gropeTick(state, boss, events);
  if (found === "done") startReturn(boss, topOf(state));
  if (found === "heard") {
    boss.fired = 0;
    boss.feinted = true;
    startListening(boss, "charge", BOSS.grope.lungeSeconds, events);
  }
}

/** A new crystal grows at once at the place of each broken one. */
function growAll(state: GameState, events: SimEvent[]): void {
  for (const crystal of watchCrystalsOf(state)) {
    if (crystal.state !== "gone") continue;
    setState(crystal, "growing");
    events.push({ type: "watchman-sprout", x: crystal.x, y: crystal.y });
  }
}

/** Moves the Watchman for one tick. */
export function moveWatchman(state: GameState, boss: Watchman, events: SimEvent[]): void {
  followHit(boss);
  followNoise(state, boss, events);
  const { x, y } = boss;
  act(state, boss, events);
  echoGoesOn(state, boss, events);
  moveFeelers(boss, state.tick);
  // His legs step with his way. With the ground of the arrival they stand still.
  if (boss.state !== "entering") boss.gait += Math.hypot(boss.x - x, boss.y - y) / BOSS.stride;
}

/**
 * After a hit: he flinches, more in his weak moment. A new phase starts with a cry of rage: he runs back to his post. At
 * the start of the last phase, a drop falls for Seven.
 */
export function hurtWatchman(
  state: GameState,
  boss: Watchman,
  before: number,
  events: SimEvent[],
): void {
  flinch(boss, before, isWatchmanOpen(boss));
  if (!nextPhase(boss, events)) return;
  boss.attacks = 0;
  boss.fired = 0;
  boss.rampage = false;
  boss.heard = null;
  boss.rings = [];
  boss.bursts = [];
  const { side } = BOSS.post;
  setWatchmanWay(boss, clamp(boss.x * 0.6, -side, side), topOf(state));
  if (boss.phase === 3) dropHelp(state, boss.x, boss.y);
}

/** His death: a shower of pollen. */
export function watchmanDied(state: GameState, boss: Watchman): void {
  dropShower(state, boss.x, boss.y, BOSS.lootClumps);
}

/** True while the bot does not take him as its target. */
export function botIgnoresWatchman(boss: Watchman): boolean {
  return isWatchmanUntouchable(boss) || boss.state === "charging";
}

/** The states in which `bot-watchman.ts` knows better than a fixed distance where the bot can be. */
const KNOWN: ReadonlySet<Watchman["state"]> = new Set(["charging", "groping", "stunned", "bumped"]);

/** The distance that the bot keeps from his middle. */
export function watchmanKeep(boss: Watchman): number | null {
  return isWatchmanUntouchable(boss) || KNOWN.has(boss.state) ? null : BOSS.post.keep;
}

/** How long a crystal still rings, from 0 to 1: for its light. */
export function crystalRing(crystal: { ringTicks: number }): number {
  return clamp(crystal.ringTicks / ticksOf(WATCH_CRYSTAL.ringSeconds * 0.35), 0, 1);
}
