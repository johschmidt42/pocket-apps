import { expect, test, vi } from "vitest";
import { playLevel, waveLevelsOf, winsEnough } from "./play-testing.ts";

// The bot plays whole levels: on the computers of the CI, one level can need a minute.
vi.setConfig({ testTimeout: 400_000 });

/** The end gear of chapter 7, and the first step of the trigger from the fork of chapter 8 (the table "The difficulty rises like a saw" in CAMPAIGN.md). */
const GUN = {
  level: 9,
  barrel: "double",
  barrelStep: 3,
  core: "pierce",
  coreStep: 3,
  coat: "chili",
  coatStep: 3,
  drum: "refill",
  drumStep: 3,
  firefly: true,
  top: "fan",
  topStep: 3,
  trigger: "rapid",
  triggerStep: 1,
  upgrades: { strength: 8, magazine: 5, charges: 0 },
} as const;

test.each(waveLevelsOf("chapter8"))(
  "the bot wins the level $id of chapter 8 with the gear of the start of the chapter, in at least two of three games",
  ({ level }) => {
    const seconds: number[] = [];
    const enough = winsEnough([1, 2, 3], 2, (seed) => {
      const game = playLevel("chapter8", level, seed, GUN);
      seconds.push(game.seconds);
      return game.won;
    });
    expect(enough).toBe(true);
    // A level takes some time: the bot is much faster than a player.
    expect(Math.min(...seconds)).toBeGreaterThan(30);
  },
);
