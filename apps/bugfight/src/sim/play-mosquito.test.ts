import { expect, test, vi } from "vitest";
import { BOSS_WAVES } from "../content/waves.ts";
import { createBot } from "./bot.ts";
import { NO_INPUT } from "./input.ts";
import { play, winsEnough, toughnessOf } from "./play-testing.ts";

// Each test plays whole games of up to some minutes of game time: they need more time on the computers of the CI.
vi.setConfig({ testTimeout: 60_000 });

// The giant mosquito, the boss of chapter 4, with the "Kernspucker", the fire power 5 and the fan (until 102.0, the chili stones; the times
// include the entrance of about 9 seconds). The bot reacts after a quarter of a second, as a player. With the double barrel,
// it won 8 of 8 games in 151 to 187 seconds and kept 3 to 6 spots; with the long barrel, 8 of 8 in about 168 seconds; with
// the single barrel, 8 of 8 in about 231 seconds. A player who does nothing died after about 26 seconds. A long game can
// end in another way on the Linux of the CI: the test asks for 2 wins of 3 known games.
test("the bot beats the giant mosquito with the fire power 5 and the double barrel in most games", () => {
  const gun = { level: 5, barrel: "double", core: "pierce", coreStep: 3, top: "fan" } as const;
  const won = (seed: number) =>
    play(seed, createBot(), 260, "seeds", BOSS_WAVES.giantmosquito, gun, toughnessOf("chapter4"))
      .state.over === "won";
  expect(winsEnough([1, 3, 5], 2, won)).toBe(true);
});

test("a player that does nothing loses against the giant mosquito", () => {
  const { state } = play(1, () => NO_INPUT, 75, "seeds", BOSS_WAVES.giantmosquito);
  expect(state.over).toBe("lost");
});
