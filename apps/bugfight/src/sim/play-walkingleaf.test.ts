import { expect, test, vi } from "vitest";
import { BOSS_WAVES } from "../content/waves.ts";
import { createBot } from "./bot.ts";
import { NO_INPUT } from "./input.ts";
import { play, winsEnough, toughnessOf } from "./play-testing.ts";

// Each test plays whole games of some minutes of game time.
vi.setConfig({ testTimeout: 60_000 });

/**
 * The start gear of chapter 6: the end gear of chapter 5. The fire power 6, the third steps of the pierce core, of the
 * double barrel and of the chili, the second step of the fan and of the magazine, and the little firefly.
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

// The Walking Leaf, the first mini boss of chapter 6, with the start gear of chapter 6 (2026-12-21, seeds 1 to 6, with
// the entrance): the bot won 6 of 6 games in 70 to 103 seconds (87 on average) and kept 5 to 7 spots. The bot waits
// 2.2 seconds in each hide before it shoots at her, as a player who looks for the tells. A player who does nothing
// lost after 37 seconds. A long game can end in another way on the Linux of the CI: the test asks for 2 wins of 3.
test("the bot beats the Walking Leaf with the start gear of chapter 6 in most games", () => {
  const won = (seed: number) =>
    play(seed, createBot(), 160, "seeds", BOSS_WAVES.walkingleaf, GUN, toughnessOf("chapter6"))
      .state.over === "won";
  expect(winsEnough([1, 2, 3], 2, won)).toBe(true);
});

test("a player that does nothing loses against the Walking Leaf", () => {
  const { state, seconds } = play(1, () => NO_INPUT, 90, "seeds", BOSS_WAVES.walkingleaf);
  expect(state.over).toBe("lost");
  expect(seconds).toBeLessThan(60);
});
