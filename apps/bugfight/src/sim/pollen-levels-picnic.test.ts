import { expect, test, vi } from "vitest";
import { NO_INPUT } from "./input.ts";
import { gameOf, levelOf, levelsWithDrops, playToEnd, POLLEN_FILES } from "./pollen-testing.ts";
import { step } from "./step.ts";

// The bot plays each level to its end: on the computers of the CI, one level can need many seconds.
vi.setConfig({ testTimeout: 60_000 });

test.each(levelsWithDrops(POLLEN_FILES.picnic))(
  "the fixed sum of pollen falls in full in the level %s",
  (id) => {
    const state = playToEnd(gameOf(id));
    expect(state.over).toBe("won");
    // In a boss fight, only the boss has pollen: its shower falls when it bursts.
    expect(state.dropped === 0).toBe(levelOf(id).kind === "boss");
    while (state.showers.length > 0) step(state, NO_INPUT);
    expect(state.dropped).toBe(state.round.budget);
  },
);
