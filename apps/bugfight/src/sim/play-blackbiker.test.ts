import { describe, expect, test, vi } from "vitest";
import { BOSS_WAVES } from "../content/waves.ts";
import { createBot } from "./bot.ts";
import { NO_INPUT } from "./input.ts";
import { play, winsEnough, toughnessOf } from "./play-testing.ts";

// Whole games: one takes about 1 s here, and up to ten times as long on the CI.
vi.setConfig({ testTimeout: 60_000 });

/**
 * What a player has after the first workshop of chapter 7: the fire power 7, the magazine 5, the third steps of the ways,
 * the second step of the drum and the little firefly. In the balance test of 2026-12-22, the bot won all six games, in 85 to 105 seconds.
 */
const GUN = {
  level: 7,
  barrel: "double",
  barrelStep: 3,
  core: "pierce",
  coreStep: 3,
  coat: "chili",
  coatStep: 3,
  drum: "refill",
  drumStep: 2,
  firefly: true,
  top: "fan",
  topStep: 3,
  upgrades: { strength: 6, magazine: 5, charges: 0 },
} as const;

describe("whole games against the Black Biker", () => {
  test("a player with the gear of the start of chapter 7 wins in about 60 to 110 seconds", () => {
    const games = [1, 2, 3].map(
      (seed) => () =>
        play(seed, createBot(), 200, "seeds", BOSS_WAVES.blackbiker, GUN, toughnessOf("chapter7")),
    );
    const won = winsEnough(games, 2, (game) => {
      const { state, seconds } = game();
      return state.over === "won" && seconds > 60 && seconds < 110;
    });
    expect(won).toBe(true);
  });

  test("a player who does nothing dies", () => {
    const { state } = play(1, () => NO_INPUT, 120, "seeds", BOSS_WAVES.blackbiker);
    expect(state.over).toBe("lost");
  });
});
