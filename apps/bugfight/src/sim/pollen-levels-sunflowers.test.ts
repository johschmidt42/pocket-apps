import { expect, test, vi } from "vitest";
import { NO_INPUT } from "./input.ts";
import { gameOf, levelOf, levelsWithDrops, playToEnd, POLLEN_FILES } from "./pollen-testing.ts";
import { step } from "./step.ts";

// The bot plays each level to its end: on the computers of the CI, one level can need many seconds.
// The bot looks far ahead in the fight with the Diva: 51 s on the CI.
vi.setConfig({ testTimeout: 120_000 });

test.each(levelsWithDrops(POLLEN_FILES.sunflowers))(
  "the fixed sum of pollen falls in full in the level %s",
  (id) => {
    // The bot has only the fire power, no parts of the gun: some levels are long for it.
    const state = playToEnd(gameOf(id), 400);
    expect(state.over).toBe("won");
    // In a boss fight, only the boss has pollen: its shower falls when it bursts.
    expect(state.dropped === 0).toBe(levelOf(id).kind === "boss");
    while (state.showers.length > 0) step(state, NO_INPUT);
    expect(state.dropped).toBe(state.round.budget);
  },
);
