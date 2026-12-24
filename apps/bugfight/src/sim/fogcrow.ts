import {
  CROW_THING,
  FOG_CROW as BOSS,
  type FogCrowAttack,
  type FogCrowGroup,
} from "../content/fogcrow.ts";
import { flinch, followHit, newBossParts, nextPhase, roar } from "./boss.ts";
import { clamp, shortestTurn, smooth } from "./curves.ts";
import { setState, ticksOf } from "./enemy-helpers.ts";
import type { SimEvent } from "./events.ts";
import { FIELD, TICK_SECONDS } from "./field.ts";
import { moveOnWay } from "./floor-entrance.ts";
import {
  galeTick,
  hopHome,
  moveFeint,
  moveFlock,
  noteSeven,
  peckTick,
  setCrowWay,
  shadeTick,
  startAim,
  startFlock,
  startGale,
  startJump,
  startPick,
  startShade,
  stationOf,
  swayFeathers,
  tossTick,
} from "./fogcrow-attacks.ts";
import {
  crowAfter,
  crowPart,
  fogCrowPhase,
  isCrowAway,
  isCrowBare,
  isCrowUntouchable,
  onCrow,
  turnCrow,
} from "./fogcrow-body.ts";
import { crowThingsOf, isTempting, thingSpeed } from "./fogcrow-things.ts";
import { dropHelp, dropShower } from "./loot.ts";
import { random } from "./random.ts";
import type { CrowThing, Enemy, FogCrow, GameState } from "./state.ts";

/**
 * The Fog Crow, the second mini boss of chapter 9: her entrance as a shade, her places at the edge of the field, her three
 * phases, the shiny things that draw her, and her death. See `FOG_CROW` in `content/fogcrow.ts`. Her attacks are in
 * `fogcrow-attacks.ts`, her body in `fogcrow-body.ts`, her things in `fogcrow-things.ts`.
 */

/** Adds the Fog Crow of a boss fight to the list. She waits high over the field, out of it. */
export function addFogCrow(_group: FogCrowGroup, enemies: Enemy[]): void {
  const x = -FIELD.width;
  enemies.push({
    kind: "fogcrow",
    id: enemies.length + 1,
    ...{ x, y: 0, prevX: x, prevY: 0 },
    hitPoints: BOSS.hitPoints,
    ...{ state: "waiting", stateTicks: 0, delayTicks: 0, gasTicks: 0 },
    ...{ aimX: 0, aimY: -1, neck: 0, air: 1, station: 0 },
    ...{ attackTicks: 0, attacks: 0, fired: 0, planned: null, hunting: false, thrown: 0 },
    ...{ fromX: x, fromY: 0, toX: x, toY: 0, markX: 0, markY: 0, feint: null },
    ...{ sevenX: 0, sevenY: 0, leadX: 0, leadY: 0 },
    ...{ side: 1, gapX: 0, flock: [], lure: 0, lureTicks: 0, struck: "body" },
    ...newBossParts(BOSS.hitPoints),
  });
}

/** Her shade glides over the cap two times, then she lands at her place. */
function enterAsShade(state: GameState, boss: FogCrow, events: SimEvent[]): void {
  const { passes, landSeconds, again } = BOSS.entrance;
  const seconds = boss.stateTicks * TICK_SECONDS;
  const land = state.round.again ? again.landSeconds : landSeconds;
  const home = stationOf(state, boss);
  const { fallSeconds } = BOSS.shade;
  if (seconds >= land - fallSeconds) {
    boss.x = home.x;
    boss.y = home.y;
    boss.aimX = home.aimX;
    boss.aimY = home.aimY;
    boss.air = clamp((land - seconds) / fallSeconds, 0, 1);
    if (seconds < land) return;
    boss.air = 0;
    setState(boss, "noticing");
    events.push({ type: "fogcrow-thud", x: boss.x, y: boss.y });
    return;
  }
  if (state.round.again) return;
  for (const [number, { from, to, y }] of passes.entries()) {
    if (seconds < from || seconds > to) continue;
    const side = number % 2 === 0 ? -1 : 1;
    const way = (seconds - from) / (to - from);
    boss.x = side * (1 - 2 * way) * (FIELD.width / 2 + 460);
    boss.y = y + 60 * Math.sin(way * Math.PI);
    boss.aimX = -side;
    boss.aimY = 0;
    if (boss.stateTicks === ticksOf(from) + 1)
      events.push({ type: "fogcrow-glide", x: side * 700, y });
  }
}

/** She picks up the bottle cap, looks at it, and turns her eye to Seven. Then she cries. */
function notice(state: GameState, boss: FogCrow, events: SimEvent[]): void {
  const { noticeSeconds, again } = BOSS.entrance;
  const seconds = state.round.again ? again.noticeSeconds : noticeSeconds;
  const part = crowPart(boss, seconds);
  boss.neck = 24 * Math.sin(clamp(part / 0.5, 0, 1) * Math.PI);
  if (boss.stateTicks === ticksOf(seconds * 0.3)) {
    for (const thing of crowThingsOf(state)) setState(thing, "fading");
    const at = onCrow(boss, BOSS.body.tip, 0);
    events.push({ type: "fogcrow-pick", x: at.x, y: at.y });
  }
  if (!crowAfter(boss, seconds)) return;
  boss.neck = 0;
  roar(boss, events);
}

/** She sits at her place and waits for her next attack. */
function rest(boss: FogCrow): void {
  setState(boss, "watching");
  boss.neck = 0;
  boss.air = 0;
  boss.hunting = false;
  boss.attackTicks = ticksOf(fogCrowPhase(boss).pauseSeconds);
}

/** Her next place: in the first phase one of the three at the top, later also the sides. Never the same one again. */
function nextStation(state: GameState, boss: FogCrow): number {
  const count = boss.phase === 1 ? 3 : BOSS.stations.length + 1;
  return (boss.station + 1 + Math.floor(random(state) * (count - 1))) % count;
}

/** Her next attack: the next one in the list of her phase. Thus no attack comes two times in a row. */
function attack(state: GameState, boss: FogCrow, events: SimEvent[]): void {
  const { attacks } = fogCrowPhase(boss);
  const next: FogCrowAttack | undefined = attacks[boss.attacks % attacks.length];
  boss.attacks += 1;
  boss.fired = 0;
  switch (next) {
    case "shade":
      startShade(boss, events);
      return;
    case "peck":
      startAim(state, boss, events);
      return;
    case "throw":
      startPick(boss, events);
      return;
    case "gale":
      // She beats her wings only at the top edge.
      if (boss.station === 0) {
        startGale(state, boss, events);
        return;
      }
      boss.planned = "gale";
      hopHome(state, boss, 0, events);
      return;
    case "flock":
      startFlock(boss, events);
      return;
    case "hunt":
      startJump(state, boss, events);
      return;
    case undefined:
  }
}

/** She sits and follows Seven with her head, but only so far from the direction of her place. */
function watch(state: GameState, boss: FogCrow): void {
  const { speed, most } = BOSS.turn;
  const { aimX, aimY } = stationOf(state, boss);
  const middle = Math.atan2(aimY, aimX);
  const wanted = Math.atan2(state.player.y - boss.y, state.player.x - boss.x);
  const angle = middle + clamp(shortestTurn(middle, wanted), -most, most);
  turnCrow(boss, Math.cos(angle), Math.sin(angle), speed);
}

/** One tick of a hop: she flies in a flat bow and lands. */
function hop(state: GameState, boss: FogCrow, events: SimEvent[]): void {
  const seconds = boss.hunting ? BOSS.hunt.jumpSeconds : BOSS.hopSeconds;
  const part = moveOnWay(boss, seconds);
  boss.air = 0.34 * Math.sin(part * Math.PI);
  boss.neck *= 0.8;
  if (boss.hunting) turnCrow(boss, state.player.x - boss.x, state.player.y - boss.y, 5);
  else {
    const { aimX, aimY } = stationOf(state, boss);
    turnCrow(boss, aimX, aimY, 7);
  }
  if (part < 1) return;
  boss.air = 0;
  events.push({ type: "fogcrow-land", x: boss.x, y: boss.y });
  if (boss.hunting) {
    startAim(state, boss, events);
    return;
  }
  if (boss.planned === "gale") {
    boss.planned = null;
    startGale(state, boss, events);
    return;
  }
  rest(boss);
}

/** The states in which a shiny thing draws her. */
const LURED_FROM: ReadonlySet<FogCrow["state"]> = new Set([
  "watching",
  "aiming",
  "lifting",
  "landed",
  "picking",
  "folding",
  "calling",
]);

/** A thing that Seven shot flies against her head: it clangs, and it costs her hit points. */
function clonk(state: GameState, boss: FogCrow, thing: CrowThing, events: SimEvent[]): void {
  if (!thing.mine || thing.state !== "sliding" || thingSpeed(thing) < 150) return;
  const head = onCrow(boss, BOSS.body.head + boss.neck, 0);
  const reach = BOSS.body.headRadius + CROW_THING.radius;
  const [x, y] = [head.x - thing.x, head.y - thing.y];
  // A thing that already flies back from her head does not clang again.
  if (Math.hypot(x, y) > reach || thing.speedX * x + thing.speedY * y <= 0) return;
  thing.shoved = CROW_THING.lureAt;
  thing.speedX *= -0.45;
  thing.speedY *= -0.45;
  const before = boss.hitPoints;
  // It never kills her: the last hit belongs to a weapon of Seven.
  boss.hitPoints = Math.max(boss.hitPoints - CROW_THING.clonk / state.round.toughness, 1);
  events.push({ type: "fogcrow-clonk", x: thing.x, y: thing.y });
  hurtFogCrow(state, boss, before, events);
}

/** A shiny thing that Seven shot around: she must have it. Returns true if it draws her now. */
function crave(state: GameState, boss: FogCrow, events: SimEvent[]): boolean {
  const things = crowThingsOf(state);
  if (!isCrowUntouchable(boss)) for (const thing of things) clonk(state, boss, thing, events);
  if (boss.lureTicks > 0 || !LURED_FROM.has(boss.state)) return false;
  const thing = things.find(isTempting);
  if (thing === undefined) return false;
  setState(boss, "craving");
  boss.lure = thing.id;
  boss.hunting = false;
  thing.speedX = 0;
  thing.speedY = 0;
  setState(thing, "lying");
  const x = thing.x - boss.x;
  const y = thing.y - boss.y;
  const far = Math.max(Math.hypot(x, y), 1);
  const { reach } = BOSS.lure;
  setCrowWay(boss, thing.x - (x / far) * reach, thing.y - (y / far) * reach);
  events.push({ type: "fogcrow-crave", x: thing.x, y: thing.y });
  return true;
}

/** She bows over the shiny thing, and her neck is bare. At the end she takes the thing. Returns true then. */
function bow(state: GameState, boss: FogCrow, events: SimEvent[]): boolean {
  const { turnSeconds, bareSeconds, restSeconds } = BOSS.lure;
  const thing = crowThingsOf(state).find(({ id }) => id === boss.lure);
  boss.air = 0.12 * Math.sin(moveOnWay(boss, turnSeconds) * Math.PI);
  boss.neck += (34 - boss.neck) * 0.12;
  if (thing !== undefined) turnCrow(boss, thing.x - boss.x, thing.y - boss.y, 7);
  if (!crowAfter(boss, turnSeconds + bareSeconds)) return false;
  boss.lureTicks = ticksOf(restSeconds);
  boss.air = 0;
  if (thing !== undefined) setState(thing, "fading");
  events.push({ type: "fogcrow-pick", x: boss.x, y: boss.y });
  return true;
}

/** Moves the Fog Crow for one tick. */
export function moveFogCrow(
  state: GameState,
  boss: FogCrow,
  _group: FogCrowGroup,
  events: SimEvent[],
): void {
  followHit(boss);
  boss.lureTicks = Math.max(boss.lureTicks - 1, 0);
  noteSeven(state, boss);
  moveFeint(boss);
  moveFlock(state, boss, events);
  swayFeathers(state);
  if (crave(state, boss, events)) return;
  switch (boss.state) {
    case "waiting":
      setState(boss, "entering");
      return;
    case "entering":
      enterAsShade(state, boss, events);
      return;
    case "noticing":
      notice(state, boss, events);
      return;
    case "roaring":
      if (crowAfter(boss, BOSS.roarSeconds)) rest(boss);
      return;
    case "raging":
      boss.air *= 0.9;
      boss.neck *= 0.9;
      moveOnWay(boss, BOSS.rageSeconds * 0.45);
      watch(state, boss);
      if (crowAfter(boss, BOSS.rageSeconds)) rest(boss);
      return;
    case "watching":
      watch(state, boss);
      boss.attackTicks -= 1;
      if (boss.attackTicks <= 0) attack(state, boss, events);
      return;
    case "hopping":
      hop(state, boss, events);
      return;
    case "leaving":
    case "gliding":
    case "falling":
    case "landed":
      if (shadeTick(state, boss, boss.state, events)) startAim(state, boss, events);
      return;
    case "aiming":
    case "pecking":
    case "lifting":
      if (!peckTick(state, boss, boss.state, events)) return;
      if (boss.hunting && boss.fired < fogCrowPhase(boss).jumps) startJump(state, boss, events);
      else hopHome(state, boss, nextStation(state, boss), events);
      return;
    case "picking":
    case "tossing":
      if (tossTick(state, boss, boss.state, events)) rest(boss);
      return;
    case "spreading":
    case "beating":
    case "folding":
      if (galeTick(state, boss, boss.state, events)) rest(boss);
      return;
    case "calling":
      if (crowAfter(boss, BOSS.flock.callSeconds)) rest(boss);
      return;
    case "craving":
      if (bow(state, boss, events)) hopHome(state, boss, nextStation(state, boss), events);
  }
}

/**
 * After a hit: she flinches, more while her neck is bare. A new phase starts with a cry of rage: she goes back to the top
 * edge. At the start of the last phase, a drop falls for Seven.
 */
export function hurtFogCrow(
  state: GameState,
  boss: FogCrow,
  before: number,
  events: SimEvent[],
): void {
  flinch(boss, before, isCrowBare(boss));
  if (!nextPhase(boss, events)) return;
  for (const thing of crowThingsOf(state)) setState(thing, "fading");
  boss.attacks = 0;
  boss.fired = 0;
  boss.planned = null;
  boss.hunting = false;
  boss.flock = [];
  boss.feint = null;
  boss.station = 0;
  const { x, y } = stationOf(state, boss);
  setCrowWay(boss, x, y);
  if (boss.phase === 3) dropHelp(state, 0, 200);
}

/** Her death: a shower of pollen. */
export function fogCrowDied(state: GameState, boss: FogCrow): void {
  const inside = (value: number, most: number) => clamp(value, -most, most);
  dropShower(state, inside(boss.x, 600), inside(boss.y, 250), BOSS.lootClumps);
}

/** The states in which her head moves too fast: the bot gets out of her way and does not follow it. */
const ON_THE_WAY: ReadonlySet<FogCrow["state"]> = new Set(["pecking", "hopping", "falling"]);

/** True while the bot does not take her as its target. */
export function botIgnoresFogCrow(boss: FogCrow): boolean {
  return isCrowUntouchable(boss) || ON_THE_WAY.has(boss.state);
}

/** How large she looks: a little larger while she is over the ground. */
export function fogCrowHeight(boss: FogCrow): number {
  return 1 + 0.32 * boss.air;
}

/** How well she shows: high in the fog, only her shade is left. */
export function fogCrowOpacity(boss: FogCrow): number {
  return isCrowAway(boss) ? 1 - smooth((boss.air - 0.4) / 0.35) : 1;
}
