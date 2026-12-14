import { EGG_CLUSTER } from "../content/flies.ts";
import { isReachable } from "./enemy-kinds.ts";
import type { SimEvent } from "./events.ts";
import { hurt, targetRadiusOf, touch } from "./hits.ts";
import type { GameState } from "./state.ts";

/**
 * The bursts of the egg clusters that Seven shot in the air (`egg-clusters.ts`): each one hurts all enemies near it after
 * a moment, not Seven. A cluster in the circle bursts too: its own burst comes a moment later.
 */
export function eggBurstHits(state: GameState, events: SimEvent[]): void {
  if (state.eggBursts.length === 0) return;
  for (const burst of state.eggBursts) burst.ticks -= 1;
  const now = state.eggBursts.filter((burst) => burst.ticks <= 0);
  state.eggBursts = state.eggBursts.filter((burst) => burst.ticks > 0);
  for (const burst of now) {
    events.push({ type: "egg-burst", x: burst.x, y: burst.y });
    state.enemies = state.enemies.filter((enemy) => {
      const reach = EGG_CLUSTER.burstRadius + targetRadiusOf(enemy);
      return !(
        isReachable(enemy) &&
        touch(burst.x, burst.y, enemy.x, enemy.y, reach) &&
        hurt(state, enemy, EGG_CLUSTER.burstDamage, events)
      );
    });
  }
}
