import { ANT_LION } from "../content/weapons.ts";
import { isBoss } from "./boss.ts";
import { cocoonOf } from "./cocoons.ts";
import { ticksOf } from "./enemy-helpers.ts";
import { isReachable } from "./enemy-kinds.ts";
import type { SimEvent } from "./events.ts";
import { TICK_SECONDS } from "./field.ts";
import { damageOf, hurt, targetRadiusOf } from "./hits.ts";
import type { Enemy, Funnel, GameState, SpecialBurst } from "./state.ts";

// PROTOTYPE (2026-12-21): the funnel of the ant lion, a special weapon (`ANT_LION` in `content/weapons.ts`). Each enemy
// that comes near it slips in: it is held as in silk (a cocoon with `sand`), slides to the middle and takes damage there.
// When the funnel closes, the enemy glides back to its path (`settleShare()` in `sim/cocoons.ts`). A boss does not slip
// in: near the middle, it takes the damage.

export const FUNNEL_TICKS = ticksOf(ANT_LION.staySeconds);
/** The funnel hurts its enemies in steps of this time: one hit at each step, not one in each tick. */
const BITE_TICKS = ticksOf(0.25);
const SETTLE_TICKS = ticksOf(0.5);

/** The clump of sand lands: a funnel opens at the place of its burst. */
export function openFunnel(state: GameState, { x, y, size, power }: SpecialBurst): void {
  state.funnels.push({ x, y, age: 0, size, power });
}

/** The enemy slips into the funnel: it is held until the funnel closes. Silk on it stays silk. */
function hold(state: GameState, enemy: Enemy, ticks: number): void {
  const cocoon = cocoonOf(state, enemy.id);
  if (cocoon === undefined) {
    state.cocoons.push({ id: enemy.id, wrapTicks: ticks, settleTicks: SETTLE_TICKS, sand: true });
    return;
  }
  cocoon.wrapTicks = Math.max(cocoon.wrapTicks, ticks);
}

/** True if the funnel pulls this enemy in. */
function pulls(funnel: Funnel, enemy: Enemy): boolean {
  const distance = Math.hypot(enemy.x - funnel.x, enemy.y - funnel.y);
  return distance < ANT_LION.pullRadius * funnel.size;
}

/** The funnels for one tick: they pull the enemies near them in, hurt them, and close at the end of their time. */
export function moveFunnels(state: GameState, events: SimEvent[]): void {
  if (state.funnels.length === 0) return;
  for (const funnel of state.funnels) {
    funnel.age += 1;
    const left = FUNNEL_TICKS - funnel.age;
    const bites = funnel.age % BITE_TICKS === 0;
    const bite = ANT_LION.damagePerSecond * funnel.power * BITE_TICKS * TICK_SECONDS;
    let kept = 0;
    for (const enemy of state.enemies) {
      if (isReachable(enemy) && left > 0 && bitten(state, funnel, enemy, left, bites, bite, events))
        continue;
      state.enemies[kept] = enemy;
      kept += 1;
    }
    state.enemies.length = kept;
    if (left <= 0) events.push({ type: "funnel-closed", x: funnel.x, y: funnel.y });
  }
  state.funnels = state.funnels.filter((funnel) => funnel.age < FUNNEL_TICKS);
}

/** One enemy in one funnel for one tick. True if it died. */
function bitten(
  state: GameState,
  funnel: Funnel,
  enemy: Enemy,
  left: number,
  bites: boolean,
  bite: number,
  events: SimEvent[],
): boolean {
  const dx = funnel.x - enemy.x;
  const dy = funnel.y - enemy.y;
  const distance = Math.hypot(dx, dy);
  if (isBoss(enemy)) {
    const near = distance < ANT_LION.bossRadius * funnel.size + targetRadiusOf(enemy);
    return near && bites && hurt(state, enemy, damageOf(enemy, "blast", bite), events);
  }
  if (!pulls(funnel, enemy)) return false;
  hold(state, enemy, left);
  if (distance > ANT_LION.middle) {
    const slide = Math.min(ANT_LION.slideSpeed * TICK_SECONDS, distance - ANT_LION.middle);
    enemy.x += (dx / distance) * slide;
    enemy.y += (dy / distance) * slide;
  }
  return bites && hurt(state, enemy, damageOf(enemy, "blast", bite), events);
}
