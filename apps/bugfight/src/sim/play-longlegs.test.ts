import { describe, expect, test, vi } from "vitest";
import { waveOfChoices } from "../content/rounds.ts";
import { WAVES } from "../content/waves.ts";
import { createBot } from "./bot.ts";
import { NO_INPUT } from "./input.ts";
import { play, winsEnough, toughnessOf } from "./play-testing.ts";

// Whole games against the cellar spiders and the millipedes, with the strength of Seven in chapter 5.

vi.setConfig({ testTimeout: 60_000 });

const CHAPTER_5 = {
  level: 6,
  barrel: "double",
  barrelStep: 3,
  core: "split",
  coreStep: 3,
} as const;

describe("the long legs of the cellar", () => {
  test.each([
    { name: "the cellar spiders", wave: WAVES.cellarspiders, seconds: 45 },
    { name: "the millipedes", wave: WAVES.millipedes, seconds: 70 },
    {
      name: "the cellar spiders with mosquitoes",
      wave: waveOfChoices(["cellarspiders", "mosquitoes"], 1),
      seconds: 60,
    },
  ])("the bot beats $name in $seconds seconds", ({ wave, seconds }) => {
    const won = (seed: number) =>
      play(seed, createBot(), seconds, "seeds", wave, CHAPTER_5, toughnessOf("chapter5")).state
        .over === "won";
    expect(winsEnough([1, 2, 3], 2, won)).toBe(true);
  });

  test.each(["cellarspiders", "millipedes"] as const)(
    "a player who does nothing loses: %s",
    (choice) => {
      expect(play(1, () => NO_INPUT, 90, "seeds", WAVES[choice]).state.over).toBe("lost");
    },
  );
});
