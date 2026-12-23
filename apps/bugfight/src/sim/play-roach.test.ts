import { describe, expect, test, vi } from "vitest";
import { BOSS_WAVES } from "../content/waves.ts";
import { createBot } from "./bot.ts";
import { NO_INPUT } from "./input.ts";
import { play, winsEnough, toughnessOf } from "./play-testing.ts";

// Whole games: one takes about 0.7 s here, and up to ten times as long on the CI.
vi.setConfig({ testTimeout: 60_000 });

const GUN = { level: 6, core: "pierce", coreStep: 3, coat: "chili", coatStep: 3 } as const;

describe("whole games against the Cockroach King", () => {
  test("a player with the parts of chapter 5 wins in about 75 to 105 seconds", () => {
    const games = [1, 2].map(
      (seed) => () =>
        play(
          seed,
          createBot(),
          200,
          "seeds",
          BOSS_WAVES.roachking,
          { ...GUN, barrel: "double" },
          toughnessOf("chapter5"),
        ),
    );
    const won = winsEnough(games, 2, (game) => {
      const { state, seconds } = game();
      return state.over === "won" && seconds > 60 && seconds < 125;
    });
    expect(won).toBe(true);
  });

  test("a player who does nothing dies", () => {
    const { state } = play(1, () => NO_INPUT, 90, "seeds", BOSS_WAVES.roachking);
    expect(state.over).toBe("lost");
  });
});
