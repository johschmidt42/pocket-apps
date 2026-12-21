import { expect, test, vi } from "vitest";
import { playLevel, waveLevelsOf, winsEnough } from "./play-testing.ts";

// The bot plays whole levels: on the computers of the CI, one level can need a minute.
vi.setConfig({ testTimeout: 120_000 });

const GUN = {
  level: 6,
  barrel: "double",
  barrelStep: 3,
  core: "pierce",
  coreStep: 3,
  coat: "chili",
  coatStep: 2,
  drum: "refill",
  drumStep: 2,
  top: "fan",
  topStep: 1,
  upgrades: { strength: 5, magazine: 2, charges: 0 },
} as const;

/**
 * The levels with waves of chapter 5, with what a player has there: the fire power 6, the third steps of the piercing
 * stone and of the double barrel, the second steps of the chili and of the refill drum, the second step of the magazine,
 * and the fan of the first workshop. In the balance test of 2026-12-14, the bot won all games, in 60 to 110 seconds.
 * (Until 89.1, this gun had no drum and no magazine: with the weaker fan of 89.2, it lost 2 of 10 games on the stairs.)
 */
test.each(waveLevelsOf("chapter5"))(
  "the bot wins the level $id of chapter 5 with the weapons of the chapter, in at least two of three games",
  ({ level }) => {
    const seconds: number[] = [];
    const enough = winsEnough([1, 2, 3], 2, (seed) => {
      const game = playLevel("chapter5", level, seed, GUN);
      seconds.push(game.seconds);
      return game.won;
    });
    expect(enough).toBe(true);
    // A level takes some time: the bot is much faster than a player.
    expect(Math.min(...seconds)).toBeGreaterThan(50);
  },
);
