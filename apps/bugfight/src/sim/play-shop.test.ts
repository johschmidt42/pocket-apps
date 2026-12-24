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
const GUN = { level: 5, barrel: "double", barrelStep: 3, core: "pierce", coreStep: 3 } as const;

/**
 * A level of chapter 4 with enemies that stand far apart: the damselflies. Since the wild brook has more enemies
 * (2026-12-21), the fan makes it only about 2 % faster there.
 */
const reeds = CAMPAIGN_LEVELS.find((entry) => entry.level.id === "reeds")!.level;

describe("the things of the workshops of chapter 4 in a whole level", () => {
  // The table in `DESIGN.md` has all levels and bosses. Each way is here at the place where it is the better one.
  // The fan is faster in each of the first six games (2026-12-24: 5 to 22 %). Two games are enough, each as its own
  // test: a computer of the CI needs up to ten times as long.
  it.each([2, 4])("the fan makes a level of chapter 4 faster (game %i)", (seed) => {
    const bare = playLevel("chapter4", reeds, seed, GUN);
    const fan = playLevel("chapter4", reeds, seed, { ...GUN, top: "fan", topStep: 2 });
    expect([bare.won, fan.won]).toEqual([true, true]);
    expect(fan.seconds).toBeLessThan(bare.seconds * 0.95);
  });

  it("the bot wins with the touch-me-not: its pods burst in the field", () => {
    const [first = {}, ...next] = wavesOfLevel(level);
    const state = createState(1, first, { next, drops: 1 });
    Object.assign(state.player, {
      ...{ ...GUN, hasGas: false, special: "balsam" },
      ...({ primary: "seeds", weapon: "seeds" } as const),
    });
    const bot = createBot({ rockets: true });
    let bursts = 0;
    while (state.over === null && state.tick < 400 * TICKS_PER_SECOND) {
      for (const event of step(state, bot(state))) {
        if (event.type === "pod-burst") bursts += 1;
      }
    }
    expect(state.over).toBe("won");
    expect(bursts).toBeGreaterThan(0);
  });
});
