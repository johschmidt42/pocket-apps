import { BEETLE } from "../content/enemies.ts";
import type { Wave } from "../content/waves.ts";
import { ABOVE_FIELD, RETRY_SECONDS, setState, ticksOf, type Point } from "./enemy-helpers.ts";
import type { SimEvent } from "./events.ts";
import { FIELD, TICK_SECONDS } from "./field.ts";
import type { Beetle, Enemy, GameState } from "./state.ts";

/** Adds the rhinoceros beetles of a wave to the list. They wait over the field and come one after the other. */
export function addBeetles(wave: Wave, enemies: Enemy[]): void {
  for (let slot = 0; slot < wave.beetles; slot++) {
    const x = slotX(wave, slot);
    enemies.push({
      kind: "beetle",
      id: enemies.length + 1,
      x,
      y: ABOVE_FIELD,
      prevX: x,
      prevY: ABOVE_FIELD,
      hitPoints: BEETLE.hitPoints,
      armor: BEETLE.plates * BEETLE.plateArmor,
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
function slotX(wave: Wave, slot: number): number {
  return ((slot + 0.5) / wave.beetles - 0.5) * FIELD.width * BEETLE.rowWidth;
}

/** The place of a beetle at a tick. It floats slowly around its place, heavy as it is. */
export function rowPlaceOf(wave: Wave, beetle: Beetle, tick: number): Point {
  const time = tick * TICK_SECONDS;
  return {
    x: slotX(wave, beetle.slot) + Math.sin(time * 0.6 + beetle.id) * BEETLE.floatX,
    y: wave.beetleTop + Math.sin(time * 1.2 + beetle.id) * 8,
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
  events.push({ type: "enemy-hit", id: beetle.id });
  if (platesOf(beetle) < before) {
    events.push({ type: "armor-broke", id: beetle.id, x: beetle.x, y: beetle.y });
  }
  return true;
}

/** True while the beetle has armor. The gas cannot crack a shell: it hurts only a beetle without armor. */
export function hasArmor(beetle: Beetle): boolean {
  return beetle.armor > 0;
}

/** Without its armor, the beetle is angry: it rams and climbs faster. */
function speedOf(beetle: Beetle, speed: number): number {
  return (hasArmor(beetle) ? speed : speed * BEETLE.angrySpeedUp) * TICK_SECONDS;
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

/** Turns the horn of the beetle to a point. */
function aimAt(beetle: Beetle, point: Point): void {
  const dx = point.x - beetle.x;
  const dy = point.y - beetle.y;
  const length = Math.hypot(dx, dy);
  if (length < 1) return;
  beetle.aimX = dx / length;
  beetle.aimY = dy / length;
}

/** Moves one beetle for one tick. */
export function moveBeetle(state: GameState, beetle: Beetle): void {
  const place = rowPlaceOf(state.wave, beetle, state.tick);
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
      aimAt(beetle, state.player);
      return;
    case "warning":
      // It holds still, lowers its horn and blinks. Its target is fixed.
      if (beetle.stateTicks >= ticksOf(BEETLE.warnSeconds)) setState(beetle, "ramming");
      return;
    case "ramming": {
      const target = { x: beetle.targetX, y: beetle.targetY };
      if (moveTo(beetle, target, speedOf(beetle, BEETLE.ramSpeed))) setState(beetle, "stuck");
      return;
    }
    case "stuck":
      if (beetle.stateTicks >= ticksOf(BEETLE.stuckSeconds)) setState(beetle, "climbing");
      return;
    case "climbing":
      // It flies back up, with its horn still on Seven.
      aimAt(beetle, state.player);
      if (moveTo(beetle, place, speedOf(beetle, BEETLE.climbSpeed))) setState(beetle, "hovering");
      return;
  }
}

/**
 * The beetles attack one after the other, in the order of the row. When it is time, the next beetle at its
 * place takes the place of Seven as its target. A beetle that is not at its place lets the next one go.
 */
export function startBeetleAttacks(state: GameState): void {
  const { beetleAttack: attack, wave } = state;
  if (wave.beetles === 0 || state.over !== null) return;
  attack.ticks -= 1;
  if (attack.ticks > 0) return;
  for (let tried = 0; tried < wave.beetles; tried++) {
    const slot = (attack.slot + tried) % wave.beetles;
    const ready = state.enemies.find(
      (enemy): enemy is Beetle =>
        enemy.kind === "beetle" && enemy.slot === slot && enemy.state === "hovering",
    );
    if (ready === undefined) continue;
    setState(ready, "warning");
    ready.targetX = state.player.x;
    ready.targetY = state.player.y;
    aimAt(ready, state.player);
    attack.slot = (slot + 1) % wave.beetles;
    attack.ticks = ticksOf(BEETLE.attackEverySeconds);
    return;
  }
  // No beetle is ready: try again soon.
  attack.ticks = ticksOf(RETRY_SECONDS);
}
