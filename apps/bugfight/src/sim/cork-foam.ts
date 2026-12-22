import { CHAMPAGNE_CORK } from "../content/weapons.ts";
import { clearShots } from "./blast-circle.ts";
import { ticksOf } from "./enemy-helpers.ts";
import { isReachable } from "./enemy-kinds.ts";
import type { SimEvent } from "./events.ts";
import { damageOf, hurt, touchesTarget } from "./hits.ts";
import type { CorkFoam, GameState } from "./state.ts";

/**
 * The trail of foam: the last step of the champagne cork (the user, 2026-12-22). Each bounce of the cork leaves a cloud
 * of foam for a short time. The foam swallows the enemy shots in it and hurts the enemies in it, in bites.
 */

export const FOAM_TICKS = ticksOf(CHAMPAGNE_CORK.trail.seconds);
const BITE_TICKS = ticksOf(CHAMPAGNE_CORK.trail.biteSeconds);

/** The cork bounced here: a cloud of foam stays. */
export function leaveFoam(
  state: GameState,
  foam: Pick<CorkFoam, "x" | "y" | "size" | "power">,
): void {
  state.corkFoams.push({ x: foam.x, y: foam.y, size: foam.size, power: foam.power, age: 0 });
}

/** The clouds of foam for one tick. An enemy in several clouds takes one bite, not one from each. */
export function moveFoam(state: GameState, events: SimEvent[]): void {
  if (state.corkFoams.length === 0) return;
  const { radius, biteDamage } = CHAMPAGNE_CORK.trail;
  for (const foam of state.corkFoams) {
    foam.age += 1;
    clearShots(state, { x: foam.x, y: foam.y, radius: radius * foam.size });
  }
  state.corkFoams = state.corkFoams.filter(({ age }) => age < FOAM_TICKS);
  if (state.tick % BITE_TICKS !== 0) return;
  let kept = 0;
  for (const enemy of state.enemies) {
    const foam = isReachable(enemy)
      ? state.corkFoams.find(({ x, y, size }) => touchesTarget(enemy, x, y, radius * size))
      : undefined;
    if (
      foam !== undefined &&
      hurt(state, enemy, damageOf(enemy, "blast", biteDamage * foam.power), events)
    )
      continue;
    state.enemies[kept] = enemy;
    kept += 1;
  }
  state.enemies.length = kept;
}
