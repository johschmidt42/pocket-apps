import {
  IRON_WOODLOUSE as BOSS,
  type IronAttack,
  type IronPhase,
  type IronWoodlouseGroup,
} from "../content/ironwoodlouse.ts";
import { arrivalLeft } from "./arrival.ts";
import { entryStart, flinch, followHit, newBossParts, nextPhase, roar } from "./boss.ts";
import { clamp, smooth } from "./curves.ts";
import { aimAt, joinFight, setState, ticksOf, type Point } from "./enemy-helpers.ts";
import type { SimEvent } from "./events.ts";
import { FIELD, TICK_SECONDS } from "./field.ts";
import { entranceTimes, floorEntrance, moveOnWay } from "./floor-entrance.ts";
import {
  isBare,
  isIronOpen,
  isIronUntouchable,
  isSoftPlate,
  newPlates,
  plateCircles,
} from "./iron-armor.ts";
import { callDiscsBack, dropShell, throwPlate } from "./iron-parts.ts";
import {
  burstShell,
  dropBricks,
  dropNeedles,
  layFlame,
  moveIronThings,
  shootRing,
} from "./iron-things.ts";
import {
  bankTo,
  brakesAt,
  directionTo,
  homeWay,
  rollOn,
  wheelPlace,
  wheelStart,
  wheelStep,
} from "./iron-ways.ts";
import { dropHelp, dropShower } from "./loot.ts";
import { NO_TURN, rolled } from "./roll-turn.ts";
import type { Enemy, GameState, IronWoodlouse } from "./state.ts";
import { setRolling, wellWoodlouse } from "./woodlice.ts";

/**
 * The Iron Woodlouse, the boss of chapter 5: its entrance through the crates, its walk, its nine attacks, its moult, the well
 * and its five phases. See `IRON_WOODLOUSE` in `content/ironwoodlouse.ts`. Its armor is in `iron-armor.ts`, the ways of its
 * ball in `iron-ways.ts`, its discs and its old shells in `iron-parts.ts`, the bricks, the rust and the flames in
 * `iron-things.ts`.
 */

/** Adds the Iron Woodlouse of a boss fight to the list. It waits over the field. */
export function addIronWoodlouse(_group: IronWoodlouseGroup, enemies: Enemy[]): void {
  const start = entryStart(BOSS);
  enemies.push({
    kind: "ironwoodlouse",
    id: enemies.length + 1,
    ...{ x: 0, y: start, prevX: 0, prevY: start },
    hitPoints: BOSS.hitPoints,
    state: "waiting",
    ...{ stateTicks: 0, delayTicks: 0, gasTicks: 0 },
    ...{ attackTicks: 0, attacks: 0, next: null, fired: 0 },
    ...{ fromX: 0, fromY: 0, toX: 0, toY: 0, up: 0 },
    ...{ aimX: 1, aimY: 0, turnFrom: 0, turnBy: 0 },
    // It comes as a ball.
    ...{ curl: 1, bend: 0, spread: 0, air: 0 },
    ...{ speedX: 0, speedY: 0, roll: NO_TURN },
    plates: newPlates(),
    ...{ hitPlate: 3, hitJoint: false, hitForce: 0, openTicks: 0, dazzleTicks: 0 },
    ...{ soft: "none", softTicks: 0, moults: 0 },
    ...{ bricks: [], well: false, disturbed: 0 },
    ...{ heat: 0, lap: 0, lapSide: 1, flames: [], gapSide: 1 },
    ...newBossParts(BOSS.hitPoints),
    phase: 1,
  });
}

/** The rules of its phase now. */
function phaseOf(boss: IronWoodlouse): IronPhase {
  return BOSS.phases[boss.phase];
}

/** The length of its cry now, or null: its cry at its entrance and its cry of rage at a new phase. */
export function ironCry(boss: IronWoodlouse): number | null {
  if (boss.state === "roaring") return BOSS.roarSeconds;
  return boss.state === "raging" ? BOSS.rageSeconds : null;
}

/** The height of its line: behind the well, when it is open. */
export function ironLine(boss: IronWoodlouse, group: IronWoodlouseGroup): number {
  return boss.well ? BOSS.well.top : group.top;
}

/** The farthest that it walks to the side. */
const SIDE = FIELD.width / 2 - BOSS.walk.edge;

/** True when the time of the state is over: `seconds` after its start. */
function after(boss: IronWoodlouse, seconds: number): boolean {
  return boss.stateTicks >= ticksOf(seconds);
}

/** The part of the time of its state that is over, from 0 to 1. */
function partOf(boss: IronWoodlouse, seconds: number): number {
  return Math.min(boss.stateTicks / ticksOf(seconds), 1);
}

/** A value goes to its goal, at most one `seconds`th of 1 in a second. */
function approach(value: number, goal: number, seconds: number): number {
  const step = TICK_SECONDS / seconds;
  return value + clamp(goal - value, -step, step);
}

/** Its way from its place now to a point, for `moveOnWay()`. */
function setWay(boss: IronWoodlouse, toX: number, toY: number): void {
  boss.fromX = boss.x;
  boss.fromY = boss.y;
  boss.toX = toX;
  boss.toY = toY;
}

/** The ball moved in this tick: it turns by the way that it rolled. */
function turnBall(boss: IronWoodlouse): void {
  boss.roll = rolled(boss.roll, boss.x - boss.prevX, boss.y - boss.prevY, BOSS.radius);
}

/** The ball spins on the spot, in the direction of its aim. */
function spinBall(boss: IronWoodlouse, speed: number): void {
  const way = speed * TICK_SECONDS;
  boss.roll = rolled(boss.roll, boss.aimX * way, boss.aimY * way, BOSS.radius);
}

// The entrance.

/** The time since its heap of crates stands in the arena, in seconds: negative while the ground still comes. */
function crateTime(state: GameState, boss: IronWoodlouse): number {
  const { arrival } = entranceTimes(state, BOSS.entrance, BOSS.entrySeconds);
  return boss.stateTicks * TICK_SECONDS - arrival;
}

/**
 * The heap of crates for the view: its height now, and how much it rattles (0 to 1). Null when there is none: the ball broke
 * it, or this is a new try.
 */
export function cratesOf(
  state: GameState,
  boss: IronWoodlouse,
): { y: number; rattle: number } | null {
  if (state.round.again) return null;
  const { y, crateSeconds } = BOSS.crates;
  if (boss.state === "waiting") return { y: y + arrivalLeft(0), rattle: 0 };
  if (boss.state !== "entering") return null;
  const time = crateTime(state, boss);
  if (time >= crateSeconds + breakAfter) return null;
  const coming = time < 0 ? arrivalLeft(time + BOSS.entrySeconds) : 0;
  return { y: y + coming, rattle: clamp(time / crateSeconds, 0, 1) };
}

/** The place of the ball at the part `part` of its way through the crates: it brakes at the end. */
function entryY(part: number): number {
  const { from } = BOSS.crates;
  return BOSS.entrance.floorY + (from - BOSS.entrance.floorY) * (1 - part) ** 2;
}

/** The time that the ball needs from its start to the crates. */
const breakAfter =
  BOSS.crates.rollSeconds *
  (1 -
    Math.sqrt(
      (BOSS.crates.y + 70 - BOSS.entrance.floorY) / (BOSS.crates.from - BOSS.entrance.floorY),
    ));

/** Its entrance in one tick: the crates rattle, the ball breaks through, unrolls, sees Seven and walks to its line. */
function enterArena(
  state: GameState,
  boss: IronWoodlouse,
  group: IronWoodlouseGroup,
  events: SimEvent[],
): void {
  if (boss.state === "waiting") {
    setState(boss, "entering");
    return;
  }
  if (boss.state !== "entering" && boss.state !== "noticing" && boss.state !== "rising") return;
  if (boss.state !== "entering") boss.curl = approach(boss.curl, 0, 0.6);
  const next = floorEntrance(
    state,
    boss,
    boss.state,
    BOSS.entrance,
    BOSS.entrySeconds,
    ironLine(boss, group),
  );
  if (boss.state === "entering" && !state.round.again) breakIn(state, boss, events);
  if (next === "noticing" && boss.state === "entering") {
    events.push({ type: "iron-curl", x: boss.x, y: boss.y });
    boss.aimX = state.player.x >= 0 ? 1 : -1;
  }
  if (next === "roar") roar(boss, events);
  else if (next !== boss.state) setState(boss, next);
}

/** The iron ball behind the crates: it rolls down through them. */
function breakIn(state: GameState, boss: IronWoodlouse, events: SimEvent[]): void {
  const { y, crateSeconds, rollSeconds } = BOSS.crates;
  const time = crateTime(state, boss);
  const crates = { x: 0, y };
  // It rattles three times, stronger each time.
  if ([0.05, 0.6, 1.1].some((at) => Math.abs(time - at) < TICK_SECONDS / 2))
    events.push({ type: "iron-rattle", ...crates });
  const rolling = time - crateSeconds;
  boss.y = entryY(clamp(rolling / rollSeconds, 0, 1));
  if (rolling <= 0) boss.prevY = boss.y;
  if (Math.abs(rolling - breakAfter) < TICK_SECONDS / 2)
    events.push({ type: "iron-crates", ...crates });
  turnBall(boss);
}

// The walk.

/** It walks over Seven: its next attack comes after the time of its phase. */
function startWalk(boss: IronWoodlouse): void {
  setState(boss, "walking");
  boss.attackTicks = ticksOf(phaseOf(boss).walkSeconds);
}

/** It turns round: its head goes to the other side, and its body bends. Then `next` comes (null: it walks on). */
function startTurn(boss: IronWoodlouse, events: SimEvent[]): void {
  // Its head passes on the side of Seven: from the right (0) over the bottom to the left (-PI), and back.
  const toLeft = boss.aimX >= 0;
  const lean = Math.atan2(boss.aimY, Math.abs(boss.aimX));
  boss.turnFrom = toLeft ? lean : -Math.PI - lean;
  boss.turnBy = (toLeft ? -Math.PI : 0) - boss.turnFrom;
  setState(boss, "turning");
  events.push({ type: "iron-turn", x: boss.x, y: boss.y });
}

/** One tick of its turn. Returns true at its end. */
function turn(boss: IronWoodlouse): boolean {
  const part = partOf(boss, BOSS.walk.turnSeconds);
  const angle = boss.turnFrom + boss.turnBy * smooth(part);
  boss.aimX = Math.cos(angle);
  boss.aimY = Math.sin(angle);
  // Its head leads, and its tail follows: its body is a bow.
  boss.bend = Math.sin(Math.PI * part) * Math.sign(boss.turnBy);
  if (part < 1) return false;
  boss.aimX = Math.sign(boss.aimX);
  boss.aimY = 0;
  boss.bend = 0;
  return true;
}

/** Its body gets straight again: after an attack it lies with its head to the left or to the right. */
function straighten(boss: IronWoodlouse): void {
  boss.curl = approach(boss.curl, 0, 0.4);
  boss.spread = approach(boss.spread, 0, 0.5);
  boss.bend = approach(boss.bend, 0, 0.4);
  if (boss.aimY === 0) return;
  const side = boss.aimX >= 0 ? 1 : -1;
  const angle = Math.atan2(boss.aimY, boss.aimX * side);
  const step = 2.6 * TICK_SECONDS;
  const next = angle - clamp(angle, -step, step);
  boss.aimX = Math.cos(next) * side;
  boss.aimY = Math.abs(next) < 1e-6 ? 0 : Math.sin(next);
}

/** The middle of its iron half, from its own middle: it holds this half over Seven while the other one is soft. */
function shieldOff(boss: IronWoodlouse): number {
  const iron = plateCircles(boss).filter((_, plate) => !isSoftPlate(boss, plate));
  return iron.reduce((sum, { x }) => sum + x, 0) / Math.max(iron.length, 1) - boss.x;
}

/** It walks for one tick: over Seven. With a soft half, it goes sideways and holds its iron half over him. True: it turns round. */
function walk(
  state: GameState,
  boss: IronWoodlouse,
  group: IronWoodlouseGroup,
  events: SimEvent[],
): boolean {
  straighten(boss);
  const { speed, ahead } = BOSS.walk;
  const { player } = state;
  boss.y += clamp(ironLine(boss, group) - boss.y, -speed * TICK_SECONDS, speed * TICK_SECONDS);
  if (boss.soft !== "none") {
    const step = BOSS.moult.speed * TICK_SECONDS;
    boss.x += clamp(clamp(player.x - shieldOff(boss), -SIDE, SIDE) - boss.x, -step, step);
    return false;
  }
  const side = Math.sign(boss.aimX) || 1;
  const goal = clamp(player.x + side * ahead, -SIDE, SIDE);
  if ((goal - boss.x) * side > 0) boss.x += side * speed * TICK_SECONDS;
  // Seven is far behind its tail: it turns round to him.
  else if ((player.x - boss.x) * side < -ahead - 60) {
    startTurn(boss, events);
    return true;
  }
  return false;
}

/** A lamp that flares up near it dazzles it: its gaps open. */
function dazzle(state: GameState, boss: IronWoodlouse, events: SimEvent[]): void {
  const { near, seconds, restSeconds } = BOSS.dazzle;
  if (boss.dazzleTicks > 0) return;
  const lamp = state.lamps.find(
    ({ x, y, flareTicks }) => flareTicks > 0 && Math.hypot(x - boss.x, y - boss.y) < near,
  );
  if (lamp === undefined) return;
  boss.openTicks = Math.max(boss.openTicks, ticksOf(seconds));
  boss.dazzleTicks = ticksOf(restSeconds);
  events.push({ type: "iron-dazzle", x: boss.x, y: boss.y });
}

// The attacks.

const youngOf = (state: GameState) => state.enemies.filter(({ kind }) => kind === "woodlouse");

/** The numbers of the plates that it can throw, from the places that are far from each other. */
function platesToThrow(boss: IronWoodlouse): number[] {
  return [1, 5, 3, 0, 6, 2, 4].filter(
    (plate) => !isBare(boss.plates[plate]) && !isSoftPlate(boss, plate),
  );
}

/** True if an attack makes sense now. Else it takes the next one of its order. */
function canDo(state: GameState, boss: IronWoodlouse, attack: IronAttack): boolean {
  switch (attack) {
    case "discs":
      return platesToThrow(boss).length >= 2;
    case "call":
      return youngOf(state).length <= BOSS.call.most - BOSS.call.count / 2;
    case "drink":
      return boss.plates.some(({ wear, broken }) => broken || wear > 0);
    case "roll":
    case "bank":
    case "slam":
    case "rust":
    case "wall":
    case "wheel":
      return true;
  }
}

/** The next attack in the order of its phase. */
function chooseNext(state: GameState, boss: IronWoodlouse): IronAttack {
  const { attacks } = phaseOf(boss);
  const first = boss.attacks % attacks.length;
  // From the next one on, around the list: the first one that makes sense now.
  const order = [...attacks.slice(first), ...attacks.slice(0, first)];
  const found = order.findIndex((next) => canDo(state, boss, next));
  boss.attacks += found + 1;
  return order[found] ?? "roll";
}

/** Its next attack starts. */
function attack(boss: IronWoodlouse, next: IronAttack, events: SimEvent[]): void {
  boss.fired = 0;
  const at = { x: boss.x, y: boss.y };
  switch (next) {
    case "roll":
    case "bank":
    case "wheel":
      setState(boss, "curling");
      boss.roll = NO_TURN;
      events.push({ type: "iron-curl", ...at });
      return;
    case "slam":
      setState(boss, "rearing");
      events.push({ type: "iron-rear", ...at });
      return;
    case "discs":
      setState(boss, "bracing");
      events.push({ type: "iron-shake", ...at });
      return;
    case "rust":
      setState(boss, "shaking");
      events.push({ type: "iron-shake", ...at });
      return;
    case "wall":
      setWay(boss, clamp(boss.x, -BOSS.wall.edge, BOSS.wall.edge), boss.y);
      setState(boss, "spreading");
      events.push({ type: "iron-wall", ...at });
      return;
    case "call":
      setState(boss, "knocking");
      return;
    case "drink":
      boss.turnFrom = boss.aimX >= 0 ? 0 : -Math.PI;
      boss.turnBy = -Math.PI / 2 - boss.turnFrom;
      setWay(boss, 0, BOSS.well.top);
      setState(boss, "bending");
      return;
  }
}

/** The ball is ready: it spins on the spot. */
function startWinding(boss: IronWoodlouse, events: SimEvent[]): void {
  setWay(boss, boss.x, boss.y);
  setState(boss, "winding");
  events.push({ type: "iron-wind", x: boss.x, y: boss.y });
}

/** The ball spins on the spot: it turns to its goal and draws back as a slingshot. Then it rolls off. */
function wind(state: GameState, boss: IronWoodlouse, events: SimEvent[]): void {
  const { windSeconds, lockSeconds, back } = BOSS.roll;
  const part = partOf(boss, windSeconds);
  if (!after(boss, windSeconds - lockSeconds)) {
    const start = { x: boss.fromX, y: boss.fromY };
    const aim =
      boss.next === "bank" ? bankTo(start, state.player) : directionTo(start, state.player);
    // It turns to its goal, it does not jump to it.
    const now = Math.atan2(boss.aimY, boss.aimX);
    const gap = Math.atan2(aim.y, aim.x) - now;
    const step = 7 * TICK_SECONDS;
    const next = now + clamp(Math.atan2(Math.sin(gap), Math.cos(gap)), -step, step);
    boss.aimX = Math.cos(next);
    boss.aimY = Math.sin(next);
  }
  const drawn = back * smooth(part);
  boss.x = boss.fromX - boss.aimX * drawn;
  boss.y = Math.min(boss.fromY - boss.aimY * drawn, FIELD.height / 2 - BOSS.radius);
  spinBall(boss, 300 + 900 * part);
  if (part < 1) return;
  const { rollSpeed } = phaseOf(boss);
  boss.speedX = boss.aimX * rollSpeed;
  boss.speedY = boss.aimY * rollSpeed;
  setState(boss, "rolling");
  events.push({ type: "iron-roll", x: boss.x, y: boss.y, aimX: boss.aimX, aimY: boss.aimY });
}

/** The ball rolls for one tick. Each bounce shakes the vault. After the last one it goes home. */
function roll(
  state: GameState,
  boss: IronWoodlouse,
  group: IronWoodlouseGroup,
  events: SimEvent[],
) {
  const bounced = rollOn(boss, TICK_SECONDS);
  turnBall(boss);
  leapWell(boss);
  crush(state, boss, events);
  if (!bounced) return;
  const { bounces, bounceBricks } = phaseOf(boss);
  boss.fired += 1;
  boss.openTicks = ticksOf(BOSS.roll.bounceOpenSeconds);
  events.push({ type: "iron-bounce", x: boss.x, y: boss.y });
  dropBricks(state, boss, bounceBricks);
  if (boss.fired < bounces) return;
  setWay(boss, clamp(boss.x, -SIDE, SIDE), ironLine(boss, group));
  setState(boss, "homing");
}

/** The ball jumps over the open well: in the air it hurts nobody. */
function leapWell(boss: IronWoodlouse): void {
  const { x, y, radius } = BOSS.well;
  const far = Math.hypot(boss.x - x, boss.y - y);
  boss.air = boss.well ? Math.sqrt(clamp(1 - far / (radius + 40), 0, 1)) : 0;
}

/** The ball rolls over what lies in its way: its old shells burst, and its young roll off. */
function crush(state: GameState, boss: IronWoodlouse, events: SimEvent[]): void {
  if (boss.air > 0.25) return;
  const near = ({ x, y }: Point, reach: number) => Math.hypot(x - boss.x, y - boss.y) < reach;
  const shells = state.enemies.filter(
    (enemy) =>
      enemy.kind === "ironpart" &&
      enemy.state === "lying" &&
      near(enemy, BOSS.radius + BOSS.shell.radius * 0.5),
  );
  for (const shell of shells) {
    burstShell(state, shell);
    events.push({ type: "iron-shell", x: shell.x, y: shell.y });
  }
  if (shells.length > 0) state.enemies = state.enemies.filter((enemy) => !shells.includes(enemy));
  for (const enemy of state.enemies) {
    if (enemy.kind !== "woodlouse" || !near(enemy, BOSS.radius + 24)) continue;
    const way = directionTo(boss, enemy);
    setRolling(enemy, { x: way.x * 400, y: way.y * 400 });
    enemy.struck = false;
  }
}

/** Its wall pushes down, and needles fall out of every other joint. No needle falls beside a place without a plate. */
function push(
  state: GameState,
  boss: IronWoodlouse,
  group: IronWoodlouseGroup,
  events: SimEvent[],
) {
  const { everySeconds, pushSeconds, lowest } = BOSS.wall;
  const part = partOf(boss, pushSeconds);
  const top = ironLine(boss, group);
  boss.y = top + (lowest - top) * smooth(part);
  if (boss.stateTicks % ticksOf(everySeconds) === 0 && part < 0.95) {
    const places = plateCircles(boss);
    const joints = places.slice(1).flatMap((place, joint) => {
      const before = places[joint];
      const bare = isBare(boss.plates[joint]) || isBare(boss.plates[joint + 1]);
      if (before === undefined || bare || joint % 2 !== boss.fired % 2) return [];
      return [{ x: (place.x + before.x) / 2, y: boss.y - 20 }];
    });
    dropNeedles(state, joints);
    boss.fired += 1;
    if (joints.length > 0) events.push({ type: "iron-rust", x: boss.x, y: boss.y });
  }
  if (part < 1) return;
  setWay(boss, boss.x, top);
  setState(boss, "retreating");
}

/** One of its plates flies off as a disc. */
function throwNext(state: GameState, boss: IronWoodlouse, events: SimEvent[]): void {
  const [plate] = platesToThrow(boss);
  boss.fired += 1;
  if (plate === undefined) return;
  const from = throwPlate(state, boss, plate);
  if (from !== null) events.push({ type: "iron-disc", ...from });
}

// The moult.

/** One half of its shell splits: first the back half, then the front half. */
function startMoult(boss: IronWoodlouse, events: SimEvent[]): void {
  setState(boss, "straining");
  events.push({ type: "iron-strain", x: boss.x, y: boss.y });
}

/** The old shell slips off and lies in the arena. This half is soft now, and the other one is iron. */
function moult(state: GameState, boss: IronWoodlouse, events: SimEvent[]): void {
  const back = boss.moults % 2 === 0;
  boss.moults += 1;
  boss.soft = back ? "back" : "front";
  boss.softTicks = ticksOf(BOSS.moult.softSeconds);
  const soft = plateCircles(boss).filter((_, plate) => isSoftPlate(boss, plate));
  const x = soft.reduce((sum, place) => sum + place.x, 0) / Math.max(soft.length, 1);
  dropShell(state, { x, y: BOSS.shell.y }, back ? 1 : 0);
  events.push({ type: "iron-moult", x, y: BOSS.shell.y });
  startWalk(boss);
}

// The well.

/** It leaps to a place: in the air it hurts nobody. */
function startLeap(boss: IronWoodlouse, to: Point, events: SimEvent[]): void {
  setWay(boss, to.x, to.y);
  setState(boss, "leaping");
  events.push({ type: "iron-leap", x: boss.x, y: boss.y });
}

/** One tick of its leap: first onto the cover, then behind the well. The leap of its wheel ends at its line. */
function leap(
  state: GameState,
  boss: IronWoodlouse,
  group: IronWoodlouseGroup,
  events: SimEvent[],
) {
  const seconds = boss.heat > 0 ? BOSS.wheel.leapSeconds : BOSS.well.leapSeconds;
  const part = moveOnWay(boss, seconds);
  boss.air = Math.sin(Math.PI * part);
  turnBall(boss);
  if (part < 1) return;
  boss.air = 0;
  if (boss.well) {
    events.push({ type: "iron-slam", x: boss.x, y: boss.y });
    if (boss.heat > 0) {
      setState(boss, "cooling");
      events.push({ type: "iron-cool", x: boss.x, y: boss.y });
    } else setState(boss, "dizzy");
    return;
  }
  // Its weight breaks the cover. It leaps out of the water, behind the well.
  boss.well = true;
  events.push({ type: "iron-well", x: boss.x, y: boss.y });
  dropBricks(state, boss, phaseOf(boss).bricks);
  startLeap(boss, { x: 0, y: ironLine(boss, group) }, events);
}

/** A ball of its young comes out of the well: they go round as a whirl. */
function bringYoung(state: GameState, boss: IronWoodlouse): void {
  const { x, y, radius } = BOSS.well;
  const { count, speed } = BOSS.call;
  const angle = (boss.fired / count) * 2 * Math.PI + boss.gapSide * 0.5;
  const way = { x: Math.cos(angle), y: Math.sin(angle) };
  const from = { x: x + way.x * radius * 0.5, y: y + way.y * radius * 0.5 };
  // Aslant to the rim: they run off in a whirl, and not straight at Seven.
  const push = { x: way.x * 0.8 - way.y * 0.6, y: way.y * 0.8 + way.x * 0.6 + 0.25 };
  joinFight(state, [wellWoodlouse(from, { x: push.x * speed, y: push.y * speed }, boss.fired)]);
  boss.fired += 1;
}

/** It knocks on the water: its young come, one after the other. */
function knock(state: GameState, boss: IronWoodlouse, events: SimEvent[]): void {
  const { knockSeconds, count, everySeconds, most } = BOSS.call;
  const since = boss.stateTicks - ticksOf(knockSeconds);
  if (since === 0) events.push({ type: "iron-call", x: BOSS.well.x, y: BOSS.well.y });
  if (since < 0 || since % ticksOf(everySeconds) !== 0) return;
  if (boss.fired >= count || youngOf(state).length >= most) {
    startWalk(boss);
    return;
  }
  bringYoung(state, boss);
}

/** It drank enough: the water mends its worst plate. */
function mend(boss: IronWoodlouse, events: SimEvent[]): void {
  const worst = (plate: (typeof boss.plates)[number]) =>
    plate.broken ? 2 * BOSS.plates.hitPoints : plate.wear;
  const order = boss.plates.map((plate, number) => ({ plate, number }));
  const [first] = order.toSorted((one, other) => worst(other.plate) - worst(one.plate));
  if (first !== undefined) {
    first.plate.broken = false;
    first.plate.wear = 0;
    const at = plateCircles(boss)[first.number] ?? boss;
    events.push({ type: "iron-mend", x: at.x, y: at.y });
  }
  startWalk(boss);
}

/** Something disturbs its drink: it chokes, and its gaps are open. */
function choke(boss: IronWoodlouse, events: SimEvent[]): void {
  setState(boss, "choking");
  events.push({ type: "iron-choke", x: boss.x, y: boss.y });
}

/** A ball of its young hits it at the place `at`: this hurts it most, its gaps open, and it cannot drink. */
export function youngHitsIron(boss: IronWoodlouse, at: Point, events: SimEvent[]): void {
  if (isIronUntouchable(boss)) return;
  boss.openTicks = Math.max(boss.openTicks, ticksOf(BOSS.young.openSeconds));
  events.push({ type: "iron-young", x: at.x, y: at.y });
  if (boss.state === "drinking") choke(boss, events);
}

// The wheel.

/** It starts to run around the arena. */
function startWheel(state: GameState, boss: IronWoodlouse, events: SimEvent[]): void {
  boss.lap = 0;
  // Away from Seven: he has the time to fly into the middle.
  boss.lapSide = state.player.x >= boss.x ? 1 : -1;
  boss.turnFrom = wheelStart(boss.x);
  setWay(boss, boss.x, boss.y);
  setState(boss, "wheeling");
  events.push({ type: "iron-wheel", x: boss.x, y: boss.y });
}

/** The wheel runs for one tick, with its track of flames. At the end it leaps over the well to its line. */
function runWheel(
  state: GameState,
  boss: IronWoodlouse,
  group: IronWoodlouseGroup,
  events: SimEvent[],
): void {
  boss.lap += wheelStep(boss.turnFrom, boss.lap, boss.lapSide);
  const place = wheelPlace(boss.turnFrom, boss.lap, boss.lapSide);
  // It glides from its line into its way.
  const part = smooth(Math.min(boss.lap / 0.12, 1));
  boss.x = boss.fromX + (place.x - boss.fromX) * part;
  boss.y = boss.fromY + (place.y - boss.fromY) * part;
  if (brakesAt(boss.turnFrom, boss.lap, boss.lapSide)) boss.openTicks = Math.max(boss.openTicks, 2);
  turnBall(boss);
  layFlame(boss);
  crush(state, boss, events);
  if (boss.lap < BOSS.wheel.laps) return;
  startLeap(boss, { x: clamp(boss.x * 0.4, -SIDE, SIDE), y: ironLine(boss, group) }, events);
}

/** The ticks and the shapes that run in each state. */
function moveParts(boss: IronWoodlouse, events: SimEvent[]): void {
  followHit(boss);
  moveIronThings(boss, events);
  boss.openTicks = Math.max(boss.openTicks - 1, 0);
  boss.dazzleTicks = Math.max(boss.dazzleTicks - 1, 0);
  if (boss.soft !== "none") {
    // After phase 3 the last soft half gets hard fast.
    boss.softTicks -= boss.phase === 3 ? 1 : 6;
    if (boss.softTicks <= 0) {
      boss.soft = "none";
      boss.softTicks = 0;
    }
  }
  const glows = boss.state === "wheeling" || boss.state === "heating";
  if (!glows && boss.state !== "leaping") boss.heat = approach(boss.heat, 0, 1.6);
}

/** The states before its first cry. */
const BEFORE_FIGHT: ReadonlySet<IronWoodlouse["state"]> = new Set([
  "waiting",
  "entering",
  "noticing",
  "rising",
]);

/** In the whole fight, a brick falls on Seven again and again. He cannot stay in one place. */
function crumble(state: GameState, boss: IronWoodlouse): void {
  const { crumbleSeconds } = phaseOf(boss);
  if (BEFORE_FIGHT.has(boss.state) || ironCry(boss) !== null) return;
  if (state.tick % ticksOf(crumbleSeconds) === 0) dropBricks(state, boss, 1);
}

/** Moves the Iron Woodlouse for one tick. */
export function moveIronWoodlouse(
  state: GameState,
  boss: IronWoodlouse,
  group: IronWoodlouseGroup,
  events: SimEvent[],
): void {
  moveParts(boss, events);
  crumble(state, boss);
  const { roll: ROLL, slam: SLAM, discs: DISCS, rust: RUST, wall: WALL, drink: DRINK } = BOSS;
  switch (boss.state) {
    case "waiting":
    case "entering":
    case "noticing":
    case "rising":
      enterArena(state, boss, group, events);
      return;
    case "roaring":
      straighten(boss);
      if (after(boss, BOSS.roarSeconds)) startWalk(boss);
      return;
    case "raging":
      straighten(boss);
      moveOnWay(boss, 0.6);
      if (after(boss, BOSS.rageSeconds)) startPhase(boss, events);
      return;
    case "walking":
      dazzle(state, boss, events);
      boss.attackTicks -= 1;
      if (walk(state, boss, group, events) || boss.attackTicks > 0) return;
      if (boss.phase === 3 && boss.soft === "none") {
        startMoult(boss, events);
        return;
      }
      boss.next = chooseNext(state, boss);
      // It bends before each attack: the player gets a gap. Not with a soft half: its iron one stays where it is.
      if (boss.soft === "none" && boss.next !== "drink") startTurn(boss, events);
      else attack(boss, boss.next, events);
      return;
    case "turning": {
      if (!turn(boss)) return;
      const { next } = boss;
      if (next === null || boss.attackTicks > 0) setState(boss, "walking");
      else attack(boss, next, events);
      return;
    }
    case "curling":
      boss.curl = smooth(partOf(boss, ROLL.curlSeconds));
      if (!after(boss, ROLL.curlSeconds)) return;
      if (boss.next === "wheel") {
        setState(boss, "heating");
        events.push({ type: "iron-heat", x: boss.x, y: boss.y });
      } else startWinding(boss, events);
      return;
    case "winding":
      wind(state, boss, events);
      return;
    case "rolling":
      roll(state, boss, group, events);
      return;
    case "homing": {
      const place = homeWay(
        { x: boss.fromX, y: boss.fromY, speedX: boss.speedX, speedY: boss.speedY },
        { x: boss.toX, y: boss.toY },
        partOf(boss, ROLL.homeSeconds),
      );
      boss.x = place.x;
      boss.y = place.y;
      turnBall(boss);
      leapWell(boss);
      if (!after(boss, ROLL.homeSeconds)) return;
      boss.air = 0;
      boss.aimX = state.player.x >= boss.x ? 1 : -1;
      boss.aimY = 0;
      setState(boss, "dizzy");
      events.push({ type: "iron-dizzy", x: boss.x, y: boss.y });
      return;
    }
    case "dizzy":
      // It opens as a shell and lies there.
      boss.curl = approach(boss.curl, 0.3, 0.8);
      if (!after(boss, ROLL.dizzySeconds)) return;
      setState(boss, "unrolling");
      events.push({ type: "iron-curl", x: boss.x, y: boss.y });
      return;
    case "unrolling":
      boss.curl = approach(boss.curl, 0, ROLL.unrollSeconds);
      if (after(boss, ROLL.unrollSeconds)) startWalk(boss);
      return;
    case "rearing":
      if (after(boss, SLAM.rearSeconds)) setState(boss, "slamming");
      return;
    case "slamming":
      if (boss.stateTicks === ticksOf(SLAM.fallSeconds)) {
        events.push({ type: "iron-slam", x: boss.x, y: boss.y - 40 });
        dropBricks(state, boss, phaseOf(boss).bricks);
      }
      if (after(boss, SLAM.fallSeconds + SLAM.afterSeconds)) startWalk(boss);
      return;
    case "shaking":
      if (after(boss, RUST.shakeSeconds)) setState(boss, "spiking");
      return;
    case "spiking": {
      const { rings } = phaseOf(boss);
      if (boss.fired < rings && boss.stateTicks >= boss.fired * ticksOf(RUST.everySeconds)) {
        shootRing(state, boss);
        boss.fired += 1;
        events.push({ type: "iron-rust", x: boss.x, y: boss.y });
      }
      if (after(boss, (rings - 1) * RUST.everySeconds + RUST.afterSeconds)) startWalk(boss);
      return;
    }
    case "bracing":
      if (after(boss, DISCS.braceSeconds)) setState(boss, "throwing");
      return;
    case "throwing": {
      const { discs } = phaseOf(boss);
      if (boss.fired < discs && boss.stateTicks >= boss.fired * ticksOf(DISCS.everySeconds))
        throwNext(state, boss, events);
      // From the moult on, it does two things at once.
      if (boss.phase >= DISCS.ringPhase && boss.stateTicks === ticksOf(DISCS.ringSeconds)) {
        shootRing(state, boss);
        events.push({ type: "iron-rust", x: boss.x, y: boss.y });
      }
      if (boss.fired >= discs && !boss.plates.some(({ away }) => away)) startWalk(boss);
      return;
    }
    case "spreading":
      boss.spread = smooth(partOf(boss, WALL.spreadSeconds));
      moveOnWay(boss, WALL.spreadSeconds);
      if (after(boss, WALL.spreadSeconds)) setState(boss, "pushing");
      return;
    case "pushing":
      push(state, boss, group, events);
      return;
    case "retreating":
      moveOnWay(boss, WALL.backSeconds);
      boss.spread = 1 - smooth(partOf(boss, WALL.backSeconds));
      if (after(boss, WALL.backSeconds)) startWalk(boss);
      return;
    case "straining":
      straighten(boss);
      if (after(boss, BOSS.moult.strainSeconds)) moult(state, boss, events);
      return;
    case "leaping":
      boss.curl = approach(boss.curl, 1, 0.3);
      leap(state, boss, group, events);
      return;
    case "knocking":
      knock(state, boss, events);
      return;
    case "bending": {
      // From the side of its line, the way is longer.
      const seconds = Math.max(DRINK.bendSeconds, Math.abs(boss.fromX) / 420);
      const part = moveOnWay(boss, seconds);
      const angle = boss.turnFrom + boss.turnBy * smooth(part);
      boss.aimX = Math.cos(angle);
      boss.aimY = Math.sin(angle);
      boss.bend = Math.sin(Math.PI * part) * 0.7 * Math.sign(boss.turnBy);
      if (part < 1) return;
      boss.disturbed = 0;
      setState(boss, "drinking");
      events.push({ type: "iron-drink", x: boss.x, y: BOSS.well.y + BOSS.well.radius });
      return;
    }
    case "drinking":
      if (after(boss, DRINK.drinkSeconds)) mend(boss, events);
      return;
    case "choking":
      if (after(boss, DRINK.chokeSeconds)) startWalk(boss);
      return;
    case "heating": {
      const part = partOf(boss, BOSS.wheel.heatSeconds);
      boss.heat = part;
      aimAt(boss, { x: boss.x + (state.player.x >= boss.x ? -1 : 1), y: boss.y - 0.2 });
      spinBall(boss, 300 + 1300 * part);
      if (part >= 1) startWheel(state, boss, events);
      return;
    }
    case "wheeling":
      runWheel(state, boss, group, events);
      return;
    case "cooling":
      boss.curl = approach(boss.curl, 0.3, 0.8);
      if (boss.aimY !== 0) {
        boss.aimX = state.player.x >= boss.x ? 1 : -1;
        boss.aimY = 0;
      }
      if (!after(boss, BOSS.wheel.coolSeconds)) return;
      setState(boss, "unrolling");
      events.push({ type: "iron-curl", x: boss.x, y: boss.y });
      return;
  }
}

/** After its cry: the idea of its new phase comes first. */
function startPhase(boss: IronWoodlouse, events: SimEvent[]): void {
  switch (boss.phase) {
    case 3:
      startMoult(boss, events);
      return;
    case 4:
      startLeap(boss, { x: BOSS.well.x, y: BOSS.well.y }, events);
      return;
    case 1:
    case 2:
    case 5:
      startWalk(boss);
      // The first attack of the new phase comes soon.
      boss.attackTicks = ticksOf(0.3);
      return;
  }
}

/** In its cry of rage, it stands at least this high in the field: it slides back there. */
const RAGE_LOW = 150;

/**
 * After a hit: it flinches. While it drinks, the damage disturbs it. A new phase starts with a cry of rage: its discs jump
 * back, and the idea of the phase comes first. In some phases a drop falls for Seven.
 */
export function hurtIronWoodlouse(
  state: GameState,
  boss: IronWoodlouse,
  before: number,
  events: SimEvent[],
): void {
  flinch(boss, before, isIronOpen(boss) || isBare(boss.plates[boss.hitPlate]));
  if (boss.state === "drinking") {
    boss.disturbed += before - boss.hitPoints;
    if (boss.disturbed >= BOSS.drink.disturb) choke(boss, events);
  }
  if (!nextPhase(boss, events)) return;
  callDiscsBack(state, boss);
  boss.attacks = 0;
  boss.fired = 0;
  boss.next = null;
  boss.air = 0;
  boss.flames = [];
  boss.bricks = boss.bricks.filter(({ ticks, fallTicks }) => ticks >= fallTicks);
  setWay(boss, clamp(boss.x, -SIDE, SIDE), clamp(boss.y, RAGE_LOW, BOSS.well.top));
  if (BOSS.helpPhases.includes(boss.phase)) dropHelp(state, boss.x, boss.y);
}

/** Its death: a shower of pollen. */
export function ironWoodlouseDied(state: GameState, boss: IronWoodlouse): void {
  dropShower(state, boss.x, boss.y, BOSS.lootClumps);
}
