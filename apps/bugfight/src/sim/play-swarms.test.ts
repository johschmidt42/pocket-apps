import { describe, expect, test, vi } from "vitest";
import { waveOfChoices } from "../content/rounds.ts";
import { WAVES } from "../content/waves.ts";
import { createBot } from "./bot.ts";
import { NO_INPUT } from "./input.ts";
import { play, winsEnough } from "./play-testing.ts";

// Whole games against the swarms of the greenhouse (chapter 6), with the gear of Seven at the start of chapter 6: the
// end gear of chapter 5.

vi.setConfig({ testTimeout: 60_000 });

const CHAPTER_6 = {
  level: 6,
  barrel: "double",
  barrelStep: 3,
  core: "pierce",
  coreStep: 3,
  coat: "chili",
  coatStep: 3,
  drum: "refill",
  drumStep: 3,
  top: "fan",
  topStep: 2,
  upgrades: { strength: 5, magazine: 2, charges: 0 },
} as const;

describe("the swarms of the greenhouse", () => {
  test.each([
    { name: "the mealybugs", wave: WAVES.mealybugs },
    { name: "the owl butterflies", wave: WAVES.owlbutterflies },
    { name: "the owl butterflies with ants", wave: waveOfChoices(["owlbutterflies", "ants"], 1) },
    { name: "the mealybugs with hover flies", wave: waveOfChoices(["mealybugs", "hoverflies"], 1) },
  ])("the bot beats $name in 60 seconds", ({ wave }) => {
    const won = (seed: number) =>
      play(seed, createBot(), 60, "seeds", wave, CHAPTER_6).state.over === "won";
    expect(winsEnough([1, 2, 3], 2, won)).toBe(true);
  });

  test("without the chili, the wax of the mealybugs takes the first hits, and the bot still beats them", () => {
    const gun = { ...CHAPTER_6, coat: "none", coatStep: 0 } as const;
    const won = (seed: number) =>
      play(seed, createBot(), 60, "seeds", WAVES.mealybugs, gun).state.over === "won";
    expect(winsEnough([1, 2, 3], 2, won)).toBe(true);
  });

  test.each([
    { name: "mealybugs", wave: WAVES.mealybugs },
    { name: "owl butterflies", wave: WAVES.owlbutterflies },
  ])("a player who does nothing loses: $name", ({ wave }) => {
    expect(play(1, () => NO_INPUT, 90, "seeds", wave).state.over).toBe("lost");
  });
});
