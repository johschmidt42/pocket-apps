import { expect, test, vi } from "vitest";
import { CAMPAIGN, waveOfHazard } from "../content/campaign.ts";
import { PINWHEEL, PINWHEEL_POLLEN } from "../content/pinwheel.ts";
import { createBot } from "./bot.ts";
import { TICKS_PER_SECOND } from "./field.ts";
import { NO_INPUT, type Input } from "./input.ts";
import { createState, type GameState } from "./state.ts";
import { giveGun, type Gun } from "./play-testing.ts";
import { step } from "./step.ts";

// Each test plays whole games of more than a minute of game time.
vi.setConfig({ testTimeout: 60_000 });

/** The gear of chapter 7: the fire power 7, the third steps of the parts, and the second step of the drum. */
const CHAPTER_7_GEAR: Gun = {
  level: 7,
  ...{ barrel: "double", barrelStep: 3, core: "pierce", coreStep: 3, coat: "chili", coatStep: 3 },
  ...{ drum: "refill", drumStep: 2, firefly: true, top: "fan", topStep: 3 },
  upgrades: { strength: 6, magazine: 4, charges: 0 },
};

/** The enemies are as tough as in the campaign. */
const TOUGHER = CAMPAIGN.find(({ id }) => id === "chapter7")?.tougher ?? {};

function run(seed: number, control: (state: GameState) => Input) {
  const state = createState(seed, waveOfHazard("pinwheel"), {
    budget: PINWHEEL_POLLEN,
    tougher: TOUGHER,
  });
  Object.assign(state.player, { weapon: "seeds", primary: "seeds", hasGas: false });
  giveGun(state, CHAPTER_7_GEAR);
  let hits = 0;
  let fastest = 0;
  while (state.over === null && state.tick < 130 * TICKS_PER_SECOND) {
    hits += step(state, control(state)).filter(({ type }) => type === "player-hit").length;
    fastest = Math.max(fastest, Math.abs(state.pinwheel?.speed ?? 0));
  }
  const seconds = state.tick / TICKS_PER_SECOND;
  return { state, hits, seconds, fastest, mown: state.pinwheel?.mown ?? 0 };
}

// The bot won with the seeds 1 to 3 in about 61 seconds. It lost 1 or 2 spots, and the wheel mowed 235
// of the about 250 enemies. It collected 94 to 99 of the 112 grains. A player who does nothing loses all 7 spots after 30 seconds
// (2026-12-22).
test("the bot wins the pinwheel with the gear of chapter 7, and a player that does nothing loses", () => {
  for (const seed of [1, 2]) {
    const bot = run(seed, createBot());
    expect(bot.state.over).toBe("won");
    expect(bot.hits).toBeLessThanOrEqual(4);
    expect(bot.seconds).toBeGreaterThan(45);
    expect(bot.seconds).toBeLessThan(90);
    // It drives the wheel fast, and the wheel does the work.
    expect(bot.fastest).toBeGreaterThan(PINWHEEL.gust.from);
    expect(bot.mown).toBeGreaterThanOrEqual(PINWHEEL.goal);
    expect(bot.state.score).toBeGreaterThan(PINWHEEL_POLLEN * 0.6);
    expect(bot.state.dropped).toBeLessThanOrEqual(PINWHEEL_POLLEN);
  }
  const idle = run(1, () => NO_INPUT);
  expect(idle.state.over).toBe("lost");
  expect(idle.seconds).toBeGreaterThan(20);
  expect(idle.mown).toBeLessThan(PINWHEEL.goal / 2);
});
