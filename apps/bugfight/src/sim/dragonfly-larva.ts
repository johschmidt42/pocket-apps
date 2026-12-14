import { DRAGONFLY as BOSS, type DragonflyGroup } from "../content/dragonfly.ts";
import { clamp } from "./curves.ts";
import {
  after,
  alongBody,
  clawOf,
  each,
  justHit,
  pushDrop,
  pushFan,
  setWay,
  toEdge,
  turnTo,
} from "./dragonfly-body.ts";
import { setState, ticksOf, type Point } from "./enemy-helpers.ts";
import type { SimEvent } from "./events.ts";
import { TICK_SECONDS } from "./field.ts";
import { moveOnWay } from "./floor-entrance.ts";
import { random } from "./random.ts";
import type { Dragonfly, GameState } from "./state.ts";

/**
 * The larva of the Emperor Dragonfly (`dragonfly.ts`), phase 1: it swims on the water, shoots its mask, swims with the jet
 * of its tail, and bursts out of the water at the place of the bubbles. See `mask`, `jet` and `surge` in `DRAGONFLY`.
 */

/** The attacks of the larva start. */
export function startMask(boss: Dragonfly): void {
  boss.masks += 1;
  setState(boss, "masking");
}

export function startJet(boss: Dragonfly): void {
  boss.speedX = 0;
  boss.speedY = 0;
  setState(boss, "sucking");
}

export function startSurge(boss: Dragonfly, events: SimEvent[]): void {
  boss.surges += 1;
  dive(boss, events);
}

function dive(boss: Dragonfly, events: SimEvent[]): void {
  setState(boss, "diving");
  events.push({ type: "water-splash", x: boss.x, y: boss.y, size: 2 });
  events.push({ type: "dragonfly-dive", x: boss.x, y: boss.y });
}

/** The number of shots of the attack now. */
export function shotsOf(boss: Dragonfly): number {
  const { shots } = BOSS.mask;
  return shots[(boss.masks - 1) % shots.length] ?? 1;
}

/** The bursts out of the water of the attack now. */
function burstsOf(boss: Dragonfly): number {
  const { bursts } = BOSS.surge;
  return bursts[(boss.surges - 1) % bursts.length] ?? 1;
}

/** The seconds in which it aims its mask now. */
export function maskAimSeconds(boss: Dragonfly): number {
  return boss.fired === 0 ? BOSS.mask.aimSeconds : BOSS.mask.nextAimSeconds;
}

/** The seconds in which it turns its tail and sucks in water now. */
export function suckSeconds(boss: Dragonfly): number {
  const { turnSeconds, suckSeconds: first, nextSuckSeconds } = BOSS.jet;
  return boss.fired === 0 ? turnSeconds + first : nextSuckSeconds;
}

/** The last part of the sucking, in which the fan is fixed. */
export const JET_LOCK_SECONDS = 0.3;

/** The directions of the drops of the next jet, in radians. */
export function jetAngles(boss: Dragonfly): number[] {
  const { drops, apart } = BOSS.jet;
  const back = Math.atan2(-boss.aimY, -boss.aimX) + (boss.fired % 2 === 0 ? 0 : apart / 2);
  return Array.from({ length: drops }, (_, number) => back + (number - (drops - 1) / 2) * apart);
}

/** It swims on its line after Seven, with soft rings on the water. */
export function swim(
  state: GameState,
  boss: Dragonfly,
  group: DragonflyGroup,
  events: SimEvent[],
): void {
  const { speed, side, turnSpeed } = BOSS.swim;
  const step = speed * TICK_SECONDS;
  boss.x += clamp(clamp(state.player.x, -side, side) - boss.x, -step, step);
  boss.y += clamp(group.top - boss.y, -step, step);
  turnTo(boss, state.player.x - boss.x, state.player.y - boss.y, turnSpeed);
  if (each(boss, 0.6)) events.push({ type: "water-ring", x: boss.x, y: boss.y, size: 1.6 });
}

/** The line of the mask goes through Seven, `beyond` past him, and ends in the field. */
function aimMask(state: GameState, boss: Dragonfly): void {
  const { beyond, least, most } = BOSS.mask;
  const dx = state.player.x - boss.x;
  const dy = state.player.y - boss.y;
  turnTo(boss, dx, dy, 5);
  const start = alongBody(boss, 0);
  const far = clamp(Math.hypot(dx, dy) + beyond, least, most);
  boss.armReach = Math.max(Math.min(far, toEdge(start, boss.aimX, boss.aimY, 24)) - 70, 160);
}

/** The arm folds back. Then the next shot comes, or the attack is over. */
function reel(boss: Dragonfly): "reeling" | "next" | "over" {
  const part = boss.stateTicks / ticksOf(BOSS.mask.backSeconds);
  boss.arm = boss.armReach * Math.max(1 - part, 0) ** 2;
  if (part < 1) return "reeling";
  boss.fired += 1;
  return boss.fired < shotsOf(boss) ? "next" : "over";
}

/** It turns its tail to Seven. It slides down to the height from which it starts. */
function suck(state: GameState, boss: Dragonfly): void {
  const { lowest } = BOSS.jet;
  const left = suckSeconds(boss) - boss.stateTicks * TICK_SECONDS;
  if (left > JET_LOCK_SECONDS)
    turnTo(boss, boss.x - state.player.x, boss.y - state.player.y, boss.fired === 0 ? 6.5 : 4);
  if (boss.fired === 0) boss.y -= clamp(boss.y - lowest, 0, 170 * TICK_SECONDS);
  glide(boss);
}

/** It glides on after a jet, slower and slower. It stays in the upper part of the field. */
function glide(boss: Dragonfly): void {
  const { drag, lowest, highest, side } = BOSS.jet;
  boss.x = clamp(boss.x + boss.speedX * TICK_SECONDS, -side, side);
  boss.y = clamp(boss.y + boss.speedY * TICK_SECONDS, Math.min(lowest, boss.y), highest);
  const slower = Math.exp(-drag * TICK_SECONDS);
  boss.speedX *= slower;
  boss.speedY *= slower;
}

/** The jet: drops shoot out of its tail, and it shoots forwards. */
function jet(state: GameState, boss: Dragonfly, events: SimEvent[]): void {
  const { speed, radius, push, tail } = BOSS.jet;
  const at = alongBody(boss, -tail);
  for (const angle of jetAngles(boss)) pushDrop(state, at, angle, speed, radius, "jet");
  // To the side with more room: else it stays at the top edge.
  const side = boss.x > 0 ? -1 : 1;
  boss.speedX = (boss.aimX * 0.8 + side * 0.6) * push;
  boss.speedY = boss.aimY * 0.55 * push;
  boss.fired += 1;
  events.push({ type: "dragonfly-jet", ...at });
  events.push({ type: "water-splash", ...at, size: 1.4 });
}

/** Deep in the water, it follows Seven as a shade. */
function stalk(state: GameState, boss: Dragonfly, events: SimEvent[]): void {
  const { stalkSpeed, lowest, highest, side } = BOSS.surge;
  const dx = clamp(state.player.x, -side, side) - boss.x;
  const dy = clamp(state.player.y, lowest, highest) - boss.y;
  const far = Math.hypot(dx, dy);
  const step = Math.min(stalkSpeed * TICK_SECONDS, far);
  if (far > 1) {
    boss.x += (dx / far) * step;
    boss.y += (dy / far) * step;
  }
  if (far > 30) turnTo(boss, dx, dy, 6);
  bubble(state, boss, 0.14, events);
}

/** A bubble comes up over it, each `seconds`. */
export function bubble(
  state: GameState,
  boss: Dragonfly,
  seconds: number,
  events: SimEvent[],
  wide = 50,
): void {
  if (!each(boss, seconds)) return;
  const x = boss.x + (random(state) * 2 - 1) * wide;
  const y = boss.y + (random(state) * 2 - 1) * wide;
  events.push({ type: "dragonfly-bubble", x, y });
}

/** It bursts out of the water: drops fly to all sides. */
function burstOut(state: GameState, boss: Dragonfly, events: SimEvent[]): void {
  const { drops, dropSpeed, dropRadius, reach } = BOSS.surge;
  boss.deep = 0;
  boss.fired += 1;
  setState(boss, "surging");
  const turn = random(state) * Math.PI;
  const apart = (2 * Math.PI) / drops;
  const at: Point = { x: boss.x, y: boss.y };
  for (let number = 0; number < drops; number++) {
    const angle = turn + number * apart;
    const start = {
      x: at.x + Math.cos(angle) * reach * 0.7,
      y: at.y + Math.sin(angle) * reach * 0.7,
    };
    pushFan(state, start, angle, 1, 0, dropSpeed, dropRadius, "jet");
  }
  events.push({ type: "dragonfly-surge", ...at });
  events.push({ type: "water-splash", ...at, size: 3 });
}

/** It swims back to its line. */
function swimBack(boss: Dragonfly, group: DragonflyGroup): void {
  const { side } = BOSS.swim;
  setWay(boss, clamp(boss.x, -side, side), group.top);
  setState(boss, "swimming");
}

/** The states of an attack of the larva. */
export type LarvaMove =
  | "masking"
  | "shooting"
  | "snapping"
  | "stuck"
  | "reeling"
  | "sucking"
  | "jetting"
  | "diving"
  | "stalking"
  | "boiling"
  | "surging"
  | "swimming";

/** One tick of an attack of the larva. Returns true when the attack is over. `move` is its state now. */
export function larvaAttack(
  state: GameState,
  boss: Dragonfly,
  move: LarvaMove,
  group: DragonflyGroup,
  events: SimEvent[],
): boolean {
  const { mask, surge } = BOSS;
  const seconds = boss.stateTicks * TICK_SECONDS;
  switch (move) {
    case "masking": {
      const aim = maskAimSeconds(boss);
      if (seconds < aim - mask.lockSeconds) aimMask(state, boss);
      if (seconds < aim) return false;
      setState(boss, "shooting");
      events.push({ type: "dragonfly-mask", ...alongBody(boss, 70) });
      return false;
    }
    case "shooting": {
      boss.arm = boss.armReach * Math.min(seconds / mask.outSeconds, 1);
      // The hooks caught him: the arm folds back at once, and there is no weak moment.
      if (justHit(state)) {
        boss.armReach = boss.arm;
        setState(boss, "reeling");
        return false;
      }
      if (seconds < mask.outSeconds) return false;
      const last = boss.fired + 1 >= shotsOf(boss);
      setState(boss, last ? "stuck" : "snapping");
      const at = clawOf(boss);
      pushFan(
        state,
        at,
        random(state) * Math.PI,
        mask.spray,
        (2 * Math.PI) / mask.spray,
        mask.spraySpeed,
        mask.sprayRadius,
        "jet",
      );
      events.push({ type: "dragonfly-clack", ...at });
      events.push({ type: "water-splash", ...at, size: 1.2 });
      return false;
    }
    case "snapping":
      if (after(boss, mask.snapSeconds)) setState(boss, "reeling");
      return false;
    case "stuck":
      if (each(boss, 0.5)) events.push({ type: "water-ring", ...clawOf(boss), size: 0.8 });
      if (after(boss, mask.stuckSeconds)) setState(boss, "reeling");
      return false;
    case "reeling": {
      const next = reel(boss);
      if (next === "next") setState(boss, "masking");
      return next === "over";
    }
    case "sucking":
      suck(state, boss);
      if (seconds < suckSeconds(boss)) return false;
      jet(state, boss, events);
      setState(boss, "jetting");
      return false;
    case "jetting":
      glide(boss);
      if (each(boss, 0.12)) events.push({ type: "water-ring", ...alongBody(boss, -60), size: 1 });
      if (!after(boss, BOSS.jet.afterSeconds)) return false;
      if (boss.fired < BOSS.jet.jets) setState(boss, "sucking");
      else swimBack(boss, group);
      return false;
    case "diving":
      boss.deep = Math.min(seconds / surge.diveSeconds, 1);
      if (seconds >= surge.diveSeconds) setState(boss, "stalking");
      return false;
    case "stalking":
      boss.deep = 1;
      stalk(state, boss, events);
      if (!after(boss, surge.stalkSeconds)) return false;
      boss.markX = boss.x;
      boss.markY = boss.y;
      setState(boss, "boiling");
      events.push({ type: "dragonfly-boil", x: boss.x, y: boss.y });
      return false;
    case "boiling":
      boss.deep = 1 - 0.5 * (seconds / surge.boilSeconds);
      bubble(state, boss, 0.05, events, 90);
      if (after(boss, surge.boilSeconds)) burstOut(state, boss, events);
      return false;
    case "surging":
      turnTo(boss, state.player.x - boss.x, state.player.y - boss.y, 3);
      if (boss.fired < burstsOf(boss)) {
        if (after(boss, surge.againSeconds)) dive(boss, events);
      } else if (after(boss, surge.restSeconds)) swimBack(boss, group);
      return false;
    case "swimming":
      moveOnWay(boss, surge.backSeconds);
      turnTo(boss, state.player.x - boss.x, state.player.y - boss.y, 3.4);
      if (each(boss, 0.25)) events.push({ type: "water-ring", x: boss.x, y: boss.y, size: 1.4 });
      return after(boss, surge.backSeconds);
  }
}
