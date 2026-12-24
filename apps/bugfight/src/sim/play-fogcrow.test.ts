import { describe, expect, test, vi } from "vitest";
import { BOSS_WAVES } from "../content/waves.ts";
import { createBot } from "./bot.ts";
import { NO_INPUT } from "./input.ts";
import { play, toughnessOf, winsEnough } from "./play-testing.ts";

// Whole games: one takes about 0.5 s here, and up to ten times as long on the CI.
vi.setConfig({ testTimeout: 400_000 });

/**
 * What a player has at the start of chapter 9: about the gear at the end of chapter 7. In the balance test of 2026-12-23,
 * the bot won all of 8 games, in 78 to 113 seconds, and lost 0 to 3 of its 7 spots.
 */
const GUN = {
  level: 9,
  barrel: "double",
  barrelStep: 3,
  core: "pierce",
  coreStep: 3,
  coat: "chili",
  coatStep: 3,
  drum: "refill",
  drumStep: 3,
  firefly: true,
  top: "fan",
  topStep: 3,
  upgrades: { strength: 8, magazine: 5, charges: 0 },
} as const;

describe("whole games against the Fog Crow", () => {
  test("a player with the gear of the start of chapter 9 wins in about 60 to 130 seconds", () => {
    const games = [1, 2, 3].map(
      (seed) => () =>
        play(seed, createBot(), 200, "seeds", BOSS_WAVES.fogcrow, GUN, toughnessOf("chapter9")),
    );
    const won = winsEnough(games, 2, (game) => {
      const { state, seconds } = game();
      return state.over === "won" && seconds > 60 && seconds < 130;
    });
    expect(won).toBe(true);
  });

  test("a player who does nothing dies", () => {
    const { state } = play(1, () => NO_INPUT, 120, "seeds", BOSS_WAVES.fogcrow);
    expect(state.over).toBe("lost");
  });
});
