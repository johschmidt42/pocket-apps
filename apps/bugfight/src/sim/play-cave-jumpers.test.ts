import { describe, expect, test, vi } from "vitest";
import { waveOfChoices } from "../content/rounds.ts";
import { WAVES } from "../content/waves.ts";
import { createBot } from "./bot.ts";
import { NO_INPUT } from "./input.ts";
import { DOUBLE, play, winsEnough, type Gun } from "./play-testing.ts";

// Whole games against the springtails, the cave crickets and the trapdoor spiders, with the strength of Seven at the start
// of chapter 8: the end of chapter 7.

vi.setConfig({ testTimeout: 400_000 });

const CHAPTER_8: Gun = {
  ...{ level: 7, barrel: "double", barrelStep: 3, core: "pierce", coreStep: 3 },
  ...{ coat: "chili", coatStep: 3, drum: "refill", drumStep: 3, top: "fan", topStep: 3 },
  upgrades: { strength: 7, magazine: 5, charges: 0 },
};
const KINDS = ["springtails", "cavecrickets", "trapdoors"] as const;

describe("the springtails, the cave crickets and the trapdoor spiders", () => {
  test.each([
    { name: "the springtails", wave: WAVES.springtails, seconds: 30 },
    { name: "the cave crickets", wave: WAVES.cavecrickets, seconds: 30 },
    { name: "the trapdoor spiders", wave: WAVES.trapdoors, seconds: 40 },
    { name: "all three", wave: waveOfChoices([...KINDS], 1), seconds: 50 },
  ])("the bot beats $name in $seconds seconds", ({ wave, seconds }) => {
    const won = (seed: number) =>
      play(seed, createBot(), seconds, "seeds", wave, CHAPTER_8).state.over === "won";
    expect(winsEnough([1, 2, 3], 2, won)).toBe(true);
  });

  test.each(KINDS)("a player who does nothing loses: %s", (choice) => {
    expect(play(1, () => NO_INPUT, 60, "seeds", WAVES[choice]).state.over).toBe("lost");
  });

  test.each(KINDS)("no wave stays open: with a weak gun, the game still ends: %s", (choice) => {
    expect(play(2, createBot(), 150, "seeds", WAVES[choice], DOUBLE).state.over).not.toBeNull();
  });
});
