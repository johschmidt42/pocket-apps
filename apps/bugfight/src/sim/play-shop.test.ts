import { describe, expect, it, vi } from "vitest";
import { CAMPAIGN_LEVELS, wavesOfLevel } from "../content/campaign.ts";
import { createBot } from "./bot.ts";
import { TICKS_PER_SECOND } from "./field.ts";
import { playLevel } from "./play-testing.ts";
import { createState } from "./state.ts";
import { step } from "./step.ts";

// Each test plays whole games.
vi.setConfig({ testTimeout: 60_000 });

/** A long level of chapter 3: hover flies, greenbottles, bombardiers and beetles. */
const { level } = CAMPAIGN_LEVELS.find((entry) => entry.level.id === "grill")!;

/** What a player has at the start of chapter 4. */
const GUN = { level: 5, barrel: "double" } as const;

describe("the things of the workshops of chapter 4 in a whole level", () => {
  // A player with 3 steps of the piercing stones starts again at step 1: the new stones must not feel like a step back.
  it("the first step of the chili and of the resin stones is about as fast as three steps of the piercing ones", () => {
    const secondsWith = (gun: Parameters<typeof playLevel>[3]) => {
      const games = [1, 2].map((seed) => playLevel("chapter3", level, seed, { ...GUN, ...gun }));
      expect(games.every(({ won }) => won)).toBe(true);
      return games.reduce((sum, { seconds }) => sum + seconds, 0);
    };
    const pierce = secondsWith({ core: "pierce", coreStep: 3 });
    for (const core of ["chili", "resin"] as const) {
      expect(secondsWith({ core, coreStep: 1 })).toBeLessThan(pierce * 1.2);
    }
  });

  it("the bot wins with the touch-me-not: the pods burst one after the other", () => {
    const [first = {}, ...next] = wavesOfLevel(level);
    const state = createState(1, first, { next, drops: 1 });
    Object.assign(state.player, {
      ...{ ...GUN, core: "chili", hasGas: false, special: "balsam" },
      ...({ primary: "seeds", weapon: "seeds" } as const),
    });
    const bot = createBot({ rockets: true });
    const chains: number[] = [];
    while (state.over === null && state.tick < 400 * TICKS_PER_SECOND) {
      for (const event of step(state, bot(state))) {
        if (event.type === "pod-burst") chains.push(event.chain);
      }
    }
    expect(state.over).toBe("won");
    expect(Math.max(...chains)).toBeGreaterThan(1);
  });
});
