import { describe, expect, test } from "vitest";
import { BIG_CATERPILLAR, RAIN } from "../content/enemies.ts";
import { BOSS_WAVES } from "../content/waves.ts";
import { TICKS_PER_SECOND } from "./field.ts";
import { createState } from "./state.ts";
import { runUntil } from "./testing.ts";
import { weatherOf } from "./weather.ts";

describe("the weather of a game", () => {
  test("the sun shines in a game with waves", () => {
    const state = createState(1);
    expect(weatherOf(state)).toEqual({ clouds: 0, rain: 0, patter: 0, drizzle: 0 });
  });

  test("a shower of rain has its clouds and its rain, but no drizzle in the background", () => {
    const state = createState(1, { rain: { seconds: 20 } });
    state.player.immortal = true;
    runUntil(state, () => state.tick >= RAIN.calmSeconds * TICKS_PER_SECOND);
    const weather = weatherOf(state);
    expect(weather.clouds).toBe(1);
    expect(weather.rain).toBe(1);
    expect(weather.patter).toBe(1);
    expect(weather.drizzle).toBe(0);
  });

  test("the fight with the big caterpillar has its storm: the sound of the rain follows the drizzle, without patter", () => {
    const state = createState(1, BOSS_WAVES.bigcaterpillar);
    state.player.immortal = true;
    runUntil(state, () => state.enemies.some((enemy) => enemy.state === "roaring"));
    expect(weatherOf(state)).toEqual({
      clouds: BIG_CATERPILLAR.storm.clouds[1],
      rain: BIG_CATERPILLAR.storm.drizzle[1],
      patter: 0,
      drizzle: BIG_CATERPILLAR.storm.drizzle[1],
    });
  });
});
