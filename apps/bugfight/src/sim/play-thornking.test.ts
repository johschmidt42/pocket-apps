import { expect, test, vi } from "vitest";
import { BOSS_WAVES } from "../content/waves.ts";
import { createBot } from "./bot.ts";
import { NO_INPUT } from "./input.ts";
import { play, toughnessOf, winsEnough } from "./play-testing.ts";
import type { GameState } from "./state.ts";
import { thornKingOf } from "./thornking-body.ts";

// Each test plays whole games of up to some minutes of game time: they need more time on the computers of the CI.
vi.setConfig({ testTimeout: 400_000 });

/** The gear of Seven after chapter 7: fire power 8 and the last step of each part. */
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
  upgrades: { strength: 8, magazine: 5, charges: 0 },
} as const;

// The Thorn King, the boss of chapter 9. The numbers of the balance are in `DESIGN.md`. A long game can end in another way on
// the Linux of the CI: the test asks for 2 wins of 3 known games.
test("the bot beats the Thorn King in most games, in 130 to 220 seconds, and sees all his phases", () => {
  const phases = new Set<number>();
  const seconds: number[] = [];
  const won = (seed: number) => {
    const bot = createBot();
    const watch = (state: GameState) => {
      const boss = thornKingOf(state);
      if (boss !== undefined) phases.add(boss.phase);
      return bot(state);
    };
    const game = play(seed, watch, 240, "seeds", BOSS_WAVES.thornking, GUN, {
      ...toughnessOf("chapter9"),
      drops: 1,
    });
    if (game.state.over === "won") seconds.push(game.seconds);
    return game.state.over === "won";
  };
  expect(winsEnough([1, 2, 3], 2, won)).toBe(true);
  expect([...phases].sort()).toEqual([1, 2, 3, 4, 5]);
  expect(Math.min(...seconds)).toBeGreaterThan(130);
  expect(Math.max(...seconds)).toBeLessThan(220);
});

test("a player that does nothing loses against the Thorn King", () => {
  const { state } = play(1, () => NO_INPUT, 90, "seeds", BOSS_WAVES.thornking);
  expect(state.over).toBe("lost");
});
