import { describe, expect, it, vi } from "vitest";
import { CAMPAIGN_LEVELS, wavesOfLevel } from "../content/campaign.ts";
import { createBot } from "./bot.ts";
import { TICKS_PER_SECOND } from "./field.ts";
import { playLevel, type Gun } from "./play-testing.ts";
import { createState } from "./state.ts";
import { step } from "./step.ts";

// Each test plays whole games.
vi.setConfig({ testTimeout: 60_000 });

/** A long level of chapter 3: hover flies, greenbottles, bombardiers and beetles. */
const { level } = CAMPAIGN_LEVELS.find((entry) => entry.level.id === "grill")!;

/** What a player has at the start of chapter 4. */
const GUN = { level: 5, barrel: "double", barrelStep: 3 } as const;

describe("the things of the workshops of chapter 4 in a whole level", () => {
  // Each coating on one kind of stones: all pairs take too long here (the table in `DESIGN.md` has them).
  it.each([
    { core: "pierce", coat: "chili" },
    { core: "split", coat: "resin" },
  ] as const)("the coating $coat on $core stones makes a level faster", ({ core, coat }) => {
    const play = (gun: Gun) =>
      playLevel("chapter3", level, 1, { ...GUN, core, coreStep: 3, ...gun });
    const bare = play({});
    const coated = play({ coat, coatStep: 2 });
    expect([bare.won, coated.won]).toEqual([true, true]);
    expect(coated.seconds).toBeLessThan(bare.seconds * 0.95);
  });

  it("the bot wins with the touch-me-not: its pods burst in the field", () => {
    const [first = {}, ...next] = wavesOfLevel(level);
    const state = createState(1, first, { next, drops: 1 });
    Object.assign(state.player, {
      ...{ ...GUN, core: "pierce", coat: "chili", hasGas: false, special: "balsam" },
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
