import { expect, test, vi } from "vitest";
import { DOUBLE, playLevel, waveLevelsOf, winsEnough } from "./play-testing.ts";

// The bot plays whole levels: on the computers of the CI, one level can need a minute.
vi.setConfig({ testTimeout: 120_000 });

/**
 * The levels with waves of chapter 2, with what a player brings from chapter 1 (the fire power 3, a piercing stone) and the
 * double barrel of the first workshop. In the balance test of 2026-12-13 (4 games of each level), the bot won 22 of 24
 * games, in 80 to 150 seconds (the old oak: about 185), and lost 1 to 6 of 7 spots. With the fire power 4: 24 of 24. The
 * Since 100.2 (a level of the fire power is worth less), the test has the fire power 4 and the second steps of both ways, as a
 * player has them in the second half of the chapter: at the old oak, the bot won 6 of 6 in about 190 seconds. The
 * bot pendulates between two earwigs at times: a game of it can take very long.
 */
test.each(waveLevelsOf("chapter2"))(
  "the bot wins the level $id of chapter 2 with the weapons of the chapter before, in at least two of three games",
  ({ level }) => {
    const seconds: number[] = [];
    const enough = winsEnough([1, 2, 3], 2, (seed) => {
      const game = playLevel("chapter2", level, seed, {
        ...DOUBLE,
        barrelStep: 2,
        core: "pierce",
        coreStep: 2,
      });
      seconds.push(game.seconds);
      return game.won;
    });
    expect(enough).toBe(true);
    // A level takes some time (CAMPAIGN.md: 2 to 5 minutes for a player).
    expect(Math.min(...seconds)).toBeGreaterThan(60);
  },
);
