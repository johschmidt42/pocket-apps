import { antQueenAlarm } from "./antqueen.ts";
import { bigCaterpillarStorm } from "./bigcaterpillar.ts";
import { cloudsOf, rainSoundOf } from "./rain.ts";
import type { AntQueen, BigCaterpillar, GameState } from "./state.ts";

/**
 * The weather of a game now: the shower of rain (`sim/rain.ts`), the storm of the fight with the big caterpillar
 * (`bigCaterpillarStorm()`), or the alarm of the nest in the fight with the queen of the ants (`antQueenAlarm()`). The
 * view and the sounds follow it. In all other games, the sun shines.
 */
export type Weather = {
  /** From 0 (sun) to 1 (the dark of the shower of rain). The storm of a boss can be darker than 1. */
  clouds: number;
  /** The sound of the rain, from 0 to 1. */
  rain: number;
  /** The patter of the drops of a shower of rain near Seven, from 0 to 1. The drizzle of a storm has none. */
  patter: number;
  /** The drizzle in the background, from 0 to 1. It is only a picture. */
  drizzle: number;
  /** The red light of the alarm of the nest of the queen, from 0 to 1. It pulses. */
  alarm: number;
};

export function weatherOf(state: GameState): Weather {
  const boss = state.enemies.find(
    (enemy): enemy is BigCaterpillar => enemy.kind === "bigcaterpillar",
  );
  if (boss !== undefined) {
    const { clouds, drizzle } = bigCaterpillarStorm(state, boss);
    return { clouds, rain: drizzle, patter: 0, drizzle, alarm: 0 };
  }
  const queen = state.enemies.find((enemy): enemy is AntQueen => enemy.kind === "antqueen");
  if (queen !== undefined) {
    const { gloom, alarm } = antQueenAlarm(state, queen);
    return { clouds: gloom, rain: 0, patter: 0, drizzle: 0, alarm };
  }
  const rain = rainSoundOf(state);
  return { clouds: cloudsOf(state), rain, patter: rain, drizzle: 0, alarm: 0 };
}
