import { expect, test, vi } from "vitest";
import { BOSS_WAVES } from "../content/waves.ts";
import { createBot } from "./bot.ts";
import { greatWeaverOf } from "./greatweaver-web.ts";
import { NO_INPUT } from "./input.ts";
import { play, winsEnough, toughnessOf } from "./play-testing.ts";
import type { GameState } from "./state.ts";

// Each test plays whole games of up to some minutes of game time: they need more time on the computers of the CI.
vi.setConfig({ testTimeout: 400_000 });

/** The gear of Seven before the boss of chapter 8: the last step of each part. */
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

// The Great Weaver, the boss of chapter 8 (the times include the entrance). The numbers of the balance are in `DESIGN.md`. A
// long game can end in another way on the Linux of the CI: the test asks for 2 wins of 3 known games.
test("the bot beats the Great Weaver in most games, in 110 to 210 seconds, and sees all her phases", () => {
  const phases = new Set<number>();
  const states = new Set<string>();
  const seconds: number[] = [];
  const won = (seed: number) => {
    const bot = createBot();
    const watch = (state: GameState) => {
      const boss = greatWeaverOf(state);
      if (boss !== undefined) {
        phases.add(boss.phase);
        states.add(boss.state);
      }
      return bot(state);
    };
    const game = play(
      seed,
      watch,
      240,
      "seeds",
      BOSS_WAVES.greatweaver,
      GUN,
      toughnessOf("chapter8"),
    );
    if (game.state.over === "won") seconds.push(game.seconds);
    return game.state.over === "won";
  };
  expect(winsEnough([1, 3, 4], 2, won)).toBe(true);
  expect([...phases].sort()).toEqual([1, 2, 3, 4, 5]);
  // The bot cuts her web: she breaks in.
  expect(states).toContain("hanging");
  expect(Math.min(...seconds)).toBeGreaterThan(110);
  expect(Math.max(...seconds)).toBeLessThan(210);
});

test("a player that does nothing loses against the Great Weaver", () => {
  const { state } = play(1, () => NO_INPUT, 90, "seeds", BOSS_WAVES.greatweaver);
  expect(state.over).toBe("lost");
});
