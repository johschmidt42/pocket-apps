import { describe, expect, test, vi } from "vitest";
import { waveOfChoices } from "../content/rounds.ts";
import { WAVES } from "../content/waves.ts";
import { createBot } from "./bot.ts";
import { NO_INPUT } from "./input.ts";
import { DOUBLE, play, winsEnough, type Gun } from "./play-testing.ts";

// Whole games against the ivy bees and the crane flies, with the gear of Seven at the end of chapter 7.

vi.setConfig({ testTimeout: 400_000 });

const CHAPTER_9: Gun = {
  ...{ level: 8, barrel: "double", barrelStep: 3, core: "pierce", coreStep: 3 },
  ...{ coat: "chili", coatStep: 3, drum: "refill", drumStep: 3, top: "fan", topStep: 3 },
  upgrades: { strength: 7, magazine: 5, charges: 0 },
};
const KINDS = ["ivybees", "craneflies"] as const;
const HUSKS = { husks: { first: 0 } };

describe("the ivy bees and the crane flies", () => {
  test.each([
    { name: "the ivy bees", wave: WAVES.ivybees, seconds: 50 },
    { name: "the crane flies", wave: WAVES.craneflies, seconds: 40 },
    { name: "both", wave: waveOfChoices([...KINDS], 1), seconds: 50 },
  ])("the bot beats $name in $seconds seconds", ({ wave, seconds }) => {
    const won = (seed: number) =>
      play(seed, createBot(), seconds, "seeds", { ...wave, ...HUSKS }, CHAPTER_9).state.over ===
      "won";
    expect(winsEnough([1, 2, 3], 2, won)).toBe(true);
  });

  test.each(KINDS)("a player who does nothing loses: %s", (choice) => {
    expect(play(1, () => NO_INPUT, 90, "seeds", WAVES[choice]).state.over).toBe("lost");
  });

  test.each(KINDS)("no wave stays open: with a weak gun, the game still ends: %s", (choice) => {
    expect(play(2, createBot(), 150, "seeds", WAVES[choice], DOUBLE).state.over).not.toBeNull();
  });
});
