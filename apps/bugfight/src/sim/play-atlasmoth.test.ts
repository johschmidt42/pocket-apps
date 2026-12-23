import { describe, expect, test, vi } from "vitest";
import { BOSS_WAVES } from "../content/waves.ts";
import { createBot } from "./bot.ts";
import { NO_INPUT } from "./input.ts";
import { play, winsEnough, toughnessOf } from "./play-testing.ts";

// Whole games: one takes about 0.5 s here, and up to ten times as long on the CI.
vi.setConfig({ testTimeout: 60_000 });

/**
 * What a player has at the start of chapter 6: the gear at the end of chapter 5. The fire power 6, the third steps of the
 * piercing stone, of the chili, of the double barrel, the second step of the fan and of the
 * magazine, and the little firefly. In the balance test of 2026-12-21, the bot won all games, in 75 to 80 seconds.
 */
const GUN = {
  level: 6,
  barrel: "double",
  barrelStep: 3,
  core: "pierce",
  coreStep: 3,
  coat: "chili",
  coatStep: 3,
  firefly: true,
  top: "fan",
  topStep: 2,
  upgrades: { strength: 5, magazine: 2, charges: 0 },
} as const;

describe("whole games against the Atlas Moth", () => {
  test("a player with the gear of the start of chapter 6 wins in about 60 to 110 seconds", () => {
    const games = [1, 2, 3].map(
      (seed) => () =>
        play(seed, createBot(), 200, "seeds", BOSS_WAVES.atlasmoth, GUN, toughnessOf("chapter6")),
    );
    const won = winsEnough(games, 2, (game) => {
      const { state, seconds } = game();
      return state.over === "won" && seconds > 60 && seconds < 110;
    });
    expect(won).toBe(true);
  });

  test("a player who does nothing dies", () => {
    const { state } = play(1, () => NO_INPUT, 120, "seeds", BOSS_WAVES.atlasmoth);
    expect(state.over).toBe("lost");
  });
});
