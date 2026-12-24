import { expect, test, vi } from "vitest";
import { FROST_POLLEN } from "../content/frost.ts";
import { createBot } from "./bot.ts";
import { NO_INPUT } from "./input.ts";
import { playHazard } from "./play-autumn-testing.ts";

// Each test plays whole games of more than a minute of game time.
vi.setConfig({ testTimeout: 400_000 });

// The bot won with the seeds 1 to 4 in 61 to 64 seconds, lost 0 to 2 spots, and 34 to 113 frozen pests burst. A bot whose
// hands are 0.1 seconds late lost 1 or 2 spots. A player who does nothing loses all 7 spots in 37 seconds (2026-12-23).
test("the bot wins in the frost, and a player that does nothing loses", () => {
  for (const seed of [1, 2]) {
    let burst = 0;
    const bot = playHazard("frost", FROST_POLLEN, seed, createBot(), (state) => {
      burst = Math.max(burst, state.frost?.burst ?? 0);
    });
    expect(bot.state.over).toBe("won");
    expect(bot.hits).toBeLessThanOrEqual(5);
    expect(bot.seconds).toBeGreaterThan(55);
    expect(bot.seconds).toBeLessThan(90);
    // The frozen pests do a part of the work.
    expect(burst).toBeGreaterThan(20);
    expect(bot.state.dropped).toBeLessThanOrEqual(FROST_POLLEN);
  }
  const idle = playHazard("frost", FROST_POLLEN, 1, () => NO_INPUT);
  expect(idle.state.over).toBe("lost");
});
