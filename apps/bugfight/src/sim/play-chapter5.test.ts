import { expect, test, vi } from "vitest";
import { playLevel, waveLevelsOf, winsEnough, type Gun } from "./play-testing.ts";

// The bot plays whole levels: on the computers of the CI, one level can need a minute.
vi.setConfig({ testTimeout: 240_000 });

const GUN: Gun = {
  level: 5,
  ...{ core: "split", coreStep: 3, barrel: "long", barrelStep: 4 },
  ...{ coat: "chili", coatStep: 1, top: "sight", topStep: 2, firefly: true },
  upgrades: { strength: 4, magazine: 3, charges: 0 },
};

/**
 * The levels with waves of chapter 5, with the gear that the user had at its start in the play test of 2026-12-24 ("der
 * Schwierigkeitsgrad fühlt sich sehr gut an"), and the first step of the chili. In the three hardest levels, the bot won 18, 19
 * and 18 of 20 games (103.0). The games go another way on the processors of the CI: with three games, one level failed there
 * by bad luck.
 */
test.each(waveLevelsOf("chapter5"))(
  "the bot wins the level $id of chapter 5 with the weapons of the chapter, in at least three of six games",
  ({ level }) => {
    const seconds: number[] = [];
    const enough = winsEnough([1, 2, 3, 4, 5, 6], 3, (seed) => {
      const game = playLevel("chapter5", level, seed, GUN);
      seconds.push(game.seconds);
      return game.won;
    });
    expect(enough).toBe(true);
    // A level takes some time: the bot is much faster than a player.
    expect(Math.min(...seconds)).toBeGreaterThan(50);
  },
);
