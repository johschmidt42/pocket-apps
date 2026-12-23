import { expect, test, vi } from "vitest";
import { BOSS_WAVES } from "../content/waves.ts";
import { createBot } from "./bot.ts";
import { NO_INPUT } from "./input.ts";
import { play, winsEnough, toughnessOf } from "./play-testing.ts";

// Each test plays whole games of some minutes of game time.
vi.setConfig({ testTimeout: 60_000 });

// The Deathwatch, the first mini boss of chapter 5, with the fire power 6, the pierce core and chili stones of step 3
// (2026-12-14, 8 games with each barrel, with the entrance): with the double barrel, the bot won 8 of 8 games in 84 seconds
// (78 to 97) and kept 4.9 spots; with the long barrel 8 of 8 in 82 seconds with 5 spots; with the single barrel 7 of 8 in
// 152 seconds with 3.4 spots. A player who does nothing lost after 31 seconds, one who only fires after 33 to 40. A long
// game can end in another way on the Linux of the CI: the test asks for 2 wins of 3.
test("the bot beats the Deathwatch with the fire power 6 and the double barrel in most games", () => {
  const ways = { core: "pierce", coreStep: 3, coat: "chili", coatStep: 3 } as const;
  const gun = { level: 6, barrel: "double", barrelStep: 3, ...ways } as const;
  const won = (seed: number) =>
    play(seed, createBot(), 200, "seeds", BOSS_WAVES.deathwatch, gun, toughnessOf("chapter5")).state
      .over === "won";
  expect(winsEnough([1, 2, 3], 2, won)).toBe(true);
});

test("a player that does nothing loses against the Deathwatch", () => {
  const { state, seconds } = play(1, () => NO_INPUT, 90, "seeds", BOSS_WAVES.deathwatch);
  expect(state.over).toBe("lost");
  expect(seconds).toBeLessThan(60);
});
