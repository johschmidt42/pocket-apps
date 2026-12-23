import { expect, test, vi } from "vitest";
import { BOSS_WAVES } from "../content/waves.ts";
import { createBot } from "./bot.ts";
import { NO_INPUT } from "./input.ts";
import { play, winsEnough, toughnessOf } from "./play-testing.ts";

// Each test plays whole games of some minutes of game time.
vi.setConfig({ testTimeout: 60_000 });

// The Emperor Dragonfly, the first mini boss of chapter 4, with the fire power 5 (2026-12-14, 8 games with each barrel,
// with the entrance): the bot won all games. With the double barrel, it needed 91 seconds (79 to 105) and kept 4.4 spots;
// with the long barrel 88 seconds and 4.3 spots; with the single barrel 125 seconds and 3.8 spots. A player who does
// nothing lost after 27 seconds. A long game can end in another way on the Linux of the CI: the test asks for 2 wins of 3.
test("the bot beats the Emperor Dragonfly with the fire power 5 and the double barrel in most games", () => {
  const gun = { level: 5, barrel: "double", coat: "chili" } as const;
  const won = (seed: number) =>
    play(seed, createBot(), 200, "seeds", BOSS_WAVES.dragonfly, gun, toughnessOf("chapter4")).state
      .over === "won";
  expect(winsEnough([3, 5, 6], 2, won)).toBe(true);
});

test("a player that does nothing loses against the Emperor Dragonfly", () => {
  const { state, seconds } = play(1, () => NO_INPUT, 90, "seeds", BOSS_WAVES.dragonfly);
  expect(state.over).toBe("lost");
  expect(seconds).toBeLessThan(60);
});
