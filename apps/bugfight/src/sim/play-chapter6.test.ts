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
  coatStep: 3,
  drum: "refill",
  drumStep: 2,
  top: "fan",
  topStep: 2,
  upgrades: { strength: 5, magazine: 2, charges: 0 },
} as const;

/**
 * The levels with waves of chapter 6, with what a player has at its start: the end gear of chapter 5 (the third step of
 * the chili and the second step of the fan). In the balance test of 2026-12-22 (24 games of each level), the bot lost
 * 3.2 spots in a level on average, and won 19 to 24 of 24 games, in 33 to 173 seconds.
 */
test.each(waveLevelsOf("chapter6"))(
  "the bot wins the level $id of chapter 6 with the gear of the start of the chapter, in at least two of three games",
  ({ level }) => {
    const seconds: number[] = [];
    const enough = winsEnough([1, 2, 3], 2, (seed) => {
      const game = playLevel("chapter6", level, seed, GUN);
      seconds.push(game.seconds);
      return game.won;
    });
    expect(enough).toBe(true);
    // A level takes some time: the bot is much faster than a player.
    expect(Math.min(...seconds)).toBeGreaterThan(30);
  },
);
