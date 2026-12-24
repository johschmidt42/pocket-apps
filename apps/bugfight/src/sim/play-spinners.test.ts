import { describe, expect, test, vi } from "vitest";
import { CAVE_COCOONS } from "../content/hanging-cocoons.ts";
import { waveOfChoices } from "../content/rounds.ts";
import { WAVES } from "../content/waves.ts";
import { createBot } from "./bot.ts";
import { NO_INPUT } from "./input.ts";
import { play, winsEnough, DOUBLE, type Gun } from "./play-testing.ts";

// Whole games against the two spiders of the cave, with the strength of Seven at the start of chapter 8: the end of
// chapter 7.

vi.setConfig({ testTimeout: 400_000 });

const CHAPTER_8: Gun = {
  ...{ level: 7, barrel: "double", barrelStep: 3, core: "pierce", coreStep: 3 },
  ...{ coat: "chili", coatStep: 3, drum: "refill", drumStep: 3, top: "fan", topStep: 3 },
  upgrades: { strength: 6, magazine: 5, charges: 0 },
};
const SPINNERS = ["whipspiders", "spitters"] as const;

describe("the spiders of the cave", () => {
  test.each([
    { name: "the whip spiders", wave: WAVES.whipspiders, seconds: 45 },
    { name: "the spitting spiders", wave: WAVES.spitters, seconds: 45 },
    { name: "both", wave: waveOfChoices([...SPINNERS], 1), seconds: 90 },
    {
      name: "the spitting spiders between the cocoons",
      wave: { ...WAVES.spitters, cocoons: CAVE_COCOONS.mouth },
      seconds: 45,
    },
  ])("the bot beats $name in $seconds seconds", ({ wave, seconds }) => {
    const won = (seed: number) =>
      play(seed, createBot(), seconds, "seeds", wave, CHAPTER_8).state.over === "won";
    expect(winsEnough([1, 2, 3], 2, won)).toBe(true);
  });

  test.each(SPINNERS)("a player who does nothing loses: %s", (choice) => {
    expect(play(1, () => NO_INPUT, 60, "seeds", WAVES[choice]).state.over).toBe("lost");
  });

  test.each(SPINNERS)("no wave stays open: with a weak gun, the game still ends: %s", (choice) => {
    expect(
      play(2, createBot(), 150, "seeds", waveOfChoices([choice], 2), DOUBLE).state.over,
    ).not.toBeNull();
  });
});
