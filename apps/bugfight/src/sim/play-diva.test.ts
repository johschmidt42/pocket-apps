import { describe, expect, test, vi } from "vitest";
import { BOSS_WAVES } from "../content/waves.ts";
import { createBot } from "./bot.ts";
import { NO_INPUT } from "./input.ts";
import { play, winsEnough } from "./play-testing.ts";

// Whole games: one takes about 0.5 s here, and up to ten times as long on the CI.
vi.setConfig({ testTimeout: 60_000 });

/** What a player has at the start of chapter 7: the gear at the end of chapter 6. */
const GUN = {
  level: 7,
  barrel: "double",
  barrelStep: 3,
  core: "pierce",
  coreStep: 3,
  coat: "chili",
  coatStep: 3,
  drum: "refill",
  drumStep: 3,
  top: "fan",
  topStep: 3,
  spots: 7,
  upgrades: { strength: 6, magazine: 5, charges: 0 },
} as const;

describe("whole games against the Diva", () => {
  test("a player with the gear of the start of chapter 7 wins in about 60 to 110 seconds", () => {
    const games = [1, 2, 3].map(
      (seed) => () => play(seed, createBot(), 200, "seeds", BOSS_WAVES.diva, GUN),
    );
    const won = winsEnough(games, 2, (game) => {
      const { state, seconds } = game();
      return state.over === "won" && seconds > 60 && seconds < 110;
    });
    expect(won).toBe(true);
  });

  test("a player who does nothing dies", () => {
    const { state } = play(1, () => NO_INPUT, 120, "seeds", BOSS_WAVES.diva);
    expect(state.over).toBe("lost");
  });
});
