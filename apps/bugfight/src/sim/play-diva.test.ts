import { describe, expect, test, vi } from "vitest";
import { BOSS_WAVES } from "../content/waves.ts";
import { createBot } from "./bot.ts";
import { NO_INPUT } from "./input.ts";
import { play, toughnessOf } from "./play-testing.ts";

// Whole games: one takes about 0.5 s here, and up to ten times as long on the CI.
vi.setConfig({ testTimeout: 60_000 });

/** What a player has at the start of chapter 7: the gear at the end of chapter 6, and the first step of the drum. */
const GUN = {
  level: 7,
  barrel: "double",
  barrelStep: 3,
  core: "pierce",
  coreStep: 3,
  coat: "chili",
  coatStep: 3,
  drum: "refill",
  drumStep: 1,
  firefly: true,
  top: "fan",
  topStep: 3,
  spots: 7,
  upgrades: { strength: 6, magazine: 5, charges: 0 },
} as const;

describe("whole games against the Diva", () => {
  // Each game is its own test: the bot looks far ahead here, and two games in one test were too slow for the CI.
  test.each([1, 2])(
    "a player with the gear of chapter 7 wins in 60 to 110 seconds (%i)",
    (seed) => {
      const { state, seconds } = play(
        seed,
        createBot(),
        200,
        "seeds",
        BOSS_WAVES.diva,
        GUN,
        toughnessOf("chapter7"),
      );
      expect(state.over).toBe("won");
      expect(seconds).toBeGreaterThan(60);
      expect(seconds).toBeLessThan(110);
    },
  );

  test("a player who does nothing dies", () => {
    const { state } = play(1, () => NO_INPUT, 120, "seeds", BOSS_WAVES.diva);
    expect(state.over).toBe("lost");
  });
});
