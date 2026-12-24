import { expect, test, vi } from "vitest";
import { BOSS_WAVES } from "../content/waves.ts";
import { createBot } from "./bot.ts";
import { NO_INPUT } from "./input.ts";
import { play, winsEnough, toughnessOf, type Gun } from "./play-testing.ts";

// Each test plays whole games of some minutes of game time.
vi.setConfig({ testTimeout: 60_000 });

// The Master Builder, the second mini boss of chapter 4, with the fire power 5 and the fan (until 102.0, chili stones; 2026-12-14, 8 games with
// each barrel, with the entrance): with the double barrel, the bot won 8 of 8 games in 79 seconds (69 to 86) and kept 5.1
// spots; with the long barrel 8 of 8 in 79 seconds with 3.9 spots; with the single barrel 7 of 8 in 104 seconds with 2.1
// spots. A player who does nothing lost after 38 to 45 seconds. A long game can end in another way on the Linux of the CI:
// the test asks for 2 wins of 3.
test("the bot beats the Master Builder with the fire power 5 and the double barrel in most games", () => {
  const gun = {
    ...{ level: 5, barrel: "double", barrelStep: 2, core: "pierce", coreStep: 3 },
    ...{ top: "fan", firefly: true },
  } as const satisfies Gun;
  const won = (seed: number) =>
    play(seed, createBot(), 200, "seeds", BOSS_WAVES.caddis, gun, toughnessOf("chapter4")).state
      .over === "won";
  expect(winsEnough([1, 2, 3], 2, won)).toBe(true);
});

test("a player that does nothing loses against the Master Builder", () => {
  const { state, seconds } = play(1, () => NO_INPUT, 90, "seeds", BOSS_WAVES.caddis);
  expect(state.over).toBe("lost");
  expect(seconds).toBeLessThan(70);
});
