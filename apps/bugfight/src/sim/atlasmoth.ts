import {
  ATLAS_MOTH as BOSS,
  type AtlasMothAttack,
  type AtlasMothGroup,
} from "../content/atlasmoth.ts";
import { flinch, followHit, newBossParts, nextPhase, roar } from "./boss.ts";
import {
  after,
  atlasMothPhase,
  isAtlasMothOpen,
  isAtlasMothUntouchable,
  partOf,
} from "./atlasmoth-body.ts";
import {
  attackTick,
  blowStones,
  driftScales,
  HIGH_UP,
  lampOf,
  ON_FLOOR,
  setWay,
  sideOfSeven,
  startCobra,
  startDisplay,
  startGust,
  startScales,
  startSpiral,
  turnHead,
} from "./atlasmoth-attacks.ts";
import { clamp, smooth } from "./curves.ts";
import { setState, ticksOf } from "./enemy-helpers.ts";
import type { SimEvent } from "./events.ts";
import { FIELD, TICK_SECONDS } from "./field.ts";
import { floorEntrance, moveOnWay } from "./floor-entrance.ts";
import { dropHelp, dropShower } from "./loot.ts";
import type { AtlasMoth, Enemy, GameState } from "./state.ts";

/**
 * The Atlas Moth, the second mini boss of chapter 6: its entrance on the floor of the palm house, its flight on its line,
 * its three phases, the lamps that draw it in, and its death. See `ATLAS_MOTH` in `content/atlasmoth.ts`. Its attacks are
 * in `atlasmoth-attacks.ts`, its body in `atlasmoth-body.ts`.
 */

/** Adds the Atlas Moth of a boss fight to the list. It waits on the floor, out of the field. */
export function addAtlasMoth(_group: AtlasMothGroup, enemies: Enemy[]): void {
  const y = BOSS.entrance.floorY + FIELD.height;
  enemies.push({
    kind: "atlasmoth",
    id: enemies.length + 1,
    ...{ x: 0, y, prevX: 0, prevY: y },
    hitPoints: BOSS.hitPoints,
    ...{ state: "waiting", stateTicks: 0, delayTicks: 0, gasTicks: 0 },
    ...{ aimX: 0, aimY: -1, attackTicks: 0, attacks: 0, fired: 0 },
    ...{ side: 1, nextWind: 1, turn: 0, markX: 0, markY: 0, wind: 0 },
    ...{ underTicks: 0, reflexTicks: 0, lamp: 0, angle: 0, spiralFrom: 0 },
    ...{ lureTicks: 0, fell: false, reflex: false, wingHit: false },
    ...{ fromX: 0, fromY: 0, toX: 0, toY: 0, up: 0 },
    ...newBossParts(BOSS.hitPoints),
  });
}

/** Its entrance in one tick: it rests on the floor, comes with the ground, wakes up and flies up. Then it cries. */
function enterArena(
  state: GameState,
  boss: AtlasMoth,
  group: AtlasMothGroup,
  events: SimEvent[],
): void {
  if (boss.state === "waiting") setState(boss, "entering");
  const step = boss.state === "noticing" || boss.state === "rising" ? boss.state : "entering";
  const next = floorEntrance(state, boss, step, BOSS.entrance, BOSS.entrySeconds, group.top);
  if (step === "noticing") turnHead(boss, state.player.x - boss.x, state.player.y - boss.y, 1.5);
  if (step === "rising") turnHead(boss, 0, -1, 3);
  if (next === step) return;
  if (next === "roar") {
    roar(boss, events);
    return;
  }
  setState(boss, next);
  if (next === "noticing") events.push({ type: "atlasmoth-wake", x: boss.x, y: boss.y });
}

/** It waits for its next attack on its line. */
function rest(boss: AtlasMoth): void {
  setState(boss, "hovering");
  boss.up = 1;
  boss.attackTicks = ticksOf(atlasMothPhase(boss).pauseSeconds);
}

/** Its next attack: the next one in the list of its phase. Thus no attack comes two times in a row. */
function attack(state: GameState, boss: AtlasMoth, events: SimEvent[]): void {
  const { attacks } = atlasMothPhase(boss);
  const next: AtlasMothAttack | undefined = attacks[boss.attacks % attacks.length];
  boss.attacks += 1;
  boss.fired = 0;
  switch (next) {
    case "gust":
      startGust(boss, events);
      return;
    case "cobra":
      startCobra(boss, sideOfSeven(state, boss), events);
      return;
    case "scales":
      startScales(boss, events);
      return;
    case "display":
      startDisplay(state, boss);
      return;
    case "spiral":
      startSpiral(state, boss, events);
      return;
    case undefined:
  }
}

/** Its flight on its line: it follows Seven slowly, and it rocks with its slow beats. */
function hover(state: GameState, boss: AtlasMoth, group: AtlasMothGroup): void {
  const { speed, follow, side, bob, beatsPerSecond } = BOSS.hover;
  const goal = clamp(state.player.x * follow, -side, side);
  const step = speed * TICK_SECONDS;
  boss.x += clamp(goal - boss.x, -step, step);
  const time = state.tick * TICK_SECONDS;
  const line = group.top + bob * Math.sin(time * beatsPerSecond * 2 * Math.PI);
  boss.y += clamp(line - boss.y, -step, step);
  turnHead(boss, (goal - boss.x) * 0.002, -1, 1.2);
}

/**
 * Its reflex: when Seven stays under one of its wings, the snake head there strikes. Returns true if it struck.
 */
function reflex(state: GameState, boss: AtlasMoth, events: SimEvent[]): boolean {
  const { side, reflexSeconds, reflexRestSeconds } = BOSS.cobra;
  const { player } = state;
  const under = Math.abs(player.x - boss.x) > side && player.y < boss.y;
  boss.underTicks = under ? boss.underTicks + 1 : 0;
  if (boss.underTicks < ticksOf(reflexSeconds) || boss.reflexTicks > 0) return false;
  boss.underTicks = 0;
  boss.reflexTicks = ticksOf(reflexRestSeconds);
  boss.fired = 0;
  startCobra(boss, sideOfSeven(state, boss), events, true);
  return true;
}

/** The states in which a lamp that flares draws it in. */
const LURED_FROM: ReadonlySet<AtlasMoth["state"]> = new Set([
  "hovering",
  "lifting",
  "beating",
  "rearing",
  "shivering",
  "shadowing",
  "circling",
  "aiming",
  "returning",
]);

/**
 * A lamp that flares draws it in: it flies to the light. In its spiral, it falls at once. Returns true if a lamp drew it
 * in.
 */
function lure(state: GameState, boss: AtlasMoth, events: SimEvent[]): boolean {
  if (boss.lureTicks > 0 || !LURED_FROM.has(boss.state)) return false;
  const lamp = state.lamps.find((each) => each.flareTicks > 0);
  if (lamp === undefined) return false;
  boss.lureTicks = ticksOf(BOSS.lure.restSeconds);
  boss.lamp = lamp.id;
  boss.up = 1;
  events.push({ type: "atlasmoth-lured", x: boss.x, y: boss.y });
  if (boss.state === "circling" || boss.state === "aiming") {
    setState(boss, "dazed");
    boss.fell = true;
    setWay(boss, boss.x, boss.y - 30);
    events.push({ type: "atlasmoth-bump", x: boss.x, y: boss.y });
    return true;
  }
  setState(boss, "lured");
  boss.angle = Math.atan2(boss.y - lamp.y, boss.x - lamp.x);
  setWay(
    boss,
    lamp.x + Math.cos(boss.angle) * BOSS.lure.radius,
    lamp.y + Math.sin(boss.angle) * BOSS.lure.radius,
  );
  return true;
}

/** One tick in the light: it flies to the lamp, flutters around it, and lies dazed under it. Returns true at its end. */
function inTheLight(state: GameState, boss: AtlasMoth, events: SimEvent[]): boolean {
  const { goSeconds, flutterSeconds, radius, dazedSeconds, spiralDazedSeconds } = BOSS.lure;
  const lamp = lampOf(state, boss.lamp);
  if (boss.state === "lured") {
    moveOnWay(boss, goSeconds);
    if (lamp !== undefined) turnHead(boss, lamp.x - boss.x, lamp.y - boss.y, 6);
    if (after(boss, goSeconds)) setState(boss, "fluttering");
    return false;
  }
  if (boss.state === "fluttering") {
    if (lamp === undefined) return true;
    boss.angle += 2.2 * 2 * Math.PI * TICK_SECONDS;
    const close = radius * (1 - 0.6 * partOf(boss, flutterSeconds));
    boss.x = lamp.x + Math.cos(boss.angle) * close;
    boss.y = lamp.y + Math.sin(boss.angle) * close;
    turnHead(boss, -Math.sin(boss.angle), Math.cos(boss.angle), 12);
    if (!after(boss, flutterSeconds)) return false;
    // It bumps against the hot glass and falls under the lamp.
    setState(boss, "dazed");
    boss.fell = false;
    setWay(boss, lamp.x * 0.92, lamp.y - 60);
    events.push({ type: "atlasmoth-bump", x: boss.x, y: boss.y });
    return false;
  }
  const part = moveOnWay(boss, 0.35);
  boss.up = 1 + (ON_FLOOR - 1) * part;
  turnHead(boss, 0, -1, 2);
  return after(boss, boss.fell ? spiralDazedSeconds : dazedSeconds);
}

/** It flies back to its line. */
function startReturn(boss: AtlasMoth, group: AtlasMothGroup): void {
  setState(boss, "returning");
  setWay(boss, clamp(boss.x, -BOSS.hover.side, BOSS.hover.side), group.top);
}

/** The states of a weak moment and of the light, which end with a flight back to its line. */
const ENDS_LOW: ReadonlySet<AtlasMoth["state"]> = new Set(["displaying", "grounded", "dazed"]);

/** Moves the Atlas Moth for one tick. */
export function moveAtlasMoth(
  state: GameState,
  boss: AtlasMoth,
  group: AtlasMothGroup,
  events: SimEvent[],
): void {
  followHit(boss);
  boss.lureTicks = Math.max(boss.lureTicks - 1, 0);
  boss.reflexTicks = Math.max(boss.reflexTicks - 1, 0);
  // The wind dies when it does not beat its wings.
  if (boss.state !== "beating") {
    const fade = TICK_SECONDS / BOSS.gust.fadeSeconds;
    boss.wind = Math.sign(boss.wind) * Math.max(Math.abs(boss.wind) - fade, 0);
  }
  blowStones(state, boss.wind);
  driftScales(state, boss.wind);
  if (lure(state, boss, events)) return;
  switch (boss.state) {
    case "waiting":
    case "entering":
    case "noticing":
    case "rising":
      enterArena(state, boss, group, events);
      return;
    case "roaring":
      turnHead(boss, 0, -1, 3);
      if (after(boss, BOSS.roarSeconds)) rest(boss);
      return;
    case "raging":
      moveOnWay(boss, BOSS.rageSeconds * 0.6);
      boss.up = 1 + (boss.up - 1) * (1 - smooth(partOf(boss, 0.5)));
      turnHead(boss, 0, -1, 4);
      if (after(boss, BOSS.rageSeconds)) rest(boss);
      return;
    case "hovering":
      hover(state, boss, group);
      if (reflex(state, boss, events)) return;
      boss.attackTicks -= 1;
      if (boss.attackTicks <= 0) attack(state, boss, events);
      return;
    case "returning":
      boss.up = 1 + (boss.up - 1) * (1 - partOf(boss, BOSS.spiral.returnSeconds));
      moveOnWay(boss, BOSS.spiral.returnSeconds);
      turnHead(boss, 0, -1, 5);
      if (after(boss, BOSS.spiral.returnSeconds)) rest(boss);
      return;
    case "lured":
    case "fluttering":
    case "dazed":
      if (inTheLight(state, boss, events)) startReturn(boss, group);
      return;
    case "lifting":
    case "beating":
    case "rearing":
    case "striking":
    case "recoiling":
    case "shivering":
    case "shadowing":
    case "falling":
    case "displaying":
    case "circling":
    case "aiming":
    case "diving":
    case "grounded": {
      // In a gust and in its shiver, it still flies on its line.
      if (boss.state === "lifting" || boss.state === "beating" || boss.state === "shivering")
        hover(state, boss, group);
      const low = ENDS_LOW.has(boss.state);
      if (!attackTick(state, boss, boss.state, events)) return;
      if (low) startReturn(boss, group);
      else rest(boss);
    }
  }
}

/**
 * After a hit: it flinches, more in a weak moment. A new phase starts with a cry of rage: it flies back to its line. At the
 * start of the last phase, a drop falls for Seven.
 */
export function hurtAtlasMoth(
  state: GameState,
  boss: AtlasMoth,
  before: number,
  events: SimEvent[],
): void {
  flinch(boss, before, isAtlasMothOpen(boss));
  if (!nextPhase(boss, events)) return;
  boss.attacks = 0;
  boss.fired = 0;
  boss.up = Math.max(boss.up, 1);
  setWay(boss, clamp(boss.x, -BOSS.hover.side, BOSS.hover.side), state.wave.atlasMoth?.top ?? 190);
  if (boss.phase === 3) dropHelp(state, boss.x, boss.y);
}

/** Its death: a shower of pollen. */
export function atlasMothDied(state: GameState, boss: AtlasMoth): void {
  dropShower(state, boss.x, boss.y, BOSS.lootClumps);
}

/** The states in which it flies through the field or strikes: the bot gets out of its way, and does not follow it. */
const ON_THE_WAY: ReadonlySet<AtlasMoth["state"]> = new Set([
  "striking",
  "falling",
  "aiming",
  "diving",
  "circling",
]);

/** True while the bot does not take it as its target. */
export function botIgnoresAtlasMoth(boss: AtlasMoth): boolean {
  return isAtlasMothUntouchable(boss) || ON_THE_WAY.has(boss.state);
}

/** The distance that the bot keeps from its middle. In its attacks, `bot-atlasmoth.ts` knows better. */
export function atlasMothKeep(boss: AtlasMoth): number | null {
  if (isAtlasMothUntouchable(boss) || ON_THE_WAY.has(boss.state)) return null;
  return BOSS.hover.keep;
}

/** How high it flies now, as a factor of its size: smaller on the floor, larger high over its shadow. */
export function atlasMothHeight(boss: AtlasMoth): number {
  if (boss.state === "waiting" || boss.state === "entering" || boss.state === "noticing")
    return 1 - BOSS.entrance.sitting;
  if (boss.state === "rising") return 1 - BOSS.entrance.sitting * (1 - boss.up);
  return clamp(boss.up, ON_FLOOR, HIGH_UP);
}
