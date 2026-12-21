import { FEEDING, swarmMembers } from "../content/feeding.ts";
import type { GameState } from "./state.ts";

// The pollen of "Feeding Time" (`feeding.ts`) that waits for later. Its own file: `pollen-budget.ts` needs it, and it needs
// nothing of the sim.

/**
 * The grains of the level that wait for later: the shower of the goal until the goal, and the part of the grains of
 * the kills whose swarms did not come yet. Without it, the first swarm would take all pollen of the level.
 */
export function feedingKept(state: GameState): number {
  const group = state.wave.feeding;
  if (group === undefined) return 0;
  const { feeding } = state;
  const released = feeding?.released ?? 0;
  const goal = feeding?.doneTicks == null ? FEEDING.pollen.goal : 0;
  const later = FEEDING.pollen.kills * (1 - released / Math.max(swarmMembers(group), 1));
  return goal + Math.round(later);
}
