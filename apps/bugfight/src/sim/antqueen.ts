import { ANT_QUEEN as QUEEN, type AntQueenGroup, type QueenPhase } from "../content/enemies.ts";
import { enter, flinch, followHit, isShielded, newBossParts, nextPhase } from "./boss.ts";
import { ABOVE_FIELD, setState, ticksOf } from "./enemy-helpers.ts";
import type { SimEvent } from "./events.ts";
import { TICK_SECONDS } from "./field.ts";
import { dropShower } from "./loot.ts";
import { newSoldier } from "./soldiers.ts";
import type { AntQueen, Enemy, GameState } from "./state.ts";

/**
 * The queen of the ants, the boss of chapter 1: her entrance, her three phases, her acid and her soldiers. See
 * `ANT_QUEEN` in `content/enemies.ts`. The parts that all bosses share are in `boss.ts`.
 */

/** Adds the queen of a boss fight to the list. She waits over the field. Her height comes in her moves. */
export function addAntQueen(_group: AntQueenGroup, enemies: Enemy[]): void {
  enemies.push({
    kind: "antqueen",
    id: enemies.length + 1,
    x: 0,
    y: ABOVE_FIELD + QUEEN.radius,
    prevX: 0,
    prevY: ABOVE_FIELD + QUEEN.radius,
    hitPoints: QUEEN.hitPoints,
    state: "waiting",
    stateTicks: 0,
    delayTicks: 0,
    gasTicks: 0,
    attackTicks: 0,
    attacks: 0,
    sprayAngle: -Math.PI / 2,
    sprayed: 0,
    glide: 0,
    sent: 0,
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

/** True while the skin of her back part is open: she bends it forward to spray acid. Her weak spot. */
export function isQueenOpen(queen: AntQueen): boolean {
  return queen.state === "bending" || queen.state === "spraying";
}

/** The part of the damage of a hit that she takes: none in her entrance and her rage, much on her open skin. */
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
    case "idle":
    case "bending":
    case "spraying":
      return null;
  }
}

/** Her place at a tick: her carriers sway her, and in her anger they glide to and fro. */
function placeOf(queen: AntQueen, group: AntQueenGroup, tick: number): { x: number; y: number } {
  const sway = Math.sin(tick * TICK_SECONDS * ((2 * Math.PI) / QUEEN.swaySeconds)) * QUEEN.swayX;
  return { x: sway + Math.sin(queen.glide) * QUEEN.glideX, y: group.top };
}

/** The tip of her back part, bent forward: the acid comes out of it. */
function sprayOrigin(queen: AntQueen): { x: number; y: number } {
  return { x: queen.x, y: queen.y + QUEEN.sprayY };
}

/** One drop of acid in a direction (radians). */
function sprayDrop(state: GameState, queen: AntQueen, angle: number): void {
  const at = sprayOrigin(queen);
  state.drops.push({
    x: at.x,
    y: at.y,
    prevX: at.x,
    prevY: at.y,
    speedX: Math.cos(angle) * QUEEN.dropSpeed,
    speedY: Math.sin(angle) * QUEEN.dropSpeed,
    radius: QUEEN.dropRadius,
  });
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
  for (; queen.sprayed < due; queen.sprayed++) {
    const part = shots > 1 ? queen.sprayed / (shots - 1) - 0.5 : 0;
    sprayDrop(state, queen, queen.sprayAngle + part * QUEEN.sprayArc);
    if (sweeps === 2) sprayDrop(state, queen, queen.sprayAngle - part * QUEEN.sprayArc);
  }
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

/** Her next attack, by turns: she sprays acid, and she commands her soldiers while fewer of them live. */
function attack(state: GameState, queen: AntQueen, events: SimEvent[]): void {
  const { soldiers } = phaseOf(queen);
  const living = state.enemies.filter((enemy) => enemy.kind === "soldier").length;
  queen.attacks += 1;
  if (queen.attacks % 2 === 0 && living < soldiers) {
    setState(queen, "commanding");
    events.push({ type: "boss-call", x: queen.x, y: queen.y });
    command(state, queen, soldiers - living);
    return;
  }
  setState(queen, "bending");
}

/** After a cry: she waits for her first attack. */
function startIdle(queen: AntQueen, seconds: number): void {
  setState(queen, "idle");
  queen.attackTicks = ticksOf(seconds);
}

/** Moves the queen for one tick. */
export function moveAntQueen(
  state: GameState,
  queen: AntQueen,
  group: AntQueenGroup,
  events: SimEvent[],
): void {
  const place = placeOf(queen, group, state.tick);
  queen.x = place.x;
  followHit(queen);
  const { glideSeconds } = phaseOf(queen);
  const active = queen.state !== "raging" && queen.state !== "commanding";
  if (glideSeconds !== null && active) queen.glide += ((2 * Math.PI) / glideSeconds) * TICK_SECONDS;
  switch (queen.state) {
    case "waiting":
    case "entering":
      // Her carriers bring her down from the top edge.
      enter(queen, place.y, events);
      return;
    case "roaring":
      queen.y = place.y;
      if (queen.stateTicks >= ticksOf(QUEEN.roarSeconds))
        startIdle(queen, QUEEN.firstAttackSeconds);
      return;
    case "raging":
      queen.y = place.y;
      if (queen.stateTicks >= ticksOf(QUEEN.rageSeconds))
        startIdle(queen, QUEEN.firstAttackSeconds);
      return;
    case "commanding":
      queen.y = place.y;
      if (queen.stateTicks >= ticksOf(QUEEN.commandSeconds)) {
        startIdle(queen, phaseOf(queen).attackEverySeconds);
      }
      return;
    case "idle":
      queen.y = place.y;
      queen.attackTicks -= 1;
      if (queen.attackTicks <= 0) attack(state, queen, events);
      return;
    case "bending":
      queen.y = place.y;
      if (queen.stateTicks >= ticksOf(QUEEN.bendSeconds)) {
        const from = sprayOrigin(queen);
        queen.sprayAngle = Math.atan2(state.player.y - from.y, state.player.x - from.x);
        queen.sprayed = 0;
        setState(queen, "spraying");
      }
      return;
    case "spraying":
      queen.y = place.y;
      spray(state, queen);
      if (queen.stateTicks >= ticksOf(QUEEN.spraySeconds)) {
        startIdle(queen, phaseOf(queen).attackEverySeconds);
      }
      return;
  }
}

/** After a hit: she flinches (`boss.ts`). At a new phase, her first attack comes soon after her cry of rage. */
export function hurtAntQueen(queen: AntQueen, before: number, events: SimEvent[]): void {
  flinch(queen, before, isQueenOpen(queen));
  nextPhase(queen, events);
}

/** Her death: a shower of pollen and a weapon capsule. */
export function antQueenDied(state: GameState, queen: AntQueen): void {
  dropShower(state, queen.x, queen.y, QUEEN.lootClumps);
}
