import { expect, test, vi } from "vitest";
import { waveOfChoices } from "../content/rounds.ts";
import type { EnemyChoice } from "../content/waves.ts";
import { createBot } from "./bot.ts";
import { NO_INPUT } from "./input.ts";
import { play, winsEnough } from "./play-testing.ts";

// The hunters from under the water (chapter 4), with the guns of a player there: the fire power 5, the double barrel and the
// fan (until 102.0, the chili stones: the numbers are from then, 2026-12-14). The bot won all games with the diving beetles in 23 to 27 seconds (0 to 2 hits) and with the
// water scorpions in 14 to 22 seconds (0 hits). In the mixes with known enemies, it needed 10 to 30 seconds.
vi.setConfig({ testTimeout: 60_000 });

const GUN = { level: 5, barrel: "double", top: "fan" } as const;
const MIXES = [
  ["divingbeetles"],
  ["waterscorpions"],
  ["divingbeetles", "ants"],
  ["waterscorpions", "mosquitoes"],
] satisfies EnemyChoice[][];
const WAVES = MIXES.map((choices) => ({
  name: choices.join(" + "),
  wave: waveOfChoices(choices, 1),
}));

test.each(WAVES)("the bot beats $name in a sane time", ({ wave }) => {
  const won = (seed: number) => {
    const { state, seconds } = play(seed, createBot(), 60, "seeds", wave, GUN);
    return state.over === "won" && seconds > 8;
  };
  expect(winsEnough([1, 2], 1, won)).toBe(true);
});

test.each(WAVES)(
  "a player who does nothing loses against $name, and one who only fires does not win",
  ({ wave }) => {
    expect(play(1, () => NO_INPUT, 90, "seeds", wave, GUN).state.over).toBe("lost");
    // With 3 diving beetles (first 4), the stones stop each one that comes up in front of him. But it never hits the other enemies, which stay in their places.
    const firing = play(1, () => ({ ...NO_INPUT, fire: true }), 60, "seeds", wave, GUN);
    expect(firing.state.over).not.toBe("won");
  },
);
