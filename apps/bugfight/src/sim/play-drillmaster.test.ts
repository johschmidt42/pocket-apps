import { describe, expect, test, vi } from "vitest";
import { BOSS_WAVES } from "../content/waves.ts";
import { createBot } from "./bot.ts";
import { NO_INPUT } from "./input.ts";
import { play } from "./play-testing.ts";

// Whole games: one takes about 5 s here, and up to ten times as long on the CI.
vi.setConfig({ testTimeout: 400_000 });

/** What a player has at the start of chapter 9: the full gear of the end of chapter 7. */
const GUN = {
  level: 9,
  barrel: "double",
  barrelStep: 3,
  core: "pierce",
  coreStep: 3,
  coat: "chili",
  coatStep: 3,
  drum: "refill",
  drumStep: 3,
  firefly: true,
  top: "fan",
  topStep: 3,
  spots: 7,
  upgrades: { strength: 8, magazine: 5, charges: 0 },
} as const;

describe("whole games against the Drillmaster", () => {
  test.each([1, 2])("a player with full gear wins in 70 to 130 seconds (%i)", (seed) => {
    const wave = BOSS_WAVES.drillmaster;
    const { state, seconds } = play(seed, createBot(), 200, "seeds", wave, GUN);
    expect(state.over).toBe("won");
    expect(seconds).toBeGreaterThan(70);
    expect(seconds).toBeLessThan(130);
  });

  test("a player who does nothing dies", () => {
    const { state } = play(1, () => NO_INPUT, 120, "seeds", BOSS_WAVES.drillmaster);
    expect(state.over).toBe("lost");
  });
});
