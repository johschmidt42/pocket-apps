import { expect, test, vi } from "vitest";
import { playLevel, waveLevelsOf, winsEnough } from "./play-testing.ts";

// The bot plays whole levels: on the computers of the CI, one level can need a minute.
vi.setConfig({ testTimeout: 120_000 });

/**
 * The levels with waves of chapter 1, with the fire power 1 of a player who bought no strength. In the balance test of
 * 2026-12-07, the bot won 8 of 8 games of each level (7 of 8 in the brood chambers), in about 2 to 3.5 minutes. A long
 * game of the bot can end in another way on another computer: the test asks for 2 wins of 3.
 */
test.each(waveLevelsOf("chapter1"))(
  "the bot wins the level $id of chapter 1 with the fire power 1, in at least two of three games",
  ({ level }) => {
    const seconds: number[] = [];
    const enough = winsEnough([1, 2, 3], 2, (seed) => {
      const game = playLevel("chapter1", level, seed, {});
      seconds.push(game.seconds);
      return game.won;
    });
    expect(enough).toBe(true);
    // A level takes some time (CAMPAIGN.md: 2 to 5 minutes for a player).
    expect(Math.min(...seconds)).toBeGreaterThan(60);
  },
);
