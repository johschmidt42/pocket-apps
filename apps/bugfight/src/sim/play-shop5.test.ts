import { describe, expect, it, vi } from "vitest";
import { CAMPAIGN_LEVELS, wavesOfLevel } from "../content/campaign.ts";
import { CHAMPAGNE_CORK } from "../content/weapons.ts";
import { createBot } from "./bot.ts";
import { TICKS_PER_SECOND } from "./field.ts";
import { playLevel, type Gun } from "./play-testing.ts";
import { createState } from "./state.ts";
import { step } from "./step.ts";

// Each test plays whole games.
vi.setConfig({ testTimeout: 60_000 });

/** What a player has at the start of chapter 5. */
const GUN = {
  ...{ level: 6, core: "pierce", coreStep: 3 },
  ...{ barrel: "long", barrelStep: 3, firefly: true, top: "fan" },
} as const satisfies Gun;

/** A level of chapter 4 with enemies all over the field. */
const { level } = CAMPAIGN_LEVELS.find((entry) => entry.level.id === "wild-brook")!;

describe("the things of the workshops of chapter 5 in a whole game", () => {
  // Each coating on one kind of stones: all pairs take too long here (the table in `DESIGN.md` has them).
  it.each([
    { core: "pierce", coat: "chili" },
    { core: "split", coat: "resin" },
  ] as const)("the coating $coat on $core stones makes a level faster", ({ core, coat }) => {
    const play = (gun: Gun) =>
      [1, 2, 3].reduce((sum, seed) => {
        const game = playLevel("chapter4", level, seed, { ...GUN, core, ...gun });
        expect(game.won).toBe(true);
        return sum + game.seconds;
      }, 0);
    expect(play({ coat, coatStep: 2 })).toBeLessThan(play({}) * 0.95);
  });

  it("the bot wins with the champagne cork: it hits one enemy after the other", () => {
    const [first = {}, ...next] = wavesOfLevel(level);
    const state = createState(1, first, { next, drops: 1 });
    Object.assign(state.player, {
      ...{ ...GUN, coat: "chili", hasGas: false, special: "cork" },
      ...({ primary: "seeds", weapon: "seeds" } as const),
    });
    const bot = createBot({ rockets: true });
    let hits = 0;
    let bursts = 0;
    while (state.over === null && state.tick < 400 * TICKS_PER_SECOND) {
      for (const event of step(state, bot(state))) {
        if (event.type === "cork-bounce" && event.hit) hits += 1;
        if (event.type === "cork-burst") bursts += 1;
      }
    }
    expect(state.over).toBe("won");
    expect(hits).toBeGreaterThan(bursts * (CHAMPAGNE_CORK.bounces / 2));
  });
});
