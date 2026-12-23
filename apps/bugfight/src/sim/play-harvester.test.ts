import { expect, test, vi } from "vitest";
import { CAMPAIGN, waveOfHazard } from "../content/campaign.ts";
import { HARVESTER_POLLEN } from "../content/harvester.ts";
import { createBot } from "./bot.ts";
import { TICKS_PER_SECOND } from "./field.ts";
import { NO_INPUT, type Input } from "./input.ts";
import { createState, type GameState } from "./state.ts";
import { giveGun, type Gun } from "./play-testing.ts";
import { step } from "./step.ts";

// Each test plays whole games of more than a minute of game time.
vi.setConfig({ testTimeout: 60_000 });

/** The gear at the start of chapter 7: the gear at the end of chapter 6, and the first step of the drum. */
const CHAPTER_7_GEAR: Gun = {
  level: 7,
  ...{ barrel: "double", barrelStep: 3, core: "pierce", coreStep: 3, coat: "chili", coatStep: 3 },
  ...{ drum: "refill", drumStep: 1, firefly: true, top: "fan", topStep: 3 },
  upgrades: { strength: 6, magazine: 5, charges: 0 },
};

/** The enemies are as tough as in the campaign. */
const TOUGHER = CAMPAIGN.find(({ id }) => id === "chapter7")?.tougher ?? {};

function run(seed: number, control: (state: GameState) => Input) {
  const state = createState(seed, waveOfHazard("harvester"), {
    budget: HARVESTER_POLLEN,
    tougher: TOUGHER,
  });
  Object.assign(state.player, { weapon: "seeds", primary: "seeds", hasGas: false });
  giveGun(state, CHAPTER_7_GEAR);
  let hits = 0;
  while (state.over === null && state.tick < 120 * TICKS_PER_SECOND)
    hits += step(state, control(state)).filter(({ type }) => type === "player-hit").length;
  return { state, hits, seconds: state.tick / TICKS_PER_SECOND };
}
// With the gear of the start of chapter 7, the bot won with each of the seeds 1 to 12, in 72 to 103 seconds. It lost 1 to 6
// spots (3.3 on average). A player who does nothing loses all 7 spots after about 14 seconds (2026-12-22).
test("the bot wins the harvester with the gear of chapter 7, and a player that does nothing loses", () => {
  for (const seed of [1, 2, 3]) {
    const bot = run(seed, createBot());
    expect(bot.state.over).toBe("won");
    expect(bot.hits).toBeLessThanOrEqual(6);
    expect(bot.seconds).toBeGreaterThan(60);
    expect(bot.seconds).toBeLessThan(110);
    expect(bot.state.score).toBeGreaterThan(HARVESTER_POLLEN * 0.4);
    expect(bot.state.dropped).toBeLessThanOrEqual(HARVESTER_POLLEN);
  }
  const idle = run(1, () => NO_INPUT);
  expect(idle.state.over).toBe("lost");
  expect(idle.seconds).toBeGreaterThan(10);
});
