import { expect, test, vi } from "vitest";
import { playLevel, waveLevelsOf, winsEnough } from "./play-testing.ts";

// The bot plays whole levels: on the computers of the CI, one level can need a minute.
vi.setConfig({ testTimeout: 120_000 });

/** The end gear of chapter 6, and the first step of the drum from the fork of chapter 7 (the table "The difficulty rises like a saw" in CAMPAIGN.md). */
const GUN = {
  level: 7,
  barrel: "double",
  barrelStep: 3,
  core: "pierce",
  coreStep: 3,
  coat: "chili",
  coatStep: 3,
  drum: "refill",
  drumStep: 1,
  firefly: true,
  top: "fan",
  topStep: 3,
  upgrades: { strength: 6, magazine: 5, charges: 0 },
} as const;

test.each(waveLevelsOf("chapter7"))(
  "the bot wins the level $id of chapter 7 with the gear of the start of the chapter, in at least two of three games",
  ({ level }) => {
    const seconds: number[] = [];
    const enough = winsEnough([1, 2, 3], 2, (seed) => {
      const game = playLevel("chapter7", level, seed, GUN);
      seconds.push(game.seconds);
      return game.won;
    });
    expect(enough).toBe(true);
    // A level takes some time: the bot is much faster than a player.
    expect(Math.min(...seconds)).toBeGreaterThan(30);
  },
);
