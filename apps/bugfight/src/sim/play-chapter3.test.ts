import { expect, test, vi } from "vitest";
import { DOUBLE, playLevel, waveLevelsOf, winsEnough } from "./play-testing.ts";

// The bot plays whole levels: on the computers of the CI, one level can need a minute.
vi.setConfig({ testTimeout: 120_000 });

/** The second steps of both ways and of the magazine, and the little firefly from the start of the chapter. */
const GUN = {
  ...DOUBLE,
  barrelStep: 2,
  core: "pierce",
  coreStep: 2,
  firefly: true,
  upgrades: { strength: 3, magazine: 2, charges: 1 },
} as const;

/**
 * The levels with waves of chapter 3, with what a player brings from chapter 2: the fire power 4, a piercing stone and the
 * double barrel. In the balance test of 2026-12-14, the bot won 28 of 28 games, in 90 to 137 seconds, with 0 to 6 spots
 * lost. Since 2026-12-21, the levels have 5 to 10 % more enemies (see "The difficulty rises like a saw" in CAMPAIGN.md).
 */
test.each(waveLevelsOf("chapter3"))(
  "the bot wins the level $id of chapter 3 with the weapons of the chapter before, in at least two of three games",
  ({ level }) => {
    const seconds: number[] = [];
    const enough = winsEnough([1, 2, 3], 2, (seed) => {
      const game = playLevel("chapter3", level, seed, GUN);
      seconds.push(game.seconds);
      return game.won;
    });
    expect(enough).toBe(true);
    // A level takes some time (CAMPAIGN.md: 2 to 5 minutes for a player).
    expect(Math.min(...seconds)).toBeGreaterThan(60);
  },
);
