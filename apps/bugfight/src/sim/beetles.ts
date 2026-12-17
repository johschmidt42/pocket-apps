import { BEETLE, type BeetleGroup } from "../content/enemies.ts";
import { DANDELION } from "../content/weapons.ts";
import {
  ABOVE_FIELD,
  aimAt,
  nextInRow,
  rowX,
  setState,
  ticksOf,
  type Point,
  type RowAttack,
} from "./enemy-helpers.ts";
import type { HitBy } from "./enemy-kinds.ts";
import type { SimEvent } from "./events.ts";
import { TICK_SECONDS } from "./field.ts";
import type { Beetle, Enemy, GameState } from "./state.ts";
import { aimPointOf } from "./target.ts";

/** Adds the rhinoceros beetles of a wave to the list. They wait over the field and come one after the other. */
export function addBeetles(group: BeetleGroup, enemies: Enemy[]): void {
  for (let slot = 0; slot < group.count; slot++) {
    const x = slotX(group, slot);
    enemies.push({
      kind: "beetle",
      id: enemies.length + 1,
      x,
      y: ABOVE_FIELD,
      prevX: x,
      prevY: ABOVE_FIELD,
      hitPoints: BEETLE.hitPoints,
      armor: BEETLE.plates * BEETLE.plateArmor,
      thrusts: 0,
      state: "waiting",
      stateTicks: 0,
      slot,
      targetX: x,
      targetY: 0,
      // Its horn points down, to the field.
      aimX: 0,
      aimY: -1,
      delayTicks: ticksOf(slot * BEETLE.entryGapSeconds),
      gasTicks: 0,
    });
  }
}

/** The middle of the place of a beetle in its row. The row shares a part of the width of the field. */
function slotX(group: BeetleGroup, slot: number): number {
  return rowX(group.count, BEETLE.rowWidth, slot);
}

/** The place of a beetle at a tick. It floats slowly around its place, heavy as it is. */
export function rowPlaceOf(group: BeetleGroup, beetle: Beetle, tick: number): Point {
  const time = tick * TICK_SECONDS;
  return {
    x: slotX(group, beetle.slot) + Math.sin(time * 0.6 + beetle.id) * BEETLE.floatX,
    y: group.top + Math.sin(time * 1.2 + beetle.id) * 8,
  };
}

/** The number of plates of armor that the beetle has left. */
export function platesOf(beetle: Beetle): number {
  return Math.ceil(beetle.armor / BEETLE.plateArmor);
}

/**
 * A weapon or a burst hits a beetle. While it has armor, the armor takes the damage, and a plate breaks off
 * when its part of the armor is gone. Returns true if the armor took the hit: then the body is not hurt.
 */
export function breakArmor(beetle: Beetle, damage: number, events: SimEvent[]): boolean {
  if (beetle.armor <= 0) return false;
  const before = platesOf(beetle);
  beetle.armor = Math.max(beetle.armor - damage, 0);
  events.push({ type: "enemy-hit", id: beetle.id, kind: beetle.kind });
  if (platesOf(beetle) < before) {
    events.push({ type: "armor-broke", id: beetle.id, x: beetle.x, y: beetle.y });
  }
  return true;
}

/** True while the beetle has armor. The gas cannot crack a shell: it hurts only a beetle without armor. */
export function hasPlates(beetle: Beetle): boolean {
  return beetle.armor > 0;
}

/**
 * The damage of a weapon on a beetle. Its plates take most of a soft seed of the "Pusteblume". The armor takes the
 * other hits in `breakArmor()`.
 */
export function beetleDamage(beetle: Beetle, by: HitBy, damage: number): number {
  return by === "fluff" && hasPlates(beetle) ? damage * DANDELION.plateShare : damage;
}

/** The first attack of the beetles: the beetle at the left attacks after a time. */
export function firstBeetleAttack(): RowAttack {
  return { ticks: ticksOf(BEETLE.firstAttackSeconds), slot: 0 };
}

/** Without its armor, the beetle is angry: it rams and climbs faster. */
function speedOf(beetle: Beetle, speed: number): number {
  return (hasPlates(beetle) ? speed : speed * BEETLE.angrySpeedUp) * TICK_SECONDS;
}

/** Moves the beetle one step to a point. Returns true when it is there. */
function moveTo(beetle: Beetle, point: Point, step: number): boolean {
  const dx = point.x - beetle.x;
  const dy = point.y - beetle.y;
  const distance = Math.hypot(dx, dy);
  if (distance <= step) {
    beetle.x = point.x;
    beetle.y = point.y;
    return true;
  }
  beetle.x += (dx / distance) * step;
  beetle.y += (dy / distance) * step;
  return false;
}

/** Moves one beetle for one tick. */
export function moveBeetle(state: GameState, beetle: Beetle, group: BeetleGroup): void {
  const place = rowPlaceOf(group, beetle, state.tick);
  switch (beetle.state) {
    case "waiting":
      if (beetle.stateTicks < beetle.delayTicks) return;
      setState(beetle, "entering");
      return;
    case "entering": {
      // From the top edge down to its place: fast at first, slow at the end.
      const entryTicks = ticksOf(BEETLE.entrySeconds);
      const rest = 1 - Math.min(beetle.stateTicks / entryTicks, 1);
      beetle.x = place.x;
      beetle.y = ABOVE_FIELD + (place.y - ABOVE_FIELD) * (1 - rest * rest);
      if (beetle.stateTicks >= entryTicks) setState(beetle, "hovering");
      return;
    }
    case "hovering":
      // It floats at its place and keeps its horn on Seven.
      beetle.x = place.x;
      beetle.y = place.y;
      aimAt(beetle, aimPointOf(state, beetle));
      return;
    case "warning": {
      // It holds still, lowers its horn and blinks. Its target is fixed. An angry beetle blinks only shortly.
      const warn = hasPlates(beetle) ? BEETLE.warnSeconds : BEETLE.thrustWarnSeconds;
      if (beetle.stateTicks >= ticksOf(warn)) setState(beetle, "ramming");
      return;
    }
    case "ramming": {
      const target = { x: beetle.targetX, y: beetle.targetY };
      // A heavy ram, or a fast thrust in rage.
      const step = hasPlates(beetle)
        ? speedOf(beetle, BEETLE.ramSpeed)
        : BEETLE.thrustSpeed * TICK_SECONDS;
      if (!moveTo(beetle, target, step)) return;
      beetle.thrusts -= 1;
      // An angry beetle thrusts again at once, at the new place of Seven.
      if (beetle.thrusts > 0 && state.over === null) {
        setState(beetle, "warning");
        aimThrust(state, beetle);
      } else {
        setState(beetle, "stuck");
      }
      return;
    }
    case "stuck": {
      const stuck = hasPlates(beetle) ? BEETLE.stuckSeconds : BEETLE.angryStuckSeconds;
      if (beetle.stateTicks >= ticksOf(stuck)) setState(beetle, "climbing");
      return;
    }
    case "climbing":
      // It flies back up, with its horn still on Seven.
      aimAt(beetle, aimPointOf(state, beetle));
      if (moveTo(beetle, place, speedOf(beetle, BEETLE.climbSpeed))) setState(beetle, "hovering");
      return;
  }
}

/**
 * The beetles attack one after the other, in the order of the row. When it is time, the next beetle at its
 * place takes the place of Seven as its target. A beetle that is not at its place lets the next one go. `free` are
 * the beetles that are not wrapped.
 */
export function startBeetleAttacks(state: GameState, free: Beetle[], group: BeetleGroup): void {
  if (state.over !== null) return;
  const ready = nextInRow(state.attacks.beetle, group.count, BEETLE.attackEverySeconds, (slot) =>
    free.find((beetle) => beetle.slot === slot && beetle.state === "hovering"),
  );
  if (ready === undefined) return;
  setState(ready, "warning");
  if (hasPlates(ready)) {
    // One heavy ram, all the way to the place of Seven (or of the bark doll).
    const target = aimPointOf(state, ready);
    ready.thrusts = 1;
    ready.targetX = target.x;
    ready.targetY = target.y;
    aimAt(ready, target);
  } else {
    // In rage: a burst of short, fast thrusts.
    ready.thrusts = BEETLE.angryThrusts;
    aimThrust(state, ready);
  }
}

/** Aims a short thrust of an angry beetle at Seven (or the bark doll): at most `thrustReach` far, in its direction. */
function aimThrust(state: GameState, beetle: Beetle): void {
  const target = aimPointOf(state, beetle);
  aimAt(beetle, target);
  const reach = Math.min(Math.hypot(target.x - beetle.x, target.y - beetle.y), BEETLE.thrustReach);
  beetle.targetX = beetle.x + beetle.aimX * reach;
  beetle.targetY = beetle.y + beetle.aimY * reach;
}
