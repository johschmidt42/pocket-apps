import { describe, expect, test, vi } from "vitest";
import { waveOfChoices } from "../content/rounds.ts";
import { WAVES } from "../content/waves.ts";
import { createBot } from "./bot.ts";
import { NO_INPUT } from "./input.ts";
import { DOUBLE, play, winsEnough, type Gun } from "./play-testing.ts";

// Whole games against the pests of the greenhouse, with the strength of Seven at the start of chapter 6: the end of
// chapter 5.

vi.setConfig({ testTimeout: 60_000 });

const CHAPTER_6: Gun = {
  ...{
    level: 6,
    barrel: "double",
    barrelStep: 3,
    core: "pierce",
    coreStep: 3,
    coat: "chili",
    coatStep: 3,
  },
  ...{ drum: "refill", drumStep: 3, top: "fan", topStep: 2 },
  upgrades: { strength: 5, magazine: 2, charges: 0 },
};

describe("the pests of the greenhouse", () => {
  test.each([
    { name: "the fungus gnats", wave: WAVES.fungusgnats, seconds: 40 },
    { name: "the whiteflies", wave: WAVES.whiteflies, seconds: 30 },
    { name: "the froghoppers", wave: WAVES.froghoppers, seconds: 30 },
    {
      name: "all three",
      wave: waveOfChoices(["fungusgnats", "whiteflies", "froghoppers"], 1),
      seconds: 60,
    },
    { name: "twice the gnats", wave: waveOfChoices(["fungusgnats"], 2), seconds: 60 },
  ])("the bot beats $name in $seconds seconds", ({ wave, seconds }) => {
    const won = (seed: number) =>
      play(seed, createBot(), seconds, "seeds", wave, CHAPTER_6).state.over === "won";
    expect(winsEnough([1, 2, 3], 2, won)).toBe(true);
  });

  test.each(["fungusgnats", "whiteflies", "froghoppers"] as const)(
    "a player who does nothing loses: %s",
    (choice) => {
      expect(play(1, () => NO_INPUT, 60, "seeds", WAVES[choice]).state.over).toBe("lost");
    },
  );

  test.each(["fungusgnats", "whiteflies", "froghoppers"] as const)(
    "no wave stays open: with a weak gun, the game still ends: %s",
    (choice) => {
      expect(
        play(2, createBot(), 150, "seeds", waveOfChoices([choice], 2), DOUBLE).state.over,
      ).not.toBeNull();
    },
  );
});
