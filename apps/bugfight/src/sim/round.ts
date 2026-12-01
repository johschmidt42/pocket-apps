import { createEnemies } from "./enemies.ts";
import { firstAttacks } from "./enemy-kinds.ts";
import type { GameState } from "./state.ts";

/**
 * The pause between two waves of a round: it counts down. At its end, the next wave comes: its enemies wait out of
 * the field, with new ids, and the attacks of the kinds start again from their first delay. The pollen, the shots, the
 * level and the spots of Seven stay. A game that is over gets no next wave.
 */
export function nextWave(state: GameState): void {
  const { round } = state;
  if (round.breakTicks === 0 || state.over !== null) return;
  round.breakTicks -= 1;
  if (round.breakTicks > 0) return;
  const wave = round.next.shift();
  if (wave === undefined) return;
  state.wave = wave;
  state.enemies = createEnemies(wave, state.nextId);
  state.nextId += state.enemies.length;
  state.attacks = firstAttacks();
  round.number += 1;
  round.startTick = state.tick;
}
