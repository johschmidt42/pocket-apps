import { createEnemies } from "./enemies.ts";
import { firstAttacks } from "./enemy-kinds.ts";
import { WAVE_BREAK_SECONDS } from "../content/tuning.ts";
import { ticksOf } from "./enemy-helpers.ts";
import type { GameState } from "./state.ts";

/** The big words of a new wave show this long after its start. */
const BANNER_SECONDS = 1.6;

/** The number of a wave for the displays, and if the big words of the wave show now. */
export type WaveBanner = { number: number; count: number; banner: boolean };

/**
 * The wave for the displays. In a round of more waves, the big words "Wave 2 / 5" show in the second part of the pause
 * (with the number of the next wave: first Seven cheers) and at the start of each wave, also of the first one.
 */
export function waveBanner(state: GameState): WaveBanner {
  const { number, count, breakTicks, startTick } = state.round;
  const pause = breakTicks > 0 && breakTicks < ticksOf(WAVE_BREAK_SECONDS) * 0.6;
  const started = state.tick - startTick < ticksOf(BANNER_SECONDS);
  return {
    number: pause ? number + 1 : number,
    count,
    banner: count > 1 && state.over === null && (pause || started),
  };
}

/**
 * The pause between two waves of a round: it counts down. At its end, the next wave comes: its enemies wait out of
 * the field, with new ids, and the attacks of the kinds start again from their first delay. The chains of the
 * processionary caterpillars of the old wave go. The pollen, the shots, the level and the spots of Seven stay. A game
 * that is over gets no next wave.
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
  // The chains of the processionary caterpillars belong to their wave: a new chain starts new.
  state.chains = [];
  state.nextId += state.enemies.length;
  state.attacks = firstAttacks();
  round.number += 1;
  round.startTick = state.tick;
}
