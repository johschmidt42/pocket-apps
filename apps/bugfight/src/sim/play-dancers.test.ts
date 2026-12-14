import { describe, expect, test, vi } from "vitest";
import { WAVES } from "../content/waves.ts";
import { createBot } from "./bot.ts";
import { NO_INPUT } from "./input.ts";
import { play, winsEnough } from "./play-testing.ts";

// Whole games against the two dancers of the pond, with the strength of Seven in chapter 4.

vi.setConfig({ testTimeout: 60_000 });

describe("the dancers of the pond", () => {
  // A damselfly steps aside from single stones: no barrel and no core may make it tedious.
  test.each([
    { choice: "damselflies", barrel: "double", core: "plain", coat: "chili" },
    { choice: "damselflies", barrel: "long", core: "plain", coat: "chili" },
    { choice: "damselflies", barrel: "double", core: "plain", coat: "resin" },
    { choice: "damselflies", barrel: "double", core: "split", coat: "chili" },
    { choice: "mayflies", barrel: "double", core: "plain", coat: "chili" },
    { choice: "mayflies", barrel: "long", core: "plain", coat: "resin" },
  ] as const)("the bot beats the $choice in 50 seconds ($barrel, $core, $coat)", (one) => {
    const gun = { level: 5, barrel: one.barrel, core: one.core, coat: one.coat } as const;
    const won = (seed: number) =>
      play(seed, createBot(), 50, "seeds", WAVES[one.choice], gun).state.over === "won";
    expect(winsEnough([1, 2], 1, won)).toBe(true);
  });

  test.each(["damselflies", "mayflies"] as const)(
    "a player who does nothing loses: %s",
    (choice) => {
      expect(play(1, () => NO_INPUT, 60, "seeds", WAVES[choice]).state.over).toBe("lost");
    },
  );
});
