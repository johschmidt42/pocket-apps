import { describe, expect, test, vi } from "vitest";
import { waveOfChoices } from "../content/rounds.ts";
import { WAVES } from "../content/waves.ts";
import { createBot } from "./bot.ts";
import { NO_INPUT } from "./input.ts";
import { play, toughnessOf, winsEnough } from "./play-testing.ts";

// Whole games against the two swimmers of the pond, with the strength of Seven in chapter 4.

vi.setConfig({ testTimeout: 60_000 });

const CHAPTER_4 = { level: 5, barrel: "double", top: "fan" } as const;

describe("the swimmers of the pond", () => {
  test.each([
    { name: "the whirligig beetles", wave: WAVES.whirligigs },
    { name: "the water striders", wave: WAVES.striders },
    {
      name: "the water striders with hover flies",
      wave: waveOfChoices(["striders", "hoverflies"], 1),
    },
  ])("the bot beats $name in 45 seconds", ({ wave }) => {
    const won = (seed: number) =>
      play(seed, createBot(), 45, "seeds", wave, CHAPTER_4, toughnessOf("chapter4")).state.over ===
      "won";
    expect(winsEnough([1, 2, 3], 2, won)).toBe(true);
  });

  test.each(["whirligigs", "striders"] as const)(
    "a player who does nothing loses: %s",
    (choice) => {
      expect(play(1, () => NO_INPUT, 60, "seeds", WAVES[choice]).state.over).toBe("lost");
    },
  );

  test("the first stones beat the water striders in the free play too", () => {
    const won = (seed: number) =>
      play(seed, createBot(), 120, "seeds", WAVES.striders).state.over === "won";
    expect(winsEnough([1, 2, 3], 1, won)).toBe(true);
  });
});
