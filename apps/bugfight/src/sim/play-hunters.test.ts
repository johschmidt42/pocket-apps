import { describe, expect, test, vi } from "vitest";
import { waveOfChoices } from "../content/rounds.ts";
import { WAVES } from "../content/waves.ts";
import { createBot } from "./bot.ts";
import { NO_INPUT } from "./input.ts";
import { DOUBLE, play, winsEnough, type Gun, toughnessOf } from "./play-testing.ts";

// Whole games against the hunters of the sunflower field, with the strength of Seven at the start of chapter 7: the end of
// chapter 6.

vi.setConfig({ testTimeout: 60_000 });

const CHAPTER_7: Gun = {
  ...{ level: 7, barrel: "double", barrelStep: 3, core: "pierce", coreStep: 3 },
  ...{ coat: "chili", coatStep: 3, drum: "refill", drumStep: 3, top: "fan", topStep: 3 },
  upgrades: { strength: 6, magazine: 5, charges: 0 },
};
const HUNTERS = ["crabspiders", "robberflies", "cicadas"] as const;

describe("the hunters of the sunflower field", () => {
  test.each([
    { name: "the crab spiders", wave: WAVES.crabspiders, seconds: 30 },
    { name: "the robber flies", wave: WAVES.robberflies, seconds: 25 },
    { name: "the cicadas", wave: WAVES.cicadas, seconds: 25 },
    { name: "all three", wave: waveOfChoices([...HUNTERS], 1), seconds: 60 },
  ])("the bot beats $name in $seconds seconds", ({ wave, seconds }) => {
    const won = (seed: number) =>
      play(seed, createBot(), seconds, "seeds", wave, CHAPTER_7, toughnessOf("chapter7")).state
        .over === "won";
    expect(winsEnough([1, 2, 3], 2, won)).toBe(true);
  });

  test.each(HUNTERS)("a player who does nothing loses: %s", (choice) => {
    expect(play(1, () => NO_INPUT, 60, "seeds", WAVES[choice]).state.over).toBe("lost");
  });

  test.each(HUNTERS)("no wave stays open: with a weak gun, the game still ends: %s", (choice) => {
    expect(
      play(2, createBot(), 150, "seeds", waveOfChoices([choice], 2), DOUBLE).state.over,
    ).not.toBeNull();
  });
});
