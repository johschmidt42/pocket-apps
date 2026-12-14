import { describe, expect, test, vi } from "vitest";
import { CELLAR_LAMPS } from "../content/lamps.ts";
import { waveOfChoices } from "../content/rounds.ts";
import { WAVES } from "../content/waves.ts";
import { createBot } from "./bot.ts";
import { NO_INPUT } from "./input.ts";
import { play, winsEnough } from "./play-testing.ts";

// Whole games against the meal moths and the silverfish, with the strength of Seven in chapter 5.

vi.setConfig({ testTimeout: 60_000 });

const CHAPTER_5 = {
  level: 6,
  barrel: "double",
  core: "pierce",
  coreStep: 3,
  coat: "chili",
} as const;
const PANTRY = { lamps: CELLAR_LAMPS.pantry };
const WINE = { lamps: CELLAR_LAMPS.wine };

describe("the folk of the lamps", () => {
  test.each([
    { name: "the meal moths", wave: { ...WAVES.mealmoths, ...PANTRY } },
    { name: "the meal moths in the garden", wave: WAVES.mealmoths },
    { name: "the silverfish", wave: { ...WAVES.silverfish, ...WINE } },
    {
      name: "the silverfish with meal moths",
      wave: { ...waveOfChoices(["silverfish", "mealmoths"], 1), ...WINE },
    },
  ])("the bot beats $name in 45 seconds", ({ wave }) => {
    const won = (seed: number) =>
      play(seed, createBot(), 45, "seeds", wave, CHAPTER_5).state.over === "won";
    expect(winsEnough([1, 2, 3], 2, won)).toBe(true);
  });

  test.each([
    { name: "mealmoths", wave: { ...WAVES.mealmoths, ...PANTRY } },
    { name: "silverfish", wave: { ...WAVES.silverfish, ...WINE } },
  ])("a player who does nothing loses: $name", ({ wave }) => {
    expect(play(1, () => NO_INPUT, 70, "seeds", wave).state.over).toBe("lost");
  });
});
