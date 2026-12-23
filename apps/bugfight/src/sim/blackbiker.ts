import { BLACK_BIKER as BOSS, type BlackBikerGroup } from "../content/blackbiker.ts";
import { flinch, followHit, newBossParts, nextPhase, roar } from "./boss.ts";
import {
  burnout,
  drill,
  race,
  ram,
  startBurnout,
  startDrill,
  startGang,
  startRace,
  startRam,
  topOf,
  whistle,
} from "./blackbiker-attacks.ts";
import {
  bikerAfter,
  bikerPart,
  bikerPhase,
  bikerPostOf,
  isBikerOpen,
  isBikerUntouchable,
  nextBikerAttack,
  setBikerWay,
  turnBiker,
} from "./blackbiker-body.ts";
import { rollNextPost } from "./blackbiker-post.ts";
import { clamp, smooth } from "./curves.ts";
import { setState, ticksOf } from "./enemy-helpers.ts";
import type { SimEvent } from "./events.ts";
import { FIELD, TICK_SECONDS } from "./field.ts";
import { moveOnWay } from "./floor-entrance.ts";
import { dropHelp, dropShower } from "./loot.ts";
import type { BlackBiker, Enemy, GameState } from "./state.ts";

/**
 * The Black Biker, the second mini boss of chapter 7: its entrance as a shadow, its rest on its line, its three phases and
 * its death. See `BLACK_BIKER` in `content/blackbiker.ts`. Its attacks are in `blackbiker-attacks.ts`, its roads in
 * `blackbiker-roads.ts`, its body in `blackbiker-body.ts`, the post in `blackbiker-post.ts` and its gang in
 * `blackbiker-gang.ts`.
 */

/** Out of the field: it waits there in its entrance. */
const FAR_OUT = { x: FIELD.width / 2 + 420, y: FIELD.height / 2 + 220 };

/** Adds the Black Biker of a boss fight to the list. It waits out of the field. */
export function addBlackBiker(_group: BlackBikerGroup, enemies: Enemy[]): void {
  const { x, y } = FAR_OUT;
  enemies.push({
    kind: "blackbiker",
    id: enemies.length + 1,
    ...{ x, y, prevX: x, prevY: y },
    hitPoints: BOSS.hitPoints,
    ...{ state: "waiting", stateTicks: 0, delayTicks: 0, gasTicks: 0 },
    ...{ aimX: 0, aimY: -1, attackTicks: 0, attacks: 0, races: 0, fired: 0 },
    ...{ road: [], nextRoad: [], along: 0, speed: 0, sprayWay: 0, emberWay: 0 },
    ...{ slip: 0, leads: false, fromX: x, fromY: y, toX: 0, toY: 0 },
    ...{ markX: 0, markY: 0, side: 1, dizzy: 0, hole: 0, up: 0 },
    ...{ embers: [], frontHit: false },
    ...newBossParts(BOSS.hitPoints),
  });
}

/** The times of its entrance: the first time, or short in a new try. The arrival comes before. */
function entranceOf(state: GameState) {
  const { entrance, entrySeconds } = BOSS;
  if (state.round.again) return { ...entrance, ...entrance.again, arrival: 0 };
  // The first shadow comes while the ground still brakes.
  return { ...entrance, arrival: entrySeconds * 0.72 };
}

/**
 * Its shadow in the entrance: the place on the ground and the direction of the pass that runs now, or null between two
 * passes. The first one goes to the right, the second one lower and to the left.
 */
export function shadowPass(
  state: GameState,
  boss: BlackBiker,
): { x: number; y: number; side: 1 | -1; pass: number } | null {
  if (boss.state !== "entering") return null;
  const { arrival, quietSeconds, passSeconds, passes } = entranceOf(state);
  const seconds = boss.stateTicks * TICK_SECONDS - arrival - quietSeconds;
  const pass = Math.floor(seconds / passSeconds);
  if (seconds < 0 || pass >= passes) return null;
  // A pass takes most of its time, then a short silence.
  const part = Math.min((seconds / passSeconds - pass) / 0.8, 1);
  const side = pass % 2 === 0 ? 1 : -1;
  const wide = FIELD.width / 2 + 260;
  const x = side * (-wide + 2 * wide * part);
  const from = pass % 2 === 0 ? 190 : -40;
  return { x, y: from - 90 * Math.sin(part * Math.PI) * side, side, pass };
}

/** Its entrance in one tick: its shadow, then it races in and brakes in the middle, looks at Seven and revs up. */
function enterArena(state: GameState, boss: BlackBiker, events: SimEvent[]): void {
  const { arrival, quietSeconds, passSeconds, passes, brakeSeconds, lookSeconds } =
    entranceOf(state);
  if (boss.state === "waiting") setState(boss, "entering");
  if (boss.state === "entering") {
    const first = ticksOf(arrival + quietSeconds);
    const since = boss.stateTicks - first;
    if (since >= 0 && since % ticksOf(passSeconds) === 0 && since < passes * ticksOf(passSeconds))
      events.push({ type: "blackbiker-pass", x: 0, y: 0 });
    if (!bikerAfter(boss, arrival + quietSeconds + passes * passSeconds)) return;
    setState(boss, "noticing");
    boss.x = FAR_OUT.x;
    boss.y = 330;
    boss.prevX = boss.x;
    boss.prevY = boss.y;
    setBikerWay(boss, 0, topOf(state) - 20);
    boss.aimX = -1;
    boss.aimY = 0;
    events.push({ type: "blackbiker-brake", x: FIELD.width / 2 - 120, y: 300 });
    return;
  }
  // It comes in fast and brakes: most of the way is over in the first half of the time. Its back slides around.
  const part = bikerPart(boss, brakeSeconds);
  const way = 1 - (1 - part) ** 2.6;
  boss.x = boss.fromX + (boss.toX - boss.fromX) * way;
  boss.y = boss.fromY + (boss.toY - boss.fromY) * way;
  if (part < 1) {
    const slide = smooth((part - 0.25) / 0.6) * 0.75;
    turnBiker(boss, -Math.cos(slide), Math.sin(slide), 12);
    return;
  }
  // It stands. Its head turns to Seven, then it revs up.
  const { player } = state;
  if (bikerAfter(boss, brakeSeconds + lookSeconds * 0.3))
    turnBiker(boss, player.x - boss.x, player.y - boss.y, 5);
  if (boss.stateTicks === ticksOf(brakeSeconds + lookSeconds * 0.45))
    events.push({ type: "blackbiker-rev", x: boss.x, y: boss.y });
  if (bikerAfter(boss, brakeSeconds + lookSeconds)) roar(boss, events);
}

/** It hangs on its line and waits for its next attack. */
function rest(boss: BlackBiker, seconds = bikerPhase(boss).pauseSeconds): void {
  setState(boss, "idling");
  boss.up = 0;
  boss.slip = 0;
  boss.leads = false;
  boss.road = [];
  boss.nextRoad = [];
  boss.attackTicks = ticksOf(seconds);
}

/** Its next attack: the next one in the list of its phase. Thus no attack comes two times in a row. */
function attack(state: GameState, boss: BlackBiker, events: SimEvent[]): void {
  const next = nextBikerAttack(boss);
  boss.attacks += 1;
  boss.fired = 0;
  switch (next) {
    case "race":
      startRace(state, boss, events);
      return;
    case "burnout":
      startBurnout(boss);
      return;
    case "ram":
      startRam(state, boss, events);
      return;
    case "drill":
      startDrill(state, boss, events);
      return;
    case "gang":
      startGang(boss, events);
  }
}

/** Its rest on its line: it follows Seven slowly and hums. */
function idle(state: GameState, boss: BlackBiker, group: BlackBikerGroup): void {
  const { speed, follow, side, bob } = BOSS.hover;
  const goal = clamp(state.player.x * follow, -side, side);
  const step = speed * TICK_SECONDS;
  boss.x += clamp(goal - boss.x, -step, step);
  const line = group.top + bob * Math.sin(state.tick * TICK_SECONDS * 2.4);
  boss.y += clamp(line - boss.y, -step * 2.4, step * 2.4);
  turnBiker(boss, (goal - boss.x) * 0.003, -1, 6);
}

/** The sparks of its exhaust burn out. */
function coolEmbers(boss: BlackBiker): void {
  for (const ember of boss.embers) ember.ticks -= 1;
  if (boss.embers.some((ember) => ember.ticks <= 0))
    boss.embers = boss.embers.filter((ember) => ember.ticks > 0);
}

/** Moves the Black Biker for one tick. */
export function moveBlackBiker(
  state: GameState,
  boss: BlackBiker,
  group: BlackBikerGroup,
  events: SimEvent[],
): void {
  followHit(boss);
  coolEmbers(boss);
  const post = bikerPostOf(state);
  if (post !== undefined) post.occupied = boss.state === "inside";
  switch (boss.state) {
    case "waiting":
    case "entering":
    case "noticing":
      enterArena(state, boss, events);
      return;
    case "roaring":
      turnBiker(boss, 0, -1, 4);
      if (bikerAfter(boss, BOSS.roarSeconds)) rest(boss);
      return;
    case "raging":
      moveOnWay(boss, BOSS.rageSeconds * 0.5);
      boss.up = 0;
      turnBiker(boss, 0, -1, 6);
      // Its cry shakes the next post off the fence.
      if (boss.stateTicks === ticksOf(0.5)) rollNextPost(state, boss.phase, events);
      if (bikerAfter(boss, BOSS.rageSeconds)) rest(boss);
      return;
    case "idling":
      idle(state, boss, group);
      boss.attackTicks -= 1;
      if (boss.attackTicks <= 0) attack(state, boss, events);
      return;
    case "crashed":
      if (bikerAfter(boss, boss.dizzy)) rest(boss, 0.85);
      return;
    case "braking":
      brakeTick(state, boss, events);
      return;
    case "revving":
    case "racing":
    case "skidding":
      race(state, boss, events);
      return;
    case "aiming":
    case "ramming":
      ram(state, boss, events);
      return;
    case "parking":
    case "burning":
      if (burnout(state, boss, events)) rest(boss);
      return;
    case "landing":
    case "gnawing":
    case "inside":
    case "looking":
      if (drill(state, boss, events)) rest(boss);
      return;
    case "whistling":
      whistle(state, boss, events);
  }
}

/** It brakes after its road, or after its ram. After the road of its gang, it leaves the stage to the gang. */
function brakeTick(state: GameState, boss: BlackBiker, events: SimEvent[]): void {
  const done = boss.road.length > 0 ? race(state, boss, events) : ram(state, boss, events);
  if (!done) return;
  rest(boss, boss.leads && boss.phase < 3 ? BOSS.gang.restSeconds : undefined);
}

/**
 * After a hit: it flinches, more in its weak moment. A new phase starts with a cry of rage: it flies back to its line. At
 * the start of the last phase, a drop falls for Seven.
 */
export function hurtBlackBiker(
  state: GameState,
  boss: BlackBiker,
  before: number,
  events: SimEvent[],
): void {
  flinch(boss, before, isBikerOpen(boss));
  if (!nextPhase(boss, events)) return;
  boss.attacks = 0;
  boss.races = 0;
  boss.fired = 0;
  boss.leads = false;
  boss.road = [];
  boss.nextRoad = [];
  boss.slip = 0;
  const { side } = BOSS.hover;
  setBikerWay(boss, clamp(boss.x, -side, side), topOf(state));
  if (boss.phase === 3) dropHelp(state, boss.x, boss.y);
}

/** Its death: a shower of pollen. */
export function blackBikerDied(state: GameState, boss: BlackBiker): void {
  dropShower(state, boss.x, boss.y, BOSS.lootClumps);
}

/** The states in which it races through the field: the bot gets out of its way, and does not follow it. */
const ON_THE_ROAD: ReadonlySet<BlackBiker["state"]> = new Set([
  "racing",
  "ramming",
  "skidding",
  "aiming",
]);

/** True while the bot does not take it as its target. */
export function botIgnoresBlackBiker(boss: BlackBiker): boolean {
  return isBikerUntouchable(boss) || boss.state === "inside" || boss.state === "ramming";
}

/** The distance that the bot keeps from its middle. On its roads, `bot-blackbiker.ts` knows better. */
export function blackBikerKeep(boss: BlackBiker): number | null {
  if (botIgnoresBlackBiker(boss) || ON_THE_ROAD.has(boss.state) || isBikerOpen(boss)) return null;
  return BOSS.hover.keep;
}
