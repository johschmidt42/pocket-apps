import type { GameState } from "./state.ts";

/**
 * The damage of a hit on a thing that is no enemy (a bale, a clod, a drop of wax, a water nut), after the toughness of the
 * round: the things of a chapter get weaker or tougher with its enemies. `hurt()` in `hits.ts` does it for the enemies.
 */
export function onThing(state: GameState, damage: number): number {
  return damage / state.round.toughness;
}
