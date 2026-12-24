import { describe, expect, test, vi } from "vitest";
import { BOSS_WAVES } from "../content/waves.ts";
import { createBot } from "./bot.ts";
import { NO_INPUT } from "./input.ts";
import { play, toughnessOf } from "./play-testing.ts";

// Whole games: one takes about 1.5 s here, and up to ten times as long on the CI.
vi.setConfig({ testTimeout: 400_000 });

/** What a player has in the middle of chapter 8: the gear at the end of chapter 7. */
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
  spots: 7,
  upgrades: { strength: 8, magazine: 5, charges: 0 },
} as const;

describe("whole games against the Count", () => {
  test.each([1, 2])(
    "a player with the gear of chapter 8 wins in 60 to 130 seconds (%i)",
    (seed) => {
      const { state, seconds } = play(
        seed,
        createBot(),
        260,
        "seeds",
        BOSS_WAVES.count,
        GUN,
        toughnessOf("chapter8"),
      );
      expect(state.over).toBe("won");
      expect(seconds).toBeGreaterThan(60);
      expect(seconds).toBeLessThan(130);
    },
  );

  test("a player who does nothing dies", () => {
    const { state } = play(1, () => NO_INPUT, 120, "seeds", BOSS_WAVES.count);
    expect(state.over).toBe("lost");
  });
});
