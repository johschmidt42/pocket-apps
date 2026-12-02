import {
  ANT_QUEEN as QUEEN,
  type AntQueenGroup,
  type QueenAttack,
  type QueenPhase,
} from "../content/enemies.ts";
import { enter, flinch, followHit, isShielded, newBossParts, nextPhase } from "./boss.ts";
import {
  ABOVE_FIELD,
  OUT_OF_FIELD,
  setState,
  ticksOf,
  type Heading,
  type Point,
} from "./enemy-helpers.ts";
import type { SimEvent } from "./events.ts";
import { FIELD, TICK_SECONDS } from "./field.ts";
import { dropShower } from "./loot.ts";
import { newSoldier } from "./soldiers.ts";
import type { AntQueen, Enemy, GameState } from "./state.ts";

/**
 * The queen of the ants, the boss of chapter 1: her entrance, her flights from place to place, her three phases, her
 * attacks (fan, ring, ram, soldiers). See `ANT_QUEEN` in `content/enemies.ts`. The parts that all bosses share are in
 * `boss.ts`.
 */

/** Adds the queen of a boss fight to the list. She waits over the field. Her height comes in her moves. */
export function addAntQueen(group: AntQueenGroup, enemies: Enemy[]): void {
  const y = ABOVE_FIELD + QUEEN.radius;
  enemies.push({
    kind: "antqueen",
    id: enemies.length + 1,
    x: 0,
    y,
    prevX: 0,
    prevY: y,
    hitPoints: QUEEN.hitPoints,
    state: "waiting",
    stateTicks: 0,
    delayTicks: 0,
    gasTicks: 0,
    attackTicks: 0,
    attacks: 0,
    sprayAngle: -Math.PI / 2,
    sprayed: 0,
    sent: 0,
    places: 0,
    fromX: 0,
    fromY: y,
    toX: 0,
    toY: group.top,
    flightTicks: 1,
    aimX: 0,
    aimY: -1,
    rageInRam: false,
    ...newBossParts(QUEEN.hitPoints),
  });
}

/** The rules of her phase now. */
function phaseOf(queen: AntQueen): QueenPhase {
  return QUEEN.phases[queen.phase];
}

/** True while nothing can hurt her: in her entrance and in each of her cries, also the cry that commands. */
export function isQueenUntouchable(queen: AntQueen): boolean {
  return isShielded(queen) || queen.state === "commanding";
}

/** True while the skin of her back part is open: she bends it forward to spray acid, or it swells. Her weak spot. */
export function isQueenOpen(queen: AntQueen): boolean {
  return (
    queen.state === "bending" ||
    queen.state === "spraying" ||
    queen.state === "swelling" ||
    queen.state === "bursting"
  );
}

/** The part of the damage of a hit that she takes: none in her entrance and her cries, much on her open skin. */
export function queenDamage(queen: AntQueen, damage: number): number {
  if (isQueenUntouchable(queen)) return 0;
  return damage * (isQueenOpen(queen) ? QUEEN.openDamage : QUEEN.closedDamage);
}

/** The length of her cry now, or null: her roar, her cry of rage and her cry that commands her soldiers. */
export function antQueenCry(queen: AntQueen): number | null {
  switch (queen.state) {
    case "roaring":
      return QUEEN.roarSeconds;
    case "raging":
      return QUEEN.rageSeconds;
    case "commanding":
      return QUEEN.commandSeconds;
    case "waiting":
    case "entering":
    case "flying":
    case "idle":
    case "bending":
    case "spraying":
    case "swelling":
    case "bursting":
    case "aiming":
    case "ramming":
    case "returning":
      return null;
  }
}

/** The line of her ram while she aims and rams: the bot gets out of it. Else null. */
export function queenLine(queen: AntQueen): Heading | null {
  return queen.state === "aiming" || queen.state === "ramming" ? queen : null;
}

/** The bot keeps this much more than her radius from her while she rams. */
const BOT_KEEP_MARGIN = 80;

/** The bot does not aim at her while she rams: it only gets out of her way. */
export function botIgnoresQueen(queen: AntQueen): boolean {
  return isQueenUntouchable(queen) || queen.state === "ramming";
}

/** While she rams, the bot keeps this far from her: her body is big. Else null. */
export function queenKeep(queen: AntQueen): number | null {
  return queen.state === "ramming" ? QUEEN.radius + BOT_KEEP_MARGIN : null;
}

/** Her carriers sway her to the sides: her place in x at a tick, from the middle of her place. */
function swayAt(tick: number): number {
  return Math.sin(tick * TICK_SECONDS * ((2 * Math.PI) / QUEEN.swaySeconds)) * QUEEN.swayX;
}

/**
 * Her place number `index`. The golden ratio spreads the places over the upper part of the field: two places one
 * after the other are far apart.
 */
export function queenPlace(index: number): Point {
  const across = (index * 0.618034 + 0.5) % 1;
  const high = (index * 0.381966 + 0.3) % 1;
  return {
    x: (across - 0.5) * QUEEN.placeWidth,
    y: QUEEN.placeLow + high * (QUEEN.placeHigh - QUEEN.placeLow),
  };
}

/**
 * A flight of her carriers starts: from `from` (without her sway) to `to` in `seconds`, in the state "flying" or
 * "returning".
 */
function startFlight(
  queen: AntQueen,
  from: Point,
  to: Point,
  seconds: number,
  state: "flying" | "returning",
): void {
  queen.fromX = from.x;
  queen.fromY = from.y;
  queen.toX = to.x;
  queen.toY = to.y;
  queen.flightTicks = ticksOf(seconds);
  setState(queen, state);
}

/** Her carriers start to fly her from where she is to her next place, at the speed of her phase. */
function flyOn(queen: AntQueen, tick: number): void {
  queen.places += 1;
  const from = { x: queen.x - swayAt(tick), y: queen.y };
  const to = queenPlace(queen.places);
  const distance = Math.hypot(to.x - from.x, to.y - from.y);
  const seconds = Math.max(distance / phaseOf(queen).flySpeed, QUEEN.shortestFlight);
  startFlight(queen, from, to, seconds, "flying");
}

/** Her flight in one tick: slow at the start and at the end. Returns true at her place. */
function fly(queen: AntQueen, tick: number): boolean {
  const part = Math.min(queen.stateTicks / queen.flightTicks, 1);
  const ease = part * part * (3 - 2 * part);
  queen.x = queen.fromX + (queen.toX - queen.fromX) * ease + swayAt(tick);
  queen.y = queen.fromY + (queen.toY - queen.fromY) * ease;
  return part >= 1;
}

/** She stays at her place: only her carriers sway her. */
function hold(queen: AntQueen, tick: number): void {
  queen.x = queen.toX + swayAt(tick);
  queen.y = queen.toY;
}

/** At her place: she waits for her next attack. */
function startIdle(queen: AntQueen): void {
  setState(queen, "idle");
  queen.attackTicks = ticksOf(phaseOf(queen).waitSeconds);
}

/** The tip of her back part, bent forward: the acid of a fan comes out of it. */
function sprayOrigin(queen: AntQueen): Point {
  return { x: queen.x, y: queen.y + QUEEN.sprayY };
}

/** The middle of her back part: the rings of acid burst out of it. */
function ringOrigin(queen: AntQueen): Point {
  return { x: queen.x, y: queen.y + QUEEN.sprayY / 2 };
}

/** One drop of acid from a point, in a direction (radians), at a speed. */
function addDrop(state: GameState, at: Point, angle: number, speed: number): void {
  state.drops.push({
    x: at.x,
    y: at.y,
    prevX: at.x,
    prevY: at.y,
    speedX: Math.cos(angle) * speed,
    speedY: Math.sin(angle) * speed,
    radius: QUEEN.dropRadius,
  });
}

/** The direction from a point to Seven (radians). */
function angleToSeven(state: GameState, from: Point): number {
  return Math.atan2(state.player.y - from.y, state.player.x - from.x);
}

/**
 * Her sweep of acid in one tick: the drops that are due now, from one side of the sweep to the other. In phase 3 a
 * second sweep goes the other way: the two sweeps cross.
 */
function spray(state: GameState, queen: AntQueen): void {
  const { shots, sweeps } = phaseOf(queen);
  const due = Math.min(
    Math.floor((queen.stateTicks / ticksOf(QUEEN.spraySeconds)) * shots) + 1,
    shots,
  );
  const at = sprayOrigin(queen);
  for (; queen.sprayed < due; queen.sprayed++) {
    const part = shots > 1 ? queen.sprayed / (shots - 1) - 0.5 : 0;
    addDrop(state, at, queen.sprayAngle + part * QUEEN.sprayArc, QUEEN.dropSpeed);
    if (sweeps === 2) addDrop(state, at, queen.sprayAngle - part * QUEEN.sprayArc, QUEEN.dropSpeed);
  }
}

/**
 * Her rings of acid in one tick: the rings that are due now. One drop of the first ring flies straight at Seven: he
 * must move. The second ring comes a moment later, turned by half a step: it fills the gaps of the first.
 */
function burst(state: GameState, queen: AntQueen): void {
  const { rings, ringShots } = phaseOf(queen);
  const due = Math.min(Math.floor(queen.stateTicks / ticksOf(QUEEN.ringDelaySeconds)) + 1, rings);
  const at = ringOrigin(queen);
  const step = (2 * Math.PI) / ringShots;
  for (; queen.sprayed < due; queen.sprayed++) {
    const start = queen.sprayAngle + queen.sprayed * (step / 2);
    for (let shot = 0; shot < ringShots; shot++) {
      addDrop(state, at, start + shot * step, QUEEN.ringSpeed);
    }
  }
}

/** The time of her burst: her rings, and a short moment after the last one. */
function burstTicks(queen: AntQueen): number {
  return ticksOf((phaseOf(queen).rings - 1) * QUEEN.ringDelaySeconds + QUEEN.burstEndSeconds);
}

/**
 * She aims her ram at Seven, but always down: at least `ramDown` (radians) under the line across the field. Seven
 * cannot lead her up or to the side.
 */
function aimRam(queen: AntQueen, at: Point): void {
  const angle = Math.atan2(at.y - queen.y, at.x - queen.x);
  const left = -Math.PI + QUEEN.ramDown;
  const right = -QUEEN.ramDown;
  // Over her and to the left, the clamp would give the right side: she rams down at the left side.
  const aim = angle > Math.PI / 2 ? left : Math.min(Math.max(angle, left), right);
  queen.aimX = Math.cos(aim);
  queen.aimY = Math.sin(aim);
}

/** True when she is out of the field after her ram. */
function isOut(queen: AntQueen): boolean {
  const margin = QUEEN.radius + OUT_OF_FIELD;
  return (
    queen.y < -FIELD.height / 2 - margin ||
    queen.y > ABOVE_FIELD + QUEEN.radius ||
    Math.abs(queen.x) > FIELD.width / 2 + margin
  );
}

/** Her ram in one tick: straight on in her direction. Out of the field, her carriers bring her back from the top. */
function ram(queen: AntQueen): void {
  const step = phaseOf(queen).ramSpeed * TICK_SECONDS;
  queen.x += queen.aimX * step;
  queen.y += queen.aimY * step;
  if (!isOut(queen)) return;
  queen.places += 1;
  const place = queenPlace(queen.places);
  const top = { x: place.x, y: ABOVE_FIELD + QUEEN.radius };
  startFlight(queen, top, place, QUEEN.returnSeconds, "returning");
  // She jumps from the bottom to the top: no trail between them.
  queen.x = top.x;
  queen.y = top.y;
  queen.prevX = top.x;
  queen.prevY = top.y;
}

/**
 * She commands her soldiers: they fly out of her one after the other, to places spread over the field. Each soldier
 * that she sent counts: the next soldier gets the next place.
 */
function command(state: GameState, queen: AntQueen, count: number): void {
  for (let index = 0; index < count; index++) {
    const turn = queen.sent + index;
    state.enemies.push(newSoldier(state.nextId, { x: queen.x, y: queen.y }, turn, index * 0.35));
    state.nextId += 1;
  }
  queen.sent += count;
}

/** The attack number `index` in the order of her phase. */
function attackAt(queen: AntQueen, index: number): QueenAttack {
  const { attacks } = phaseOf(queen);
  return attacks[index % attacks.length] ?? "fan";
}

/** Her next attack in the order of her phase. She skips "command" while enough soldiers live. */
function attack(state: GameState, queen: AntQueen, events: SimEvent[]): void {
  const { soldiers } = phaseOf(queen);
  const living = state.enemies.filter((enemy) => enemy.kind === "soldier").length;
  let next = attackAt(queen, queen.attacks);
  queen.attacks += 1;
  if (next === "command" && living >= soldiers) {
    next = attackAt(queen, queen.attacks);
    queen.attacks += 1;
  }
  switch (next) {
    case "fan":
      setState(queen, "bending");
      return;
    case "ring":
      setState(queen, "swelling");
      return;
    case "ram":
      aimRam(queen, state.player);
      setState(queen, "aiming");
      return;
    case "command":
      setState(queen, "commanding");
      events.push({ type: "boss-call", x: queen.x, y: queen.y });
      command(state, queen, soldiers - living);
      return;
  }
}

/** Moves the queen for one tick. */
export function moveAntQueen(
  state: GameState,
  queen: AntQueen,
  _group: AntQueenGroup,
  events: SimEvent[],
): void {
  followHit(queen);
  const { tick } = state;
  switch (queen.state) {
    case "waiting":
    case "entering":
      // Her carriers bring her down from the top edge.
      queen.x = swayAt(tick);
      enter(queen, queen.toY, events);
      return;
    case "roaring":
      hold(queen, tick);
      if (queen.stateTicks >= ticksOf(QUEEN.roarSeconds)) flyOn(queen, tick);
      return;
    case "raging":
      // She cries out where her rage found her. In the middle of a ram, she then rams on: a flight up from there would
      // cross Seven.
      if (queen.stateTicks < ticksOf(QUEEN.rageSeconds)) return;
      if (queen.rageInRam) setState(queen, "ramming");
      else flyOn(queen, tick);
      return;
    case "commanding":
      hold(queen, tick);
      if (queen.stateTicks >= ticksOf(QUEEN.commandSeconds)) flyOn(queen, tick);
      return;
    case "flying":
    case "returning":
      if (fly(queen, tick)) startIdle(queen);
      return;
    case "idle":
      hold(queen, tick);
      queen.attackTicks -= 1;
      if (queen.attackTicks <= 0) attack(state, queen, events);
      return;
    case "bending":
      hold(queen, tick);
      if (queen.stateTicks >= ticksOf(QUEEN.bendSeconds)) {
        queen.sprayAngle = angleToSeven(state, sprayOrigin(queen));
        queen.sprayed = 0;
        setState(queen, "spraying");
      }
      return;
    case "spraying":
      hold(queen, tick);
      spray(state, queen);
      if (queen.stateTicks >= ticksOf(QUEEN.spraySeconds)) flyOn(queen, tick);
      return;
    case "swelling":
      hold(queen, tick);
      if (queen.stateTicks >= ticksOf(QUEEN.swellSeconds)) {
        queen.sprayAngle = angleToSeven(state, ringOrigin(queen));
        queen.sprayed = 0;
        setState(queen, "bursting");
      }
      return;
    case "bursting":
      hold(queen, tick);
      burst(state, queen);
      if (queen.stateTicks >= burstTicks(queen)) flyOn(queen, tick);
      return;
    case "aiming":
      // She follows Seven with her aim. For the last moment her aim is fixed: the line of her ram. Seven can get out.
      hold(queen, tick);
      if (queen.stateTicks < ticksOf(QUEEN.aimSeconds - QUEEN.lockSeconds))
        aimRam(queen, state.player);
      if (queen.stateTicks >= ticksOf(QUEEN.aimSeconds)) setState(queen, "ramming");
      return;
    case "ramming":
      ram(queen);
      return;
  }
}

/**
 * After a hit: she flinches (`boss.ts`). A new phase starts with the first attack of its order, after her cry of rage.
 */
export function hurtAntQueen(queen: AntQueen, before: number, events: SimEvent[]): void {
  flinch(queen, before, isQueenOpen(queen));
  const ramming = queen.state === "ramming";
  if (!nextPhase(queen, events)) return;
  queen.attacks = 0;
  queen.rageInRam = ramming;
}

/** Her death: a shower of pollen and a weapon capsule. */
export function antQueenDied(state: GameState, queen: AntQueen): void {
  dropShower(state, queen.x, queen.y, QUEEN.lootClumps);
}
