import { TRAPJAW, type TrapjawGroup } from "../content/enemies.ts";
import {
  ABOVE_FIELD,
  backFromTop,
  RETRY_SECONDS,
  rowX,
  setState,
  ticksOf,
  type Circle,
  type Countdown,
  type Point,
} from "./enemy-helpers.ts";
import type { SimEvent } from "./events.ts";
import { FIELD, TICK_SECONDS } from "./field.ts";
import { random } from "./random.ts";
import type { Enemy, GameState, Trapjaw } from "./state.ts";
import { aimPointOf } from "./target.ts";

// The trap-jaw ant ("Schnappkieferameise", the user's choice, 2026-12-07): its jaws snap shut so fast that it throws
// itself through the air with them, as the real trap-jaw ant does. A loose row at the top. In turns, one opens its jaws
// wide (the warning), jumps in a flash to a place near Seven, braces itself (a second warning), and snaps: a ring of
// shock grows around it, and it hurts Seven in the ring. Then it jumps back to its place. It is never where it was.
// See `TRAPJAW` in `content/enemies.ts`.

/** Adds the trap-jaw ants of a wave to the list. They wait over the top edge, over their places. */
export function addTrapjaws(group: TrapjawGroup, enemies: Enemy[]): void {
  for (let slot = 0; slot < group.count; slot++) {
    const x = rowX(group.count, TRAPJAW.rowWidth, slot);
    enemies.push({
      kind: "trapjaw",
      id: enemies.length + 1,
      x,
      y: ABOVE_FIELD,
      prevX: x,
      prevY: ABOVE_FIELD,
      hitPoints: TRAPJAW.hitPoints,
      state: "waiting",
      stateTicks: 0,
      delayTicks: ticksOf(slot * TRAPJAW.entryGapSeconds),
      gasTicks: 0,
      slot,
      fromX: x,
      fromY: ABOVE_FIELD,
      toX: x,
      toY: ABOVE_FIELD,
    });
  }
}

/** The place of a trap-jaw ant in its row at a tick: it floats a little. */
export function trapjawPlaceOf(group: TrapjawGroup, ant: Trapjaw, tick: number): Point {
  const time = tick * TICK_SECONDS;
  return {
    x: rowX(group.count, TRAPJAW.rowWidth, ant.slot) + Math.sin(time * 0.7 + ant.slot * 1.9) * 20,
    y: group.top + Math.sin(time * 1.2 + ant.slot * 2.3) * 12,
  };
}

/** True while it attacks: from the moment it opens its jaws until it is back at its place. */
export function isSnapping(ant: Trapjaw): boolean {
  return ant.state !== "waiting" && ant.state !== "entering" && ant.state !== "floating";
}

/**
 * The place where it lands: `TRAPJAW.landDistance` from Seven, at an angle over him (it comes from above), and in the
 * field.
 */
function landingNear(state: GameState): Point {
  const angle = Math.PI / 2 + (random(state) * 2 - 1) * TRAPJAW.landSpread;
  const aim = aimPointOf(state, null);
  const x = aim.x + Math.cos(angle) * TRAPJAW.landDistance;
  const y = aim.y + Math.sin(angle) * TRAPJAW.landDistance;
  return {
    x: Math.min(Math.max(x, -FIELD.width / 2 + 60), FIELD.width / 2 - 60),
    y: Math.min(Math.max(y, -FIELD.height / 2 + 60), FIELD.height / 2 - 80),
  };
}

/** A jump in a flash from `from` to `to`, fast at first. Returns true at its end. */
function jump(ant: Trapjaw): boolean {
  const part = Math.min(ant.stateTicks / ticksOf(TRAPJAW.jumpSeconds), 1);
  const ease = 1 - (1 - part) ** 2;
  ant.x = ant.fromX + (ant.toX - ant.fromX) * ease;
  ant.y = ant.fromY + (ant.toY - ant.fromY) * ease;
  return part >= 1;
}

/** The ring of shock of its snap now, or `null`: it grows from nothing to its radius in `shockSeconds`. */
export function shockOf(ant: Trapjaw): Circle | null {
  if (ant.state !== "snapping") return null;
  const part = Math.min((ant.stateTicks + 1) / ticksOf(TRAPJAW.shockSeconds), 1);
  return { x: ant.x, y: ant.y, radius: TRAPJAW.shockRadius * part };
}

/** Moves one trap-jaw ant for one tick. */
export function moveTrapjaw(
  state: GameState,
  ant: Trapjaw,
  group: TrapjawGroup,
  events: SimEvent[],
): void {
  const place = trapjawPlaceOf(group, ant, state.tick);
  switch (ant.state) {
    case "waiting":
      if (ant.stateTicks < ant.delayTicks) return;
      setState(ant, "entering");
      if (backFromTop(ant, place, TRAPJAW.entrySeconds)) setState(ant, "floating");
      return;
    case "entering":
      if (backFromTop(ant, place, TRAPJAW.entrySeconds)) setState(ant, "floating");
      return;
    case "floating":
      ant.x = place.x;
      ant.y = place.y;
      return;
    case "cocking":
      ant.x = place.x;
      ant.y = place.y;
      if (ant.stateTicks < ticksOf(TRAPJAW.cockSeconds)) return;
      ant.fromX = ant.x;
      ant.fromY = ant.y;
      ({ x: ant.toX, y: ant.toY } = landingNear(state));
      setState(ant, "jumping");
      events.push({ type: "jaw-dash", x: ant.x, y: ant.y });
      return;
    case "jumping":
      if (jump(ant)) setState(ant, "bracing");
      return;
    case "bracing":
      if (ant.stateTicks < ticksOf(TRAPJAW.braceSeconds)) return;
      setState(ant, "snapping");
      events.push({ type: "jaw-snap", x: ant.x, y: ant.y });
      return;
    case "snapping":
      if (ant.stateTicks < ticksOf(TRAPJAW.shockSeconds)) return;
      setState(ant, "resting");
      return;
    case "resting":
      if (ant.stateTicks < ticksOf(TRAPJAW.restSeconds)) return;
      ant.fromX = ant.x;
      ant.fromY = ant.y;
      setState(ant, "returning");
      return;
    case "returning":
      ant.toX = place.x;
      ant.toY = place.y;
      if (jump(ant)) setState(ant, "floating");
      return;
  }
}

/** The first snap of the trap-jaw ants comes after a time. */
export function firstTrapjawAttack(): Countdown {
  return { ticks: ticksOf(TRAPJAW.firstAttackSeconds) };
}

/**
 * The trap-jaw ants snap one after the other. When it is time, a floating one opens its jaws, if not too many attack
 * now. It is the one nearest over Seven. `free` are the trap-jaw ants that are not wrapped.
 */
export function startTrapjawAttacks(
  state: GameState,
  free: Trapjaw[],
  _group: TrapjawGroup,
  events: SimEvent[],
): void {
  if (state.over !== null) return;
  const attack = state.attacks.trapjaw;
  attack.ticks -= 1;
  if (attack.ticks > 0) return;
  const busy = free.filter(isSnapping).length;
  let nearest: Trapjaw | undefined;
  let nearestSide = Infinity;
  for (const ant of free) {
    const side = Math.abs(ant.x - state.player.x);
    if (ant.state === "floating" && side < nearestSide) {
      nearest = ant;
      nearestSide = side;
    }
  }
  if (nearest === undefined || busy >= TRAPJAW.mostAttacking) {
    attack.ticks = ticksOf(RETRY_SECONDS);
    return;
  }
  setState(nearest, "cocking");
  events.push({ type: "jaw-open", x: nearest.x, y: nearest.y });
  attack.ticks = ticksOf(TRAPJAW.attackEverySeconds);
}
