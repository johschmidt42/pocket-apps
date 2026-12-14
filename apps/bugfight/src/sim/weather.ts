import { antQueenAlarm } from "./antqueen.ts";
import { bigCaterpillarStorm } from "./bigcaterpillar.ts";
import { cloudsOf, rainSoundOf } from "./rain.ts";
import { stagDusk } from "./stagbeetle.ts";
import { stormClouds } from "./storm.ts";
import type { AntQueen, BigCaterpillar, GameState, StagBeetle, WaspQueen } from "./state.ts";
import { giantMosquitoOf, pondGloom } from "./giantmosquito.ts";
import { hallGloom } from "./waspqueen.ts";

/**
 * The weather of a game now: the shower of rain (`sim/rain.ts`), the storm of the fight with the big caterpillar
 * (`bigCaterpillarStorm()`), the alarm of the nest in the fight with the queen of the ants (`antQueenAlarm()`), the dusk
 * of the fight with the stag beetle (`stagDusk()`), the hall of the wasp queen (`hallGloom()`), the pond of the giant
 * mosquito (`pondGloom()`), or the thunderstorm of the pond (`stormClouds()`). The view and the sounds follow it. In all
 * other games, the sun shines.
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
};

export function weatherOf(state: GameState): Weather {
  const boss = state.enemies.find(
    (enemy): enemy is BigCaterpillar => enemy.kind === "bigcaterpillar",
  );
  if (boss !== undefined) {
    const { clouds, drizzle } = bigCaterpillarStorm(state, boss);
    return { clouds, rain: drizzle, patter: 0, drizzle };
  }
  const queen = state.enemies.find((enemy): enemy is AntQueen => enemy.kind === "antqueen");
  if (queen !== undefined) {
    return { clouds: antQueenAlarm(state, queen).gloom, rain: 0, patter: 0, drizzle: 0 };
  }
  const stag = state.enemies.find((enemy): enemy is StagBeetle => enemy.kind === "stagbeetle");
  if (stag !== undefined) {
    return { clouds: stagDusk(stag), rain: 0, patter: 0, drizzle: 0 };
  }
  const wasp = state.enemies.find((enemy): enemy is WaspQueen => enemy.kind === "waspqueen");
  if (wasp !== undefined) return { clouds: hallGloom(wasp), rain: 0, patter: 0, drizzle: 0 };
  const mosquito = giantMosquitoOf(state);
  if (mosquito !== undefined)
    return { clouds: pondGloom(mosquito), rain: 0, patter: 0, drizzle: 0 };
  if (state.wave.storm !== undefined) {
    const storm = stormClouds(state);
    return { clouds: storm * 0.85, rain: storm * 0.8, patter: 0, drizzle: storm };
  }
  const rain = rainSoundOf(state);
  return { clouds: cloudsOf(state), rain, patter: rain, drizzle: 0 };
}
