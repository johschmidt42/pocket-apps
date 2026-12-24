import { describe, expect, test, vi } from "vitest";
import { waveOfChoices } from "../content/rounds.ts";
import { WAVES } from "../content/waves.ts";
import { createBot } from "./bot.ts";
import { NO_INPUT } from "./input.ts";
import { DOUBLE, play, winsEnough, type Gun } from "./play-testing.ts";

// Whole games against the red admirals, the acorn weevils and the winter moths, with the strength of Seven at the start of
// chapter 9: the end of chapter 8.

vi.setConfig({ testTimeout: 400_000 });

const CHAPTER_9: Gun = {
  ...{ level: 8, barrel: "double", barrelStep: 3, core: "pierce", coreStep: 3 },
  ...{ coat: "chili", coatStep: 3, drum: "refill", drumStep: 3, top: "fan", topStep: 3 },
  upgrades: { strength: 7, magazine: 5, charges: 0 },
};
const KINDS = ["admirals", "acornweevils", "wintermoths"] as const;

describe("the red admirals, the acorn weevils and the winter moths", () => {
  test.each([
    { name: "the red admirals", wave: WAVES.admirals, seconds: 45 },
    { name: "the acorn weevils", wave: WAVES.acornweevils, seconds: 50 },
    { name: "the winter moths", wave: WAVES.wintermoths, seconds: 50 },
    { name: "all three", wave: waveOfChoices([...KINDS], 1), seconds: 65 },
  ])("the bot beats $name in $seconds seconds", ({ wave, seconds }) => {
    const won = (seed: number) =>
      play(seed, createBot(), seconds, "seeds", wave, CHAPTER_9).state.over === "won";
    expect(winsEnough([1, 2, 3], 2, won)).toBe(true);
  });

  test.each(KINDS)("a player who does nothing loses: %s", (choice) => {
    expect(play(1, () => NO_INPUT, 60, "seeds", WAVES[choice]).state.over).toBe("lost");
  });

  test.each(KINDS)("no wave stays open: with a weak gun, the game still ends: %s", (choice) => {
    expect(play(2, createBot(), 150, "seeds", WAVES[choice], DOUBLE).state.over).not.toBeNull();
  });
});
