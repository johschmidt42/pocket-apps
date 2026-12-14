import { describe, expect, test, vi } from "vitest";
import { CELLAR_LAMPS } from "../content/lamps.ts";
import { WAVES, withCrawlers, type CrawlerMoves, type Wave } from "../content/waves.ts";
import { createBot } from "./bot.ts";
import { play, winsEnough, type Gun } from "./play-testing.ts";

// Whole games with the woodlice and the cockroaches of the cellar, with the weapon that Seven has in chapter 5.

vi.setConfig({ testTimeout: 60_000 });

const PIERCE: Gun = { level: 6, barrel: "double", core: "pierce", coreStep: 3 };
const SPLIT: Gun = {
  level: 6,
  barrel: "long",
  core: "split",
  coreStep: 3,
  coat: "resin",
  coatStep: 2,
};

const inCellar = (wave: Wave, moves: CrawlerMoves): Wave => ({
  ...withCrawlers(wave, moves),
  lamps: CELLAR_LAMPS.coal,
});

const STILL = { moveX: 0, moveY: 0, fire: false, weapon: null, special: false } as const;

describe("a player with the weapon of chapter 5", () => {
  test.each([
    ["woodlice", { woodlice: "break" }, PIERCE],
    ["woodlice", { woodlice: "caravans" }, SPLIT],
    ["cockroaches", { cockroaches: "mixed" }, PIERCE],
    ["cockroaches", { cockroaches: "joints" }, SPLIT],
  ] as const)("wins against the %s: %o", (choice, moves, gun) => {
    const won = winsEnough([1, 2, 3], 2, (seed) => {
      const wave = inCellar(WAVES[choice], moves);
      return play(seed, createBot(), 90, "seeds", wave, gun).state.over === "won";
    });
    expect(won).toBe(true);
  });

  test("wins against both with ants, in a place without lamps", () => {
    const wave: Wave = {
      woodlice: { count: 10, top: 250 },
      cockroaches: { count: 5 },
      ants: { ...WAVES.ants.ants!, rows: 1 },
    };
    const won = winsEnough([1, 2, 3], 2, (seed) => {
      return play(seed, createBot(), 90, "seeds", wave, PIERCE).state.over === "won";
    });
    expect(won).toBe(true);
  });

  test.each(["woodlice", "cockroaches"] as const)(
    "loses against the %s if he is idle",
    (choice) => {
      const { state } = play(1, () => STILL, 90, "seeds", inCellar(WAVES[choice], {}), PIERCE);
      expect(state.over).toBe("lost");
    },
  );
});
