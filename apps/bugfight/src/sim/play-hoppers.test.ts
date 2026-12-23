import { describe, expect, test, vi } from "vitest";
import { waveOfChoices } from "../content/rounds.ts";
import { WAVES } from "../content/waves.ts";
import { createBot } from "./bot.ts";
import { NO_INPUT } from "./input.ts";
import { DOUBLE, play, winsEnough, type Gun } from "./play-testing.ts";

// Whole games against the locusts and the click beetles, with the strength of Seven at the start of chapter 7: the end
// of chapter 6.

vi.setConfig({ testTimeout: 60_000 });

const CHAPTER_7: Gun = {
  ...{ level: 7, barrel: "double", barrelStep: 3, core: "pierce", coreStep: 3 },
  ...{ coat: "chili", coatStep: 3, drum: "refill", drumStep: 3, top: "fan", topStep: 3 },
  upgrades: { strength: 6, magazine: 5, charges: 0 },
};

describe("the locusts and the click beetles", () => {
  test.each([
    { name: "the locusts", wave: WAVES.locusts, seconds: 30 },
    { name: "the click beetles", wave: WAVES.clickbeetles, seconds: 30 },
    { name: "both", wave: waveOfChoices(["locusts", "clickbeetles"], 1), seconds: 45 },
    { name: "two flocks", wave: waveOfChoices(["locusts"], 2), seconds: 50 },
  ])("the bot beats $name in $seconds seconds", ({ wave, seconds }) => {
    const won = (seed: number) =>
      play(seed, createBot(), seconds, "seeds", wave, CHAPTER_7).state.over === "won";
    expect(winsEnough([1, 2, 3], 2, won)).toBe(true);
  });

  test.each(["locusts", "clickbeetles"] as const)(
    "a player who does nothing loses: %s",
    (choice) => {
      expect(play(1, () => NO_INPUT, 60, "seeds", WAVES[choice]).state.over).toBe("lost");
    },
  );

  test.each(["locusts", "clickbeetles"] as const)(
    "no wave stays open: with a weak gun, the game still ends: %s",
    (choice) => {
      expect(play(2, createBot(), 150, "seeds", WAVES[choice], DOUBLE).state.over).not.toBeNull();
    },
  );
});
