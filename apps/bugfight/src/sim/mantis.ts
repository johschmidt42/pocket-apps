import {
  MANTIS as BOSS,
  type MantisAttack,
  type MantisGroup,
  type MantisPhase,
} from "../content/mantis.ts";
import {
  entryStart,
  flinch,
  followHit,
  isShielded,
  newBossParts,
  nextPhase,
  roar,
} from "./boss.ts";
import { clamp, smooth } from "./curves.ts";
import { setState, ticksOf, type Point } from "./enemy-helpers.ts";
import type { SimEvent } from "./events.ts";
import { FIELD, TICK_SECONDS } from "./field.ts";
import { floorEntrance, moveOnWay } from "./floor-entrance.ts";
import { dropHelp, dropShower } from "./loot.ts";
import { layOotheca, oothecasOf } from "./mantis-brood.ts";
import { headOf, laneAlong, laneTo, lungeOf } from "./mantis-lanes.ts";
import { random } from "./random.ts";
import type { Drop, Enemy, GameState, Mantis } from "./state.ts";

/**
 * The praying mantis, the boss of chapter 6: her entrance as a stem, her wait on the stems, her strikes, her display, her
 * eggs, her groom and her five phases. See `MANTIS` in `content/mantis.ts`. Her body and her lanes are in `mantis-lanes.ts`,
 * her egg cases and her nymphs in `mantis-brood.ts`.
 */

const { walk: WALK, strike: STRIKE, leap: LEAP, display: DISPLAY, eggs: EGGS } = BOSS;

/** Adds the praying mantis of a boss fight to the list. She waits over the field. */
export function addMantis(_group: MantisGroup, enemies: Enemy[]): void {
  const start = entryStart(BOSS);
  const first = BOSS.perches[BOSS.firstPerch] ?? { x: 0, y: 0, aimX: 0, aimY: -1 };
  enemies.push({
    kind: "mantis",
    id: enemies.length + 1,
    ...{ x: first.x, y: start, prevX: first.x, prevY: start },
    hitPoints: BOSS.hitPoints,
    state: "waiting",
    ...{ stateTicks: 0, delayTicks: 0, gasTicks: 0 },
    ...{ fromX: 0, fromY: 0, toX: 0, toY: 0, up: 0 },
    ...{ attacks: 0, next: null, strikesLeft: 0, fired: 0, perch: BOSS.firstPerch },
    ...{ aimX: first.aimX, aimY: first.aimY, turnFromX: first.aimX, turnFromY: first.aimY },
    ...{ head: 0, lane: null, reach: 0, air: 0, gapSide: 1 },
    ...newBossParts(BOSS.hitPoints),
    phase: 1,
  });
}

/** The rules of her phase now. */
function phaseOf(boss: Mantis): MantisPhase {
  return BOSS.phases[boss.phase];
}

/** The length of her cry now, or null: her cry at her entrance and her cry of rage at a new phase. */
export function mantisCry(boss: Mantis): number | null {
  if (boss.state === "roaring") return BOSS.roarSeconds;
  return boss.state === "raging" ? BOSS.rageSeconds : null;
}

/** True while nothing hurts her: in her entrance, her cries, and as she unfolds. */
export function isMantisUntouchable(boss: Mantis): boolean {
  return isShielded(boss) || boss.state === "rising";
}

/** True while her body does not hurt Seven: in her entrance and her cries, and high in a leap. */
export function isMantisHarmless(boss: Mantis): boolean {
  return isMantisUntouchable(boss) || boss.air > 0.35;
}

/** The part of the damage of a hit now (`MANTIS.damage`). */
export function mantisFactor(boss: Mantis): number {
  const { damage } = BOSS;
  if (isMantisUntouchable(boss)) return 0;
  if (boss.air > 0.35) return damage.air;
  switch (boss.state) {
    case "recovering":
      return damage.weak;
    case "grooming":
      return damage.groom;
    case "rearing":
    case "rattling":
    case "closing":
      return damage.display;
    case "cocking":
    case "striking":
    case "laying":
    case "leaping":
      return damage.open;
    case "walking":
    case "aligning":
      return damage.walking;
    case "lurking":
    case "waiting":
    case "entering":
    case "noticing":
    case "rising":
    case "roaring":
    case "raging":
      return damage.praying;
  }
}

/** The damage of a hit on her. */
export function mantisDamage(boss: Mantis, damage: number): number {
  return damage * mantisFactor(boss);
}

/** True while her folded forelegs cover her: a stone makes sparks. */
export function mantisSparks(boss: Mantis): boolean {
  return !isMantisUntouchable(boss) && mantisFactor(boss) <= BOSS.damage.praying;
}

/** True when the time of the state is over: `seconds` after its start. */
function after(boss: Mantis, seconds: number): boolean {
  return boss.stateTicks >= ticksOf(seconds);
}

/** The part of the time of her state that is over, from 0 to 1. */
function partOf(boss: Mantis, seconds: number): number {
  return Math.min(boss.stateTicks / ticksOf(seconds), 1);
}

/** Her way from her place now to a point, for `moveOnWay()`. */
function setWay(boss: Mantis, to: Point): void {
  boss.fromX = boss.x;
  boss.fromY = boss.y;
  boss.toX = to.x;
  boss.toY = to.y;
}

/** Her body turns to a direction, at most `perSecond` radians in a second. */
function turnTo(boss: Mantis, aim: Point, perSecond: number): void {
  const now = Math.atan2(boss.aimY, boss.aimX);
  const gap = Math.atan2(aim.y, aim.x) - now;
  const step = perSecond * TICK_SECONDS;
  const next = now + clamp(Math.atan2(Math.sin(gap), Math.cos(gap)), -step, step);
  boss.aimX = Math.cos(next);
  boss.aimY = Math.sin(next);
}

/** The direction from one point to another, or `fallback` when they are at the same place. */
function directionOf(from: Point, to: Point, fallback: Point): Point {
  const far = Math.hypot(to.x - from.x, to.y - from.y);
  return far < 1 ? fallback : { x: (to.x - from.x) / far, y: (to.y - from.y) / far };
}

/** The stem with this number. */
function perchOf(number: number) {
  return BOSS.perches[number] ?? { x: 0, y: BOSS.entrance.floorY, aimX: 0, aimY: -1 };
}

/** The turn of her head that she wants now: to Seven, or straight along her body. */
function headGoal(state: GameState, boss: Mantis): number {
  switch (boss.state) {
    case "waiting":
    case "entering":
    case "cocking":
    case "striking":
    case "leaping":
    case "walking":
    case "laying":
      return 0;
    case "noticing":
    case "rising":
    case "roaring":
    case "raging":
    case "lurking":
    case "aligning":
    case "recovering":
    case "rearing":
    case "rattling":
    case "closing":
    case "grooming": {
      const head = headOf(boss);
      const gap =
        Math.atan2(state.player.y - head.y, state.player.x - head.x) -
        Math.atan2(boss.aimY, boss.aimX);
      return clamp(Math.atan2(Math.sin(gap), Math.cos(gap)), -BOSS.head.most, BOSS.head.most);
    }
  }
}

/** One tick of her head: it turns to its goal. While she notices Seven, it turns slowly. */
function turnHead(state: GameState, boss: Mantis): void {
  const speed = BOSS.head.turn * (boss.state === "noticing" ? 0.35 : 1) * TICK_SECONDS;
  boss.head += clamp(headGoal(state, boss) - boss.head, -speed, speed);
}

// The entrance.

/** Her entrance in one tick: she sits as a stem, sees Seven, and unfolds from the stem. Then her cry. */
function enterArena(state: GameState, boss: Mantis, group: MantisGroup, events: SimEvent[]): void {
  if (boss.state === "waiting") {
    setState(boss, "entering");
    return;
  }
  if (boss.state !== "entering" && boss.state !== "noticing" && boss.state !== "rising") return;
  const next = floorEntrance(state, boss, boss.state, BOSS.entrance, BOSS.entrySeconds, group.top);
  // She sits on the middle stem: the shared entrance puts her at its middle.
  boss.x = perchOf(BOSS.firstPerch).x;
  if (next === "noticing" && boss.state === "entering")
    events.push({ type: "mantis-notice", x: boss.x, y: boss.y });
  if (next === "rising" && boss.state === "noticing")
    events.push({ type: "mantis-unfold", x: boss.x, y: boss.y });
  if (next === "roar") {
    // She faces Seven for her cry.
    turnTo(boss, directionOf(boss, state.player, { x: 0, y: -1 }), 99);
    roar(boss, events);
  } else if (next !== boss.state) setState(boss, next);
}

// Her waits and her ways.

/** She waits on her stem: her next attack comes after the time of her phase. */
function startLurk(boss: Mantis): void {
  boss.lane = null;
  setState(boss, "lurking");
}

/** The stem nearest to a place, but not the stem `not`. */
function nearestPerch(at: Point, not: number): number {
  let best = not;
  let least = Infinity;
  BOSS.perches.forEach(({ x, y }, number) => {
    const far = Math.hypot(x - at.x, y - at.y);
    if (number !== not && far < least) {
      least = far;
      best = number;
    }
  });
  return best;
}

/** She goes to a new stem: in her last phase she leaps there, else she walks. */
function goToPerch(boss: Mantis, perch: number, events: SimEvent[]): void {
  boss.perch = perch;
  boss.lane = null;
  const to = perchOf(perch);
  setWay(boss, to);
  if (boss.phase === 5) {
    startLeap(boss, to, events);
    return;
  }
  setState(boss, "walking");
  events.push({ type: "mantis-walk", x: boss.x, y: boss.y });
}

/** One tick of her walk to her stem. She turns along her way. At the stem she turns along it. */
function walk(boss: Mantis): void {
  const to = { x: boss.toX, y: boss.toY };
  const way = directionOf(boss, to, { x: boss.aimX, y: boss.aimY });
  turnTo(boss, way, 9);
  const step = WALK.speed * TICK_SECONDS;
  const far = Math.hypot(to.x - boss.x, to.y - boss.y);
  if (far <= step) {
    boss.x = to.x;
    boss.y = to.y;
    boss.turnFromX = boss.aimX;
    boss.turnFromY = boss.aimY;
    setState(boss, "aligning");
    return;
  }
  boss.x += way.x * step;
  boss.y += way.y * step;
}

/** One tick of her turn along her stem. */
function align(boss: Mantis): void {
  const { aimX, aimY } = perchOf(boss.perch);
  const part = smooth(partOf(boss, WALK.alignSeconds));
  const from = Math.atan2(boss.turnFromY, boss.turnFromX);
  const gap = Math.atan2(aimY, aimX) - from;
  const angle = from + Math.atan2(Math.sin(gap), Math.cos(gap)) * part;
  boss.aimX = Math.cos(angle);
  boss.aimY = Math.sin(angle);
  if (part >= 1) startLurk(boss);
}

/** She leaps to a place. In the air her body does not hurt. */
function startLeap(boss: Mantis, to: Point, events: SimEvent[]): void {
  setWay(boss, to);
  setState(boss, "leaping");
  events.push({ type: "mantis-leap", x: boss.x, y: boss.y });
}

/** One tick of her leap. At its end she strikes again, or she turns along her stem. */
function leap(state: GameState, boss: Mantis, events: SimEvent[]): void {
  const part = moveOnWay(boss, LEAP.seconds);
  boss.air = Math.sin(Math.PI * part);
  boss.reach = Math.max(boss.reach - 3 * TICK_SECONDS, 0);
  // In the air she turns to her goal: to Seven for a strike, along the stem for a wait.
  const strike = boss.strikesLeft > 0;
  const stem = perchOf(boss.perch);
  turnTo(boss, strike ? directionOf(boss, state.player, stem) : { x: stem.aimX, y: stem.aimY }, 8);
  if (part < 1) return;
  boss.air = 0;
  events.push({ type: "mantis-land", x: boss.x, y: boss.y });
  if (strike) {
    boss.strikesLeft -= 1;
    startCock(state, boss, events);
    return;
  }
  boss.turnFromX = boss.aimX;
  boss.turnFromY = boss.aimY;
  setState(boss, "aligning");
}

// Her strikes.

/** Her arms open and her lane shows: the warning of a strike. */
function startCock(state: GameState, boss: Mantis, events: SimEvent[]): void {
  turnTo(boss, directionOf(headOf(boss), state.player, { x: boss.aimX, y: boss.aimY }), 99);
  boss.lane = laneTo(boss, state.player);
  setState(boss, "cocking");
  events.push({ type: "mantis-cock", x: boss.x, y: boss.y });
}

/** One tick of her warning: her lane follows Seven, and it is fixed at the end. Then she strikes. */
function cock(state: GameState, boss: Mantis, events: SimEvent[]): void {
  const { cockSeconds } = phaseOf(boss);
  if (!after(boss, cockSeconds - STRIKE.lockSeconds)) {
    // She turns to Seven, fast but not at once.
    turnTo(boss, directionOf(headOf(boss), state.player, { x: boss.aimX, y: boss.aimY }), 5);
    const aim = { x: boss.aimX, y: boss.aimY };
    const head = headOf(boss);
    boss.lane = laneAlong(
      boss,
      aim,
      Math.hypot(state.player.x - head.x, state.player.y - head.y) + STRIKE.over,
    );
  } else if (boss.stateTicks === ticksOf(cockSeconds - STRIKE.lockSeconds))
    events.push({ type: "mantis-lock", x: boss.x, y: boss.y });
  if (!after(boss, cockSeconds) || boss.lane === null) return;
  setWay(boss, {
    x: boss.x + boss.lane.aimX * lungeOf(boss.lane),
    y: boss.y + boss.lane.aimY * lungeOf(boss.lane),
  });
  setState(boss, "striking");
  events.push({ type: "mantis-strike", x: boss.x, y: boss.y, aimX: boss.aimX, aimY: boss.aimY });
}

/** One tick of her strike: her arms shoot out, and her body lunges after them. Then her weak moment. */
function strike(boss: Mantis, events: SimEvent[]): void {
  const part = moveOnWay(boss, STRIKE.outSeconds);
  boss.reach = smooth(part);
  if (!after(boss, STRIKE.outSeconds + STRIKE.holdSeconds)) return;
  setState(boss, "recovering");
  events.push({ type: "mantis-miss", x: boss.x, y: boss.y });
}

/** The place of her next strike in her frenzy: around Seven, as far as her strike reaches, and in the field. */
function frenzyPlace(state: GameState, boss: Mantis): Point {
  const { player } = state;
  // Over him or at his sides, never under him. Each time on another side.
  const side = boss.strikesLeft % 2 === 0 ? 1 : -1;
  const angle = Math.PI / 2 + side * (0.45 + 0.7 * random(state));
  const edge = { x: FIELD.width / 2 - 120, y: FIELD.height / 2 - 110 };
  return {
    x: clamp(player.x + Math.cos(angle) * LEAP.far, -edge.x, edge.x),
    y: clamp(player.y + Math.sin(angle) * LEAP.far, STRIKE.lowest + 60, edge.y),
  };
}

/** The large leaf at the side of the crown, on the side away from Seven: she strikes across the field from there. */
function ledgePlace(state: GameState): Point {
  const { player } = state;
  const side = player.x > 0 ? -1 : 1;
  const { x, lowest, highest } = BOSS.ledges;
  return { x: side * x, y: clamp(player.y + 40, lowest, highest) };
}

/** After her weak moment: the next strike of her attack, or a new stem. */
function afterStrike(state: GameState, boss: Mantis, events: SimEvent[]): void {
  boss.lane = null;
  if (boss.strikesLeft > 0) {
    const to = boss.next === "double" ? ledgePlace(state) : frenzyPlace(state, boss);
    startLeap(boss, to, events);
    return;
  }
  // She hunts: she goes to the stem over Seven, never to the same one again.
  goToPerch(boss, nearestPerch({ x: state.player.x, y: boss.y }, boss.perch), events);
}

// Her display.

/**
 * One fan of shots from each of her two eye spots, around Seven. Seven is always in the middle between two shots of each
 * fan. In her last phase each fan is a ring with gaps: Seven is in one of them.
 */
function shootFan(state: GameState, boss: Mantis, events: SimEvent[]): void {
  const { fanShots, shotSpeed } = phaseOf(boss);
  const side = { x: -boss.aimY, y: boss.aimX };
  const shot = (from: Point, angle: number): Drop => ({
    ...{ x: from.x, y: from.y, prevX: from.x, prevY: from.y },
    ...{ speedX: Math.cos(angle) * shotSpeed, speedY: Math.sin(angle) * shotSpeed },
    radius: DISPLAY.radius,
  });
  for (const wing of [-1, 1]) {
    const from = {
      x: boss.x + side.x * wing * DISPLAY.spots,
      y: boss.y + side.y * wing * DISPLAY.spots,
    };
    const atSeven = Math.atan2(state.player.y - from.y, state.player.x - from.x);
    for (const angle of fanShots === 0
      ? ringAngles(atSeven, boss.gapSide)
      : fanAngles(atSeven, boss.gapSide, fanShots))
      state.drops.push(shot(from, angle));
  }
  boss.gapSide = -boss.gapSide;
  boss.fired += 1;
  events.push({ type: "mantis-rattle", x: boss.x, y: boss.y });
}

/** The angles of a fan: `spread` wide, Seven (`atSeven`) in the middle between two shots, more on the side `gapSide`. */
function fanAngles(atSeven: number, gapSide: number, shots: number): number[] {
  const step = DISPLAY.spread / shots;
  // Seven is half a step from the nearest shot: the fan has one shot more on the side `gapSide`.
  const before = gapSide > 0 ? Math.floor(shots / 2) : Math.ceil(shots / 2);
  const first = atSeven + (0.5 - before) * step;
  return Array.from({ length: shots }, (_, number) => first + step * number);
}

/** The angles of a ring of her madness, with gaps: Seven is in one of them, a little off its middle. */
function ringAngles(atSeven: number, gapSide: number): number[] {
  const { ringShots, ringGaps, ringGap } = DISPLAY;
  const gapAt = atSeven + gapSide * ringGap * 0.15;
  const apart = (2 * Math.PI) / ringGaps;
  const angles: number[] = [];
  for (let number = 0; number < ringShots; number++) {
    const angle = gapAt + ((number + 0.5) / ringShots) * 2 * Math.PI;
    const turns = (angle - gapAt) / apart;
    if (Math.abs(turns - Math.round(turns)) * apart >= ringGap / 2) angles.push(angle);
  }
  return angles;
}

// The attacks.

/** True if an attack makes sense now. Else she takes the next one of her order. */
function canDo(state: GameState, attack: MantisAttack): boolean {
  switch (attack) {
    case "eggs":
      return oothecasOf(state).length < EGGS.most;
    case "strike":
    case "double":
    case "frenzy":
    case "display":
    case "groom":
      return true;
  }
}

/** The next attack in the order of her phase. */
function chooseNext(state: GameState, boss: Mantis): MantisAttack {
  const { attacks } = phaseOf(boss);
  const first = boss.attacks % attacks.length;
  const order = [...attacks.slice(first), ...attacks.slice(0, first)];
  const found = order.findIndex((next) => canDo(state, next));
  boss.attacks += found + 1;
  return order[found] ?? "strike";
}

/** Her next attack starts. */
function attack(state: GameState, boss: Mantis, next: MantisAttack, events: SimEvent[]): void {
  boss.next = next;
  boss.fired = 0;
  const at = { x: boss.x, y: boss.y };
  switch (next) {
    case "strike":
      boss.strikesLeft = 0;
      startCock(state, boss, events);
      return;
    case "double":
      boss.strikesLeft = 1;
      startCock(state, boss, events);
      return;
    case "frenzy":
      // The first strike comes after a leap too.
      boss.strikesLeft = phaseOf(boss).frenzy;
      startLeap(boss, frenzyPlace(state, boss), events);
      return;
    case "display":
      setState(boss, "rearing");
      events.push({ type: "mantis-display", ...at });
      return;
    case "eggs":
      setState(boss, "laying");
      layOotheca(state, boss, phaseOf(boss).nymphs, events);
      return;
    case "groom":
      setState(boss, "grooming");
      events.push({ type: "mantis-groom", ...at });
      return;
  }
}

/** Moves the praying mantis for one tick. */
export function moveMantis(
  state: GameState,
  boss: Mantis,
  group: MantisGroup,
  events: SimEvent[],
): void {
  followHit(boss);
  turnHead(state, boss);
  const phase = phaseOf(boss);
  if (boss.state !== "striking" && boss.state !== "recovering" && boss.state !== "leaping")
    boss.reach = Math.max(boss.reach - 4 * TICK_SECONDS, 0);
  switch (boss.state) {
    case "waiting":
    case "entering":
    case "noticing":
    case "rising":
      enterArena(state, boss, group, events);
      return;
    case "roaring":
      if (after(boss, BOSS.roarSeconds)) startLurk(boss);
      return;
    case "raging":
      boss.air = Math.max(boss.air - 4 * TICK_SECONDS, 0);
      if (after(boss, BOSS.rageSeconds)) goToPerch(boss, nearestPerch(boss, -1), events);
      return;
    case "lurking":
      if (!after(boss, phase.lurkSeconds)) return;
      attack(state, boss, chooseNext(state, boss), events);
      return;
    case "walking":
      walk(boss);
      return;
    case "aligning":
      align(boss);
      return;
    case "leaping":
      leap(state, boss, events);
      return;
    case "cocking":
      cock(state, boss, events);
      return;
    case "striking":
      strike(boss, events);
      return;
    case "recovering":
      // Her arms stay out and sink a little. Her head follows Seven.
      boss.reach = 1 - 0.4 * smooth(partOf(boss, phase.recoverSeconds));
      if (after(boss, phase.recoverSeconds)) afterStrike(state, boss, events);
      return;
    case "rearing":
      if (after(boss, DISPLAY.rearSeconds)) setState(boss, "rattling");
      return;
    case "rattling":
      if (
        boss.fired < phase.volleys &&
        boss.stateTicks >= boss.fired * ticksOf(DISPLAY.everySeconds)
      )
        shootFan(state, boss, events);
      if (after(boss, (phase.volleys - 1) * DISPLAY.everySeconds + 0.3)) setState(boss, "closing");
      return;
    case "closing":
      if (after(boss, DISPLAY.closeSeconds)) startLurk(boss);
      return;
    case "laying":
      if (after(boss, EGGS.laySeconds)) startLurk(boss);
      return;
    case "grooming":
      if (after(boss, phase.groomSeconds)) startLurk(boss);
      return;
  }
}

/**
 * After a hit: she flinches, more in her weak moments. A new phase starts with a cry of rage: her strike stops, and then
 * she goes to a stem. In some phases a drop falls for Seven.
 */
export function hurtMantis(
  state: GameState,
  boss: Mantis,
  before: number,
  events: SimEvent[],
): void {
  flinch(boss, before, mantisFactor(boss) >= BOSS.damage.groom);
  if (!nextPhase(boss, events)) return;
  boss.attacks = 0;
  boss.fired = 0;
  boss.next = null;
  boss.strikesLeft = 0;
  boss.lane = null;
  if (BOSS.helpPhases.includes(boss.phase)) dropHelp(state, boss.x, boss.y);
}

/** Her death: a shower of pollen. */
export function mantisDied(state: GameState, boss: Mantis): void {
  dropShower(state, boss.x, boss.y, BOSS.lootClumps);
}
