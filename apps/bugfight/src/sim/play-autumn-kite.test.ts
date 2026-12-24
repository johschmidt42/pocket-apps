import { expect, test, vi } from "vitest";
import { KITE, KITE_POLLEN } from "../content/kite.ts";
import { createBot } from "./bot.ts";
import { NO_INPUT } from "./input.ts";
import { playHazard } from "./play-autumn-testing.ts";

// Each test plays whole games of more than a minute of game time.
vi.setConfig({ testTimeout: 400_000 });

// The bot won with the seeds 1 to 4 in 72 seconds, lost 1 or 2 spots, and swept 116 to 196 of the 380 pests out with the
// tail. A bot whose hands are 0.1 seconds late lost 2 to 6 spots. A player who does nothing loses all bows and then all 7 spots
// (2026-12-23).
test("the bot wins with the kite, and a player that does nothing loses", () => {
  for (const seed of [1, 2]) {
    let swept = 0;
    const bot = playHazard("kite", KITE_POLLEN, seed, createBot(), (state) => {
      swept = Math.max(swept, state.kite?.swept ?? 0);
    });
    expect(bot.state.over).toBe("won");
    expect(bot.hits).toBeLessThanOrEqual(5);
    expect(bot.seconds).toBeGreaterThan(60);
    expect(bot.seconds).toBeLessThan(90);
    // The whip does much of the work, and most bows stay on it.
    expect(swept).toBeGreaterThan(80);
    expect(bot.state.kite?.bows).toBeGreaterThan(KITE.tail.bows / 2);
    expect(bot.state.dropped).toBeLessThanOrEqual(KITE_POLLEN);
  }
  const idle = playHazard("kite", KITE_POLLEN, 1, () => NO_INPUT);
  expect(idle.state.over).toBe("lost");
});
