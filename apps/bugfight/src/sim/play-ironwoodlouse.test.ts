import { expect, test, vi } from "vitest";
import { BOSS_WAVES } from "../content/waves.ts";
import { createBot } from "./bot.ts";
import { NO_INPUT } from "./input.ts";
import { isIronOpen, isIronUntouchable, plateValue } from "./iron-armor.ts";
import { ironBossOf } from "./iron-parts.ts";
import { play, winsEnough, toughnessOf } from "./play-testing.ts";
import type { GameState } from "./state.ts";

// Each test plays whole games of up to some minutes of game time: they need more time on the computers of the CI.
vi.setConfig({ testTimeout: 60_000 });

/** The states before the fight starts. */
const ENTRANCE = ["waiting", "entering", "noticing", "rising", "roaring"];

// The Iron Woodlouse, the boss of chapter 5, with the "Kernspucker", the fire power 5 and the chili seeds (the times include
// the entrance). The numbers of the balance are in `DESIGN.md`. A long game can end in another way on the Linux of the CI:
// the test asks for 2 wins of 3 known games.
test("the bot beats the Iron Woodlouse in most games, and in each phase there is a way to do damage", () => {
  const gun = { level: 5, barrel: "double", coat: "chili", coatStep: 1 } as const;
  /** For each phase: all ticks, and the ticks in which a part of it takes more than the joints let through. */
  const ticks = new Map<number, { all: number; good: number }>();
  const bot = createBot();
  const watch = (state: GameState) => {
    const boss = ironBossOf(state);
    if (boss !== undefined && !ENTRANCE.includes(boss.state)) {
      const phase = ticks.get(boss.phase) ?? { all: 0, good: 0 };
      ticks.set(boss.phase, phase);
      phase.all += 1;
      const open =
        isIronOpen(boss) || boss.plates.some((_, plate) => plateValue(boss, plate) > 0.55);
      if (open && !isIronUntouchable(boss)) phase.good += 1;
    }
    return bot(state);
  };
  const won = (seed: number) =>
    play(seed, watch, 260, "seeds", BOSS_WAVES.ironwoodlouse, gun, toughnessOf("chapter5")).state
      .over === "won";
  expect(winsEnough([1, 3, 5], 2, won)).toBe(true);
  expect([...ticks.keys()]).toEqual([1, 2, 3, 4, 5]);
  for (const { all, good } of ticks.values()) expect(good / all).toBeGreaterThan(0.4);
});

test("a player that does nothing loses against the Iron Woodlouse", () => {
  const { state } = play(1, () => NO_INPUT, 90, "seeds", BOSS_WAVES.ironwoodlouse);
  expect(state.over).toBe("lost");
});
