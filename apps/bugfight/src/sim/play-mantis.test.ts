import { expect, test, vi } from "vitest";
import { BOSS_WAVES } from "../content/waves.ts";
import { createBot } from "./bot.ts";
import { NO_INPUT } from "./input.ts";
import { mantisOf } from "./mantis-lanes.ts";
import { play, winsEnough, toughnessOf } from "./play-testing.ts";
import type { GameState } from "./state.ts";

// Each test plays whole games of up to some minutes of game time: they need more time on the computers of the CI.
vi.setConfig({ testTimeout: 60_000 });

/** The gear of Seven at the start of chapter 6: the end of chapter 5. */
const GUN = {
  level: 6,
  barrel: "double",
  barrelStep: 3,
  core: "pierce",
  coreStep: 3,
  coat: "chili",
  coatStep: 3,
  firefly: true,
  top: "fan",
  topStep: 2,
  upgrades: { strength: 5, magazine: 2, charges: 0 },
} as const;

// The praying mantis, the boss of chapter 6 (the times include the entrance). The numbers of the balance are in
// `DESIGN.md`. A long game can end in another way on the Linux of the CI: the test asks for 2 wins of 3 known games.
test("the bot beats the praying mantis in most games, in 90 to 130 seconds, and sees all her phases", () => {
  const phases = new Set<number>();
  const seconds: number[] = [];
  const bot = createBot();
  const watch = (state: GameState) => {
    const boss = mantisOf(state);
    if (boss !== undefined) phases.add(boss.phase);
    return bot(state);
  };
  const won = (seed: number) => {
    const game = play(seed, watch, 200, "seeds", BOSS_WAVES.mantis, GUN, toughnessOf("chapter6"));
    seconds.push(game.seconds);
    return game.state.over === "won";
  };
  expect(winsEnough([1, 2, 3], 2, won)).toBe(true);
  expect([...phases].sort()).toEqual([1, 2, 3, 4, 5]);
  expect(Math.min(...seconds)).toBeGreaterThan(90);
  expect(Math.max(...seconds)).toBeLessThan(130);
});

test("a player that does nothing loses against the praying mantis", () => {
  const { state } = play(1, () => NO_INPUT, 90, "seeds", BOSS_WAVES.mantis);
  expect(state.over).toBe("lost");
});
