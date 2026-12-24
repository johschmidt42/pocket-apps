import { describe, expect, test, vi } from "vitest";
import { BOSS_WAVES } from "../content/waves.ts";
import { createBot } from "./bot.ts";
import { NO_INPUT } from "./input.ts";
import { play, winsEnough, toughnessOf } from "./play-testing.ts";

// Whole games: one takes about 1 s here, and up to ten times as long on the CI.
vi.setConfig({ testTimeout: 400_000 });

/** The gear of a player at the start of chapter 8: all third steps, the magazine 5 and the little firefly. In the
 * balance test of 2026-12-23, the bot won all six games, in 99 to 110 seconds, and lost 1 to 4 of its 7 spots. */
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

describe("whole games against the Blind Watchman", () => {
  test("a player with the gear of the start of chapter 8 wins in about 75 to 125 seconds", () => {
    const games = [1, 2, 3].map(
      (seed) => () =>
        play(seed, createBot(), 200, "seeds", BOSS_WAVES.watchman, GUN, toughnessOf("chapter8")),
    );
    const won = winsEnough(games, 2, (game) => {
      const { state, seconds } = game();
      return state.over === "won" && seconds > 75 && seconds < 125;
    });
    expect(won).toBe(true);
  });

  test("a player who does nothing dies: silence is no free safety", () => {
    const { state } = play(1, () => NO_INPUT, 160, "seeds", BOSS_WAVES.watchman);
    expect(state.over).toBe("lost");
  });
});
