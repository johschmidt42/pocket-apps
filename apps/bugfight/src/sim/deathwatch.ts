import {
  DEATHWATCH as BOSS,
  type DeathwatchAttack,
  type DeathwatchGroup,
  type DeathwatchPhase,
} from "../content/deathwatch.ts";
import { arrivalLeft } from "./arrival.ts";
import { flinch, followHit, isShielded, newBossParts, nextPhase, roar } from "./boss.ts";
import { clamp, smooth } from "./curves.ts";
import {
  BUNG,
  headAt,
  isInReach,
  newBarrel,
  outOf,
  PLACES,
  TAP,
  toField,
  turnToward,
} from "./deathwatch-barrel.ts";
import {
  bodyHour,
  hourOf,
  hourVector,
  moveClock,
  moveStrikes,
  newClock,
  newStrike,
  startRound,
} from "./deathwatch-clock.ts";
import {
  discAhead,
  discOf,
  hoverOver,
  inside,
  ramEnd,
  throwFan,
  throwRing,
  throwSplinter,
} from "./deathwatch-flight.ts";
import { dropHands, hangPendulum, shootCork } from "./deathwatch-things.ts";
import { aimAt, setState, ticksOf, type Point } from "./enemy-helpers.ts";
import type { SimEvent } from "./events.ts";
import { TICK_SECONDS } from "./field.ts";
import { moveOnWay } from "./floor-entrance.ts";
import { dropHelp, dropShower } from "./loot.ts";
import { random } from "./random.ts";
import type { Deathwatch, DeathwatchBarrel, DeathwatchClock, Enemy, GameState } from "./state.ts";

/**
 * The Deathwatch, the first mini boss of chapter 5: a giant deathwatch beetle that fights as a clock. Phase 1: it sits in a
 * wine barrel (`deathwatch-barrel.ts`), knocks three times and breaks out at that place. Phase 2: the lid of the barrel is the
 * face of a clock, and its hands turn (`deathwatch-clock.ts`). Phase 3: it flies, and a pendulum swings through the field
 * (`deathwatch-flight.ts`). What a stone can hit besides the beetle is in `deathwatch-parts.ts`. See `DEATHWATCH` in
 * `content/deathwatch.ts`.
 */

/** Adds the Deathwatch of a boss fight to the list. It waits over the field, in its barrel. */
export function addDeathwatch(_group: DeathwatchGroup, enemies: Enemy[]): void {
  const barrel = newBarrel(BOSS.barrel.y + arrivalLeft(0));
  const at = headAt(barrel, 0, 0);
  enemies.push({
    kind: "deathwatch",
    id: enemies.length + 1,
    x: at.x,
    y: at.y,
    prevX: at.x,
    prevY: at.y,
    hitPoints: BOSS.hitPoints,
    state: "waiting",
    stateTicks: 0,
    delayTicks: 0,
    gasTicks: 0,
    aimX: 0,
    aimY: -1,
    fromX: 0,
    fromY: 0,
    toX: 0,
    toY: 0,
    attackTicks: 0,
    attacks: 0,
    attack: null,
    fired: 0,
    place: 0,
    out: 0,
    called: false,
    knocks: PLACES.map(() => 0),
    turnFrom: 0,
    turnBy: 0,
    barrel,
    clock: null,
    rings: [],
    feigned: false,
    ...newBossParts(BOSS.hitPoints),
  });
}

/** The Deathwatch of the fight, if it lives. */
export function deathwatchOf({ enemies }: Pick<GameState, "enemies">): Deathwatch | undefined {
  return enemies.find((enemy): enemy is Deathwatch => enemy.kind === "deathwatch");
}

const phaseOf = (boss: Deathwatch): DeathwatchPhase => BOSS.phases[boss.phase];

/** The states between its phases, in which nothing hurts it. */
const SAFE: ReadonlySet<Deathwatch["state"]> = new Set(["bursting", "tearing", "falling"]);

/** True while nothing can hurt it: in its entrance, its cries, between its phases, and while it falls on its back. */
export const isDeathwatchUntouchable = (boss: Deathwatch): boolean =>
  isShielded(boss) || SAFE.has(boss.state);

/** The states of its weak moments. */
const OPEN: ReadonlySet<Deathwatch["state"]> = new Set(["lovesick", "stuck", "dizzy", "exposed"]);

export const isDeathwatchOpen = (boss: Deathwatch): boolean => OPEN.has(boss.state);

/** The states in which its wings beat. */
const FLYING: ReadonlySet<Deathwatch["state"]> = new Set([
  "rising",
  "hovering",
  "humming",
  "ramming",
  "centering",
  "chiming",
  "boarding",
]);

export const isDeathwatchFlying = (boss: Deathwatch): boolean => FLYING.has(boss.state);

/** The states in which its head is out of the barrel. */
const HEAD_OUT: ReadonlySet<Deathwatch["state"]> = new Set(["roaring", "peeking", "lovesick"]);

/** True while it sits in its barrel: no shot reaches it, only the staves. */
export const isInBarrel = (boss: Deathwatch): boolean =>
  boss.barrel !== null && !HEAD_OUT.has(boss.state);

/** True while its body does not hurt Seven. Who sat on it while it was stuck can fly away while it rises. */
export const isDeathwatchHarmless = (boss: Deathwatch): boolean =>
  isDeathwatchUntouchable(boss) ||
  isDeathwatchOpen(boss) ||
  boss.state === "feigning" ||
  boss.state === "rising" ||
  isInBarrel(boss);

/** The radius of its body, and of its head when it looks out of the barrel. */
export const deathwatchRadius = (boss: Deathwatch): number =>
  boss.barrel === null ? BOSS.radius : BOSS.headRadius;

/** Its head points up or down more than this: then its hood, or its back end, is to Seven. */
const FACING = 0.45;

/** The side of its body that a shot from below hits now, on the clock. */
export function sideToSeven(boss: Pick<Deathwatch, "aimY">): "hood" | "side" | "back" {
  if (boss.aimY < -FACING) return "hood";
  return boss.aimY > FACING ? "back" : "side";
}

/** The part of the damage of a hit that it takes. */
export function deathwatchDamage(boss: Deathwatch, damage: number): number {
  if (isDeathwatchUntouchable(boss)) return 0;
  const part = BOSS.damage;
  switch (boss.state) {
    case "peeking":
      return damage * part.head;
    case "lovesick":
      return damage * part.lovesick;
    case "ticking":
    case "striking":
      return damage * part[sideToSeven(boss)];
    case "stuck":
    case "dizzy":
      return damage * part.open;
    case "exposed":
      return damage * part.dead;
    case "feigning":
      return damage * part.hood;
    default:
      return damage * part.flight;
  }
}

/** True while a stone bounces off its hood. */
export const isOnHood = (boss: Deathwatch): boolean =>
  boss.state === "ticking" && sideToSeven(boss) === "hood";

/** The length of its cry now, or null. */
export function deathwatchCry(boss: Deathwatch): number | null {
  if (boss.state === "roaring") return BOSS.roarSeconds;
  return boss.state === "raging" ? BOSS.rageSeconds : null;
}

/** True when the time of the state is over: `seconds` after its start. */
const after = (boss: Deathwatch, seconds: number): boolean => boss.stateTicks >= ticksOf(seconds);

/** True in the tick in which the time of the state gets to `seconds`. */
const isAt = (boss: Deathwatch, seconds: number): boolean => boss.stateTicks === ticksOf(seconds);

/** The start and the end of its way from here. */
function setWay(boss: Deathwatch, to: Point): void {
  boss.fromX = boss.x;
  boss.fromY = boss.y;
  boss.toX = to.x;
  boss.toY = to.y;
}

// Phase 1: the barrel.

/** Its place in the barrel now, and the direction of its head. */
function sitInBarrel(boss: Deathwatch, barrel: DeathwatchBarrel): void {
  const at = headAt(barrel, boss.place, boss.out);
  boss.x = at.x;
  boss.y = at.y;
  const away = outOf(barrel, PLACES[boss.place] ?? BUNG);
  boss.aimX = away.x;
  boss.aimY = away.y;
}

/** The barrel lies on the floor and turns slowly, to one side and to the other. */
function sway(barrel: DeathwatchBarrel): void {
  const { turnSpeed, swaySeconds } = BOSS.barrel;
  const wave = (2 * Math.PI) / ticksOf(swaySeconds);
  barrel.swayTicks += 1;
  barrel.turn += turnSpeed * Math.cos(barrel.swayTicks * wave) * TICK_SECONDS;
}

/** One knock from the inside: the dust jumps at the place. */
function knock(
  boss: Deathwatch,
  barrel: DeathwatchBarrel,
  power: number,
  events: SimEvent[],
): void {
  barrel.jolt = power / BOSS.knock.beats;
  const at = toField(barrel, PLACES[boss.place] ?? BUNG);
  events.push({ type: "deathwatch-knock", ...at, power });
}

/** Its head breaks through the staves. */
function breakOut(boss: Deathwatch, barrel: DeathwatchBarrel, events: SimEvent[]): void {
  barrel.jolt = 1;
  const at = toField(barrel, PLACES[boss.place] ?? BUNG);
  events.push({ type: "deathwatch-out", ...at });
}

/** Its entrance for one tick: the barrel comes with the ground, then it knocks. */
function enterArena(
  state: GameState,
  boss: Deathwatch,
  barrel: DeathwatchBarrel,
  events: SimEvent[],
): void {
  const { entrance, entrySeconds, knock: beat } = BOSS;
  const { again } = state.round;
  const times = again ? entrance.again : entrance;
  if (boss.state === "waiting") {
    if (again) barrel.y = BOSS.barrel.y;
    setState(boss, "entering");
    return;
  }
  if (boss.state === "entering") {
    barrel.y = BOSS.barrel.y + (again ? 0 : arrivalLeft(boss.stateTicks * TICK_SECONDS));
    if (after(boss, (again ? 0 : entrySeconds) + times.quietSeconds)) setState(boss, "noticing");
    return;
  }
  for (let power = 1; power <= beat.beats; power++)
    if (isAt(boss, (times.knockSeconds * power) / (beat.beats + 1)))
      knock(boss, barrel, power, events);
  if (!after(boss, times.knockSeconds)) return;
  breakOut(boss, barrel, events);
  roar(boss, events);
}

/** It is in the barrel, and waits for its next attack. */
function goInside(boss: Deathwatch): void {
  boss.attack = null;
  boss.called = false;
  boss.out = 0;
  boss.attackTicks = ticksOf(phaseOf(boss).pauseSeconds);
  setState(boss, "inside");
}

/** A new place for its next knocks: in reach of Seven, and not the same one again. */
function choosePlace(state: GameState, boss: Deathwatch, barrel: DeathwatchBarrel): number {
  const places = PLACES.map((_, index) => index).filter(
    (index) => index !== boss.place && isInReach(barrel, index),
  );
  return places[Math.floor(random(state) * places.length)] ?? 0;
}

/** Its next attack: the next one in the list. Thus no attack comes two times in a row. */
function nextAttack(boss: Deathwatch): DeathwatchAttack {
  const { attacks } = phaseOf(boss);
  const next = attacks[boss.attacks % attacks.length] ?? "knock";
  boss.attacks += 1;
  boss.attack = next;
  boss.fired = 0;
  return next;
}

/** Starts its next attack in the barrel. */
function attackInBarrel(state: GameState, boss: Deathwatch, barrel: DeathwatchBarrel): void {
  const next = nextAttack(boss);
  if (next === "cork") {
    boss.turnFrom = barrel.turn;
    const turn = turnToward(barrel, state.player) - barrel.turn;
    boss.turnBy = Math.atan2(Math.sin(turn), Math.cos(turn));
    barrel.bung = true;
    setState(boss, "corking");
    return;
  }
  if (next === "listen") {
    boss.knocks = PLACES.map(() => 0);
    setState(boss, "listening");
    return;
  }
  boss.place = choosePlace(state, boss, barrel);
  setState(boss, "knocking");
}

/** It knocks at its place, then it breaks out there. */
function knockOut(boss: Deathwatch, barrel: DeathwatchBarrel, events: SimEvent[]): void {
  const { beats, beatSeconds, answerSeconds } = BOSS.knock;
  const beat = boss.called ? answerSeconds : beatSeconds;
  for (let power = 1; power <= beats; power++)
    if (isAt(boss, beat * power)) knock(boss, barrel, power, events);
  if (!after(boss, beat * (beats + 1))) return;
  breakOut(boss, barrel, events);
  setState(boss, boss.called ? "lovesick" : "peeking");
}

/** Its head is out. It spits its fan, and stays. */
function lookOut(state: GameState, boss: Deathwatch, events: SimEvent[]): void {
  const { outSeconds, spitSeconds, staySeconds, looks } = BOSS.knock;
  boss.out = smooth(boss.stateTicks / ticksOf(outSeconds));
  if (boss.state === "lovesick") {
    if (after(boss, BOSS.listen.loveSeconds)) setState(boss, "ducking");
    return;
  }
  if (isAt(boss, spitSeconds)) {
    const { splinters, ...fan } = BOSS.fan;
    throwFan(state, boss, state.player, {
      ...fan,
      splinters: splinters[(boss.attacks + boss.fired) % splinters.length] ?? 7,
    });
    events.push({ type: "deathwatch-spit", x: boss.x, y: boss.y });
  }
  if (!after(boss, staySeconds)) return;
  boss.fired += 1;
  if (boss.fired >= looks) boss.attack = null;
  setState(boss, "ducking");
}

/** It goes back into the barrel. After its first look, it knocks at the next place. */
function duck(state: GameState, boss: Deathwatch, barrel: DeathwatchBarrel): void {
  const { backSeconds } = BOSS.knock;
  boss.out = 1 - smooth(boss.stateTicks / ticksOf(backSeconds));
  if (!after(boss, backSeconds)) return;
  if (boss.attack !== "knock") {
    goInside(boss);
    return;
  }
  boss.out = 0;
  boss.place = choosePlace(state, boss, barrel);
  setState(boss, "knocking");
}

/** Its feelers listen at the bung. When Seven knocked on the barrel, it answers there. */
function listen(
  state: GameState,
  boss: Deathwatch,
  barrel: DeathwatchBarrel,
  events: SimEvent[],
): void {
  const { seconds, knocks } = BOSS.listen;
  const most = Math.max(...boss.knocks);
  const place = boss.knocks.indexOf(most);
  boss.called = most >= knocks && isInReach(barrel, place);
  if (!boss.called && !after(boss, seconds)) return;
  boss.place = boss.called ? place : choosePlace(state, boss, barrel);
  if (boss.called)
    events.push({ type: "deathwatch-answer", ...toField(barrel, PLACES[place] ?? BUNG) });
  setState(boss, "knocking");
}

/** The barrel turns its bung to Seven. The cork flies out. */
function uncork(
  state: GameState,
  boss: Deathwatch,
  barrel: DeathwatchBarrel,
  events: SimEvent[],
): void {
  const { turnSeconds } = BOSS.cork;
  const { beats } = BOSS.knock;
  barrel.turn = boss.turnFrom + boss.turnBy * smooth(boss.stateTicks / ticksOf(turnSeconds * 0.6));
  for (let power = 1; power <= beats; power++)
    if (isAt(boss, (turnSeconds * (power + 0.6)) / (beats + 1))) {
      barrel.jolt = power / beats;
      events.push({ type: "deathwatch-knock", ...toField(barrel, BUNG), power });
    }
  if (!after(boss, turnSeconds)) return;
  barrel.bung = false;
  barrel.jolt = 1;
  events.push({ type: "deathwatch-cork", ...toField(barrel, BUNG) });
  events.push({ type: "deathwatch-spout", x: barrel.x, y: barrel.y });
  boss.turnFrom = barrel.turn;
  boss.turnBy = (random(state) < 0.5 ? -1 : 1) * BOSS.cork.turns * 2 * Math.PI;
  shootCork(state, barrel);
  setState(boss, "spouting");
}

/** The wine spouts out of both holes, while the barrel turns. */
function spout(state: GameState, boss: Deathwatch, barrel: DeathwatchBarrel): void {
  const { spoutSeconds, dropSeconds, dropSpeed, dropRadius } = BOSS.cork;
  const part = Math.min(boss.stateTicks / ticksOf(spoutSeconds), 1);
  barrel.turn = boss.turnFrom + boss.turnBy * part;
  if (boss.stateTicks % ticksOf(dropSeconds) === 0)
    for (const hole of [BUNG, TAP]) {
      const away = outOf(barrel, hole);
      const look = { speed: dropSpeed, radius: dropRadius };
      throwSplinter(state, toField(barrel, hole), Math.atan2(away.y, away.x), look, "wine");
    }
  if (part < 1) return;
  // A whole turn more or less is the same place.
  barrel.turn = Math.atan2(Math.sin(barrel.turn), Math.cos(barrel.turn));
  goInside(boss);
}

/** Its attacks in the barrel, for one tick. */
function fightInBarrel(
  state: GameState,
  boss: Deathwatch,
  barrel: DeathwatchBarrel,
  events: SimEvent[],
): void {
  const turns = boss.state === "corking" || boss.state === "spouting";
  if (!turns) sway(barrel);
  switch (boss.state) {
    case "knocking":
      knockOut(boss, barrel, events);
      break;
    case "peeking":
    case "lovesick":
      lookOut(state, boss, events);
      break;
    case "ducking":
      duck(state, boss, barrel);
      break;
    case "listening":
      listen(state, boss, barrel, events);
      break;
    case "corking":
      uncork(state, boss, barrel, events);
      break;
    case "spouting":
      spout(state, boss, barrel);
      break;
    default:
      boss.attackTicks -= 1;
      if (boss.attackTicks <= 0) attackInBarrel(state, boss, barrel);
  }
}

/** All that it does while it has its barrel. */
function liveInBarrel(
  state: GameState,
  boss: Deathwatch,
  barrel: DeathwatchBarrel,
  events: SimEvent[],
): void {
  barrel.jolt = Math.max(barrel.jolt - 4 * TICK_SECONDS, 0);
  switch (boss.state) {
    case "waiting":
    case "entering":
    case "noticing":
      enterArena(state, boss, barrel, events);
      break;
    case "roaring":
      boss.out = smooth(boss.stateTicks / ticksOf(BOSS.knock.outSeconds));
      if (after(boss, BOSS.roarSeconds)) {
        boss.attack = null;
        setState(boss, "ducking");
      }
      break;
    case "raging":
      boss.out = Math.max(boss.out - 4 * TICK_SECONDS, 0);
      barrel.jolt = 1;
      if (after(boss, BOSS.rageSeconds)) {
        burstBarrel(state, boss, barrel, events);
        return;
      }
      break;
    default:
      fightInBarrel(state, boss, barrel, events);
  }
  sitInBarrel(boss, barrel);
}

// Phase 2: the clock.

const HANDS_FALL = [0.95, 1.3];
/** The nails come out of the face one after the other, as the marks of the hours. */
const NAILS_FROM = 1.45;

/** The barrel bursts. Its lid falls on the floor, and the beetle sits on it. */
function burstBarrel(
  state: GameState,
  boss: Deathwatch,
  barrel: DeathwatchBarrel,
  events: SimEvent[],
): void {
  events.push({ type: "deathwatch-burst", x: barrel.x, y: barrel.y, turn: barrel.turn });
  boss.barrel = null;
  boss.out = 0;
  boss.called = false;
  boss.clock = newClock();
  setWay(boss, BOSS.clock);
  dropHands(state);
  setState(boss, "bursting");
}

/** Its front on the clock. */
function turnWithClock(boss: Deathwatch, clock: DeathwatchClock): void {
  const front = hourVector(bodyHour(clock));
  boss.aimX = front.x;
  boss.aimY = front.y;
}

/** The clock falls together: the lid, the two hands, the twelve nails. Then it goes. */
function buildClock(boss: Deathwatch, clock: DeathwatchClock, events: SimEvent[]): void {
  const { x, y, burstSeconds, nails } = BOSS.clock;
  moveOnWay(boss, 0.5);
  turnWithClock(boss, clock);
  for (const seconds of [0.5, ...HANDS_FALL])
    if (isAt(boss, seconds)) events.push({ type: "deathwatch-thud", x, y });
  const every = (burstSeconds - 0.15 - NAILS_FROM) / 12;
  for (let hour = 1; hour <= 12; hour++)
    if (isAt(boss, NAILS_FROM + every * hour)) {
      const at = hourVector(hour);
      const place = { x: x + at.x * nails, y: y + at.y * nails };
      events.push({ type: "deathwatch-knock", ...place, power: 1 });
    }
  if (after(boss, burstSeconds)) setState(boss, "ticking");
}

/** The hands go for one tick. Each few beats, it kicks splinters out of the wood. */
function tick(
  state: GameState,
  boss: Deathwatch,
  clock: DeathwatchClock,
  events: SimEvent[],
): void {
  const { kick, step } = BOSS.clock;
  const { wait } = clock.move;
  const result = moveClock(clock);
  turnWithClock(boss, clock);
  if (result === "jump")
    events.push({ type: "deathwatch-tick", x: boss.x, y: boss.y, hard: wait > step.wait });
  if (result === "beat" && clock.beats % kick.every === 0) {
    throwFan(state, boss, state.player, kick);
    events.push({ type: "deathwatch-spit", x: boss.x, y: boss.y });
  }
  if (result !== "hour") return;
  clock.shift = random(state) < 0.5 ? -1 : 1;
  // The first gap is not far from Seven, but he must move.
  // It is at a nail: the nails that do not glow show the way out.
  clock.gap = Math.round(hourOf(state.player) + (random(state) < 0.5 ? -0.75 : 0.75));
  setState(boss, "striking");
}

/** It strikes the hour: one ring for each strike. */
function strike(boss: Deathwatch, clock: DeathwatchClock, events: SimEvent[]): void {
  const { strikeSeconds, afterSeconds, ring } = BOSS.clock;
  turnWithClock(boss, clock);
  if (clock.strikes > 0) {
    if (boss.stateTicks % ticksOf(strikeSeconds) !== ticksOf(strikeSeconds / 2)) return;
    boss.rings.push(newStrike(clock.gap));
    clock.gap += ring.shift * clock.shift;
    clock.strikes -= 1;
    if (clock.strikes === 0) boss.fired = boss.stateTicks;
    events.push({ type: "deathwatch-strike", x: boss.x, y: boss.y });
    return;
  }
  if (boss.stateTicks < boss.fired + ticksOf(afterSeconds)) return;
  clock.round += 1;
  startRound(clock);
  setState(boss, "ticking");
}

/** All that it does on its clock. */
function liveOnClock(
  state: GameState,
  boss: Deathwatch,
  clock: DeathwatchClock,
  events: SimEvent[],
): void {
  switch (boss.state) {
    case "bursting":
      buildClock(boss, clock, events);
      return;
    case "striking":
      strike(boss, clock, events);
      return;
    case "raging":
      if (after(boss, BOSS.rageSeconds)) setState(boss, "tearing");
      return;
    case "tearing":
      if (!after(boss, BOSS.tear.pullSeconds)) return;
      boss.clock = null;
      events.push({ type: "deathwatch-tear", x: boss.x, y: boss.y });
      hangPendulum(state);
      setWay(boss, { x: 0, y: BOSS.hover.start });
      setState(boss, "rising");
      return;
    default:
      tick(state, boss, clock, events);
  }
}

// Phase 3: the flight.

/** It waits on its line for its next attack. */
function startHover(boss: Deathwatch): void {
  boss.attack = null;
  boss.attackTicks = ticksOf(phaseOf(boss).pauseSeconds);
  setState(boss, "hovering");
}

/** Its next attack in the air. */
function attackInFlight(boss: Deathwatch, group: DeathwatchGroup): void {
  switch (nextAttack(boss)) {
    case "chime":
      setWay(boss, { x: 0, y: group.top });
      setState(boss, "centering");
      return;
    case "ride":
      setWay(boss, boss);
      setState(boss, "boarding");
      return;
    default:
      setState(boss, "humming");
  }
}

/** It hums and aims, then it flies at Seven. It gets stuck in the floor. */
function ram(state: GameState, boss: Deathwatch, events: SimEvent[]): void {
  const { humSeconds, lockSeconds, speed, stuckSeconds, splinters, splinterSpeed } = BOSS.ram;
  if (boss.state === "humming") {
    if (boss.stateTicks < ticksOf(humSeconds - lockSeconds)) {
      aimAt(boss, state.player);
      setWay(boss, ramEnd(boss, state.player));
      return;
    }
    if (!after(boss, humSeconds)) return;
    setState(boss, "ramming");
    events.push({ type: "deathwatch-ram", x: boss.x, y: boss.y });
    return;
  }
  if (boss.state === "stuck") {
    if (after(boss, stuckSeconds)) flyBack(boss);
    return;
  }
  const left = Math.hypot(boss.toX - boss.x, boss.toY - boss.y);
  const step = speed * TICK_SECONDS;
  if (left > step) {
    boss.x += ((boss.toX - boss.x) / left) * step;
    boss.y += ((boss.toY - boss.y) / left) * step;
    return;
  }
  boss.x = boss.toX;
  boss.y = boss.toY;
  throwRing(state, boss, splinters, random(state) * Math.PI, {
    speed: splinterSpeed,
    radius: BOSS.fan.radius,
  });
  events.push({ type: "deathwatch-crash", x: boss.x, y: boss.y });
  setState(boss, "stuck");
}

/** It flies back up to its line. */
function flyBack(boss: Deathwatch): void {
  setWay(boss, { x: clamp(boss.x * 0.5, -BOSS.hover.side, BOSS.hover.side), y: BOSS.hover.start });
  setState(boss, "rising");
}

/** Its chime: four arms of splinters, which turn at each stroke. */
function chime(state: GameState, boss: Deathwatch, events: SimEvent[]): void {
  const { goSeconds, strikes, everySeconds, arms, turn, speed, radius, afterSeconds } = BOSS.chime;
  aimAt(boss, { x: boss.x, y: boss.y - 100 });
  if (boss.state === "centering") {
    if (moveOnWay(boss, goSeconds) < 1) return;
    boss.turnFrom = random(state) * Math.PI;
    boss.turnBy = random(state) < 0.5 ? -turn : turn;
    setState(boss, "chiming");
    return;
  }
  if (boss.fired < strikes && boss.stateTicks % ticksOf(everySeconds) === 0) {
    throwRing(state, boss, arms, boss.turnFrom + boss.fired * boss.turnBy, { speed, radius });
    boss.fired += 1;
    events.push({ type: "deathwatch-chime", x: boss.x, y: boss.y });
  }
  if (after(boss, strikes * everySeconds + afterSeconds)) startHover(boss);
}

/** It flies to its pendulum and rides on it. Then it is dizzy. */
function ride(state: GameState, boss: Deathwatch, events: SimEvent[]): void {
  const { boardSeconds, swings, everySeconds, splinters, offSeconds, dizzySeconds } = BOSS.ride;
  const { apart, speed, radius } = BOSS.ride;
  const disc = discOf(state);
  if (boss.state === "boarding") {
    const left = Math.max(ticksOf(boardSeconds) - boss.stateTicks, 0);
    // It flies to the place where the disc will be.
    if (disc !== undefined) {
      const at = discAhead(disc, left);
      boss.toX = at.x;
      boss.toY = at.y + BOSS.ride.sits;
    }
    if (moveOnWay(boss, boardSeconds) >= 1) setState(boss, "riding");
    return;
  }
  if (boss.state === "dizzy") {
    moveOnWay(boss, offSeconds);
    if (after(boss, offSeconds + dizzySeconds)) flyBack(boss);
    return;
  }
  if (disc !== undefined) {
    // Its head is up, along the chain. It sits on the upper part of the disc.
    boss.aimX = -Math.sin(disc.turn);
    boss.aimY = Math.cos(disc.turn);
    boss.x = disc.x + boss.aimX * BOSS.ride.sits;
    boss.y = disc.y + boss.aimY * BOSS.ride.sits;
    if (boss.stateTicks % ticksOf(everySeconds) === 0) {
      throwFan(state, boss, state.player, { splinters, apart, speed, radius });
      events.push({ type: "deathwatch-spit", x: boss.x, y: boss.y });
    }
  }
  if (!after(boss, swings * BOSS.pendulum.swingSeconds)) return;
  setWay(boss, { x: inside(boss.x * 0.35, 200), y: 40 });
  setState(boss, "dizzy");
}

/** It plays dead. A shot that hits it too early wakes it. */
function playDead(state: GameState, boss: Deathwatch, events: SimEvent[]): void {
  const { fallSeconds, stillSeconds, openSeconds, wakeSeconds, rings, ring } = BOSS.dead;
  switch (boss.state) {
    case "falling":
      if (moveOnWay(boss, fallSeconds) < 1) return;
      events.push({ type: "deathwatch-dead", x: boss.x, y: boss.y });
      setState(boss, "feigning");
      return;
    case "feigning":
      if (!after(boss, stillSeconds)) return;
      events.push({ type: "deathwatch-twitch", x: boss.x, y: boss.y });
      setState(boss, "exposed");
      return;
    case "exposed":
      if (after(boss, openSeconds)) flyBack(boss);
      return;
    default: {
      const every = ticksOf(wakeSeconds / rings);
      if (boss.stateTicks % every === 0 && boss.fired < rings) {
        const { speed, radius } = BOSS.dead;
        throwRing(state, boss, ring, boss.fired * (Math.PI / ring), { speed, radius });
        boss.fired += 1;
        events.push({ type: "deathwatch-spit", x: boss.x, y: boss.y });
      }
      if (after(boss, wakeSeconds)) flyBack(boss);
    }
  }
}

/** All that it does in its flight. */
function liveInFlight(
  state: GameState,
  boss: Deathwatch,
  group: DeathwatchGroup,
  events: SimEvent[],
): void {
  switch (boss.state) {
    case "rising":
      aimAt(boss, state.player);
      if (moveOnWay(boss, BOSS.ram.backSeconds) >= 1) startHover(boss);
      return;
    case "humming":
    case "ramming":
    case "stuck":
      ram(state, boss, events);
      return;
    case "centering":
    case "chiming":
      chime(state, boss, events);
      return;
    case "boarding":
    case "riding":
    case "dizzy":
      ride(state, boss, events);
      return;
    case "falling":
    case "feigning":
    case "exposed":
    case "waking":
      playDead(state, boss, events);
      return;
    default:
      hoverOver(state, boss, group.top);
      boss.attackTicks -= 1;
      if (boss.attackTicks <= 0) attackInFlight(boss, group);
  }
}

/** Moves the Deathwatch for one tick. */
export function moveDeathwatch(
  state: GameState,
  boss: Deathwatch,
  group: DeathwatchGroup,
  events: SimEvent[],
): void {
  followHit(boss);
  boss.rings = moveStrikes(boss.rings);
  if (boss.barrel !== null) liveInBarrel(state, boss, boss.barrel, events);
  else if (boss.clock !== null) liveOnClock(state, boss, boss.clock, events);
  else liveInFlight(state, boss, group, events);
}

/** It falls on its back in the middle of the field, under its quiet pendulum. */
function fallDown(boss: Deathwatch): void {
  boss.feigned = true;
  boss.fired = 0;
  setWay(boss, { x: clamp(boss.x, -300, 300), y: clamp(boss.y, -60, 60) });
  setState(boss, "falling");
}

/** After a hit: it flinches. A new phase starts with a cry of rage. Near its end, it plays dead one time. */
export function hurtDeathwatch(
  state: GameState,
  boss: Deathwatch,
  before: number,
  events: SimEvent[],
): void {
  flinch(boss, before, isDeathwatchOpen(boss) || boss.state === "peeking");
  if (boss.state === "feigning" && boss.hitPoints < before && boss.hitPoints > 0) {
    boss.fired = 0;
    setState(boss, "waking");
    events.push({ type: "deathwatch-wake", x: boss.x, y: boss.y });
    return;
  }
  if (nextPhase(boss, events)) {
    boss.attacks = 0;
    boss.attack = null;
    boss.fired = 0;
    boss.rings = [];
    if (boss.phase === 3) dropHelp(state, boss.x, boss.y);
    return;
  }
  const last = boss.hitPoints <= BOSS.hitPoints * BOSS.dead.from && boss.hitPoints > 0;
  if (last && boss.phase === 3 && !boss.feigned && !isDeathwatchUntouchable(boss)) fallDown(boss);
}

/** A hit on a stave or through a hole: the beetle in the barrel loses the life. It does not die in there. */
export function hurtInBarrel(
  state: GameState,
  boss: Deathwatch,
  loss: number,
  events: SimEvent[],
): void {
  const before = boss.hitPoints;
  boss.hitPoints = Math.max(boss.hitPoints - loss, 1);
  hurtDeathwatch(state, boss, before, events);
}

/** Its death: a shower of pollen. */
export function deathwatchDied(state: GameState, boss: Deathwatch): void {
  dropShower(state, boss.x, boss.y, BOSS.lootClumps);
}
