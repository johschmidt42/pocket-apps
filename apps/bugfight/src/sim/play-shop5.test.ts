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
  ...{ level: 6, core: "pierce", coreStep: 3, coat: "chili", coatStep: 2 },
  ...{ barrel: "long", barrelStep: 3, drum: "finale", drumStep: 2 },
} as const satisfies Gun;

/** A level of chapter 4 with enemies all over the field. */
const { level } = CAMPAIGN_LEVELS.find((entry) => entry.level.id === "wild-brook")!;

/**
 * A level of chapter 4 with enemies that stand far apart: the damselflies. Since the wild brook has more enemies
 * (2026-12-21), the fan makes it only about 2 % faster there.
 */
const reeds = CAMPAIGN_LEVELS.find((entry) => entry.level.id === "reeds")!.level;

describe("the things of the workshops of chapter 5 in a whole game", () => {
  // The table in `DESIGN.md` has all levels and bosses. Each way is here at the place where it is the better one.
  it("the fan makes a level of chapter 4 faster", () => {
    // One game says little: the time of a level changes by 20 % from seed to seed. (Six games of each: the
    // fan needs 90 % of the time, 2026-12-23. Four games are enough, and faster on the CI.)
    const seconds = (gun: Gun) =>
      [3, 4, 5, 6].reduce((sum, seed) => {
        const game = playLevel("chapter4", reeds, seed, gun);
        expect(game.won).toBe(true);
        return sum + game.seconds;
      }, 0);
    expect(seconds({ ...GUN, top: "fan", topStep: 2 })).toBeLessThan(seconds(GUN) * 0.97);
  });

  it("the bot wins with the champagne cork: it hits one enemy after the other", () => {
    const [first = {}, ...next] = wavesOfLevel(level);
    const state = createState(1, first, { next, drops: 1 });
    Object.assign(state.player, {
      ...{ ...GUN, hasGas: false, special: "cork" },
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
