import { expect, test, vi } from "vitest";
import { playLevel, waveLevelsOf, winsEnough } from "./play-testing.ts";

// The bot plays whole levels: on the computers of the CI, one level can need a minute.
vi.setConfig({ testTimeout: 120_000 });

const GUN = {
  level: 5,
  barrel: "double",
  barrelStep: 2,
  core: "pierce",
  coreStep: 3,
  top: "fan",
  topStep: 1,
  firefly: true,
  upgrades: { strength: 4, magazine: 3, charges: 1 },
} as const;

/**
 * The levels with waves of chapter 4, with what a player has there: the fire power 5, the third step of the piercing
 * stone, and the double barrel with the fan, the third step of the magazine and the little firefly (until 102.0, chili on the stones, no fan and no
 * firefly). In the balance test of 2026-12-14, the bot won about 9 of 10 games, in
 * 85 to 170 seconds, with 1 to 6 spots lost. Since 2026-12-21, the levels have 20 to 25 % more enemies, and the water lilies a
 * sixth wave (see "The difficulty rises like a saw" in CAMPAIGN.md).
 */
test.each(waveLevelsOf("chapter4"))(
  "the bot wins the level $id of chapter 4 with the weapons of the chapter, in at least two of three games",
  ({ level }) => {
    const seconds: number[] = [];
    const enough = winsEnough([1, 2, 3], 2, (seed) => {
      const game = playLevel("chapter4", level, seed, GUN);
      seconds.push(game.seconds);
      return game.won;
    });
    expect(enough).toBe(true);
    // A level takes some time (CAMPAIGN.md: 2 to 5 minutes for a player).
    expect(Math.min(...seconds)).toBeGreaterThan(60);
  },
);
