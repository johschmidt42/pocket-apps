import { expect, test, vi } from "vitest";
import { CHESTNUTS, CHESTNUTS_POLLEN } from "../content/chestnuts.ts";
import { createBot } from "./bot.ts";
import { NO_INPUT } from "./input.ts";
import { playHazard } from "./play-autumn-testing.ts";

// Each test plays whole games of more than a minute of game time.
vi.setConfig({ testTimeout: 400_000 });

// The bot won with the seeds 1 to 4 in 78 to 83 seconds and lost no spot: it sees each shade at once. A bot whose hands are 0.1
// seconds late lost 0 to 3 spots. A player who does nothing loses all 7 spots after 29 seconds (2026-12-23).
test("the bot wins the chestnut rain, and a player that does nothing loses", () => {
  for (const seed of [1, 2]) {
    let struck = 0;
    const bot = playHazard("chestnuts", CHESTNUTS_POLLEN, seed, createBot(), (state) => {
      struck = Math.max(struck, state.chestnuts?.struck ?? 0);
    });
    expect(bot.state.over).toBe("won");
    expect(bot.hits).toBeLessThanOrEqual(4);
    expect(bot.seconds).toBeGreaterThan(60);
    expect(bot.seconds).toBeLessThan(95);
    // The nuts do much of the work.
    expect(struck).toBeGreaterThanOrEqual(CHESTNUTS.goal);
    expect(bot.state.dropped).toBeLessThanOrEqual(CHESTNUTS_POLLEN);
  }
  const idle = playHazard("chestnuts", CHESTNUTS_POLLEN, 1, () => NO_INPUT);
  expect(idle.state.over).toBe("lost");
  expect(idle.seconds).toBeGreaterThan(20);
});
