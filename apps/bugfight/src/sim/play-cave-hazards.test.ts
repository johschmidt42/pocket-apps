import { expect, test, vi } from "vitest";
import { CAMPAIGN, waveOfHazard } from "../content/campaign.ts";
import { ORGAN, ORGAN_POLLEN } from "../content/dripstone-organ.ts";
import { CURTAIN_POLLEN, GLOW_CURTAIN } from "../content/glow-curtain.ts";
import { ECHO_LAKE, ECHO_POLLEN } from "../content/echo-lake.ts";
import { createBot } from "./bot.ts";
import { TICKS_PER_SECOND } from "./field.ts";
import { NO_INPUT, type Input } from "./input.ts";
import { createState, type GameState } from "./state.ts";
import { giveGun, type Gun } from "./play-testing.ts";
import { step } from "./step.ts";

// Each test plays whole games of more than a minute of game time.
vi.setConfig({ testTimeout: 400_000 });

/** The gear at the end of chapter 7: the fire power 9 and the third steps of the parts. */
const CHAPTER_8_GEAR: Gun = {
  level: 9,
  ...{ barrel: "double", barrelStep: 3, core: "pierce", coreStep: 3, coat: "chili", coatStep: 3 },
  ...{ drum: "refill", drumStep: 2, firefly: true, top: "fan", topStep: 3 },
  upgrades: { strength: 8, magazine: 5, charges: 0 },
};

/** The enemies are at least as tough as in chapter 7. */
const TOUGHER = CAMPAIGN.find(({ id }) => id === "chapter8")?.tougher ?? {};

function run(
  seed: number,
  hazard: "organ" | "curtain" | "echo",
  budget: number,
  control: (state: GameState) => Input,
) {
  const state = createState(seed, waveOfHazard(hazard), { budget, tougher: TOUGHER });
  Object.assign(state.player, { weapon: "seeds", primary: "seeds", hasGas: false });
  giveGun(state, CHAPTER_8_GEAR);
  let hits = 0;
  while (state.over === null && state.tick < 150 * TICKS_PER_SECOND)
    hits += step(state, control(state)).filter(({ type }) => type === "player-hit").length;
  return { state, hits, seconds: state.tick / TICKS_PER_SECOND };
}

// The bot won with the seeds 1 to 3 in 63 to 72 seconds. It lost 0 to 2 of its 7 spots, played 13 to 15 chords, and the air
// swept 240 to 252 of the 263 enemies away. It got 119 to 122 of 124 grains (2026-12-23).
test("the bot plays the dripstone organ to its last song, and a player that does nothing loses", () => {
  for (const seed of [1, 2]) {
    const bot = run(seed, "organ", ORGAN_POLLEN, createBot());
    const { organ } = bot.state.attacks;
    expect(bot.state.over).toBe("won");
    expect(bot.hits).toBeLessThanOrEqual(4);
    expect(bot.seconds).toBeGreaterThan(50);
    expect(bot.seconds).toBeLessThan(95);
    expect(organ.crystals.length).toBeGreaterThanOrEqual(ORGAN.crystals.length / 2);
    // The organ does the work.
    expect(organ.swept).toBeGreaterThan(150);
    expect(bot.state.dropped).toBeLessThanOrEqual(ORGAN_POLLEN);
  }
  const idle = run(1, "organ", ORGAN_POLLEN, () => NO_INPUT);
  expect(idle.state.over).toBe("lost");
  expect(idle.seconds).toBeGreaterThan(15);
}, 60_000);

// The bot won with the seeds 1 to 3 in about 90 seconds. It lost 1 to 3 spots, set 21 or 22 of the 31 midges free, and got 65
// to 69 of 114 grains (2026-12-23).
test("the bot flies through the glowing curtains, and a player that does nothing loses", () => {
  for (const seed of [1, 2]) {
    const bot = run(seed, "curtain", CURTAIN_POLLEN, createBot());
    expect(bot.state.over).toBe("won");
    expect(bot.hits).toBeLessThanOrEqual(5);
    expect(bot.seconds).toBeGreaterThan(65);
    expect(bot.seconds).toBeLessThan(100);
    expect(bot.state.attacks.glowCurtain.freed).toBeGreaterThanOrEqual(GLOW_CURTAIN.goal);
    expect(bot.state.dropped).toBeLessThanOrEqual(CURTAIN_POLLEN);
  }
  const idle = run(1, "curtain", CURTAIN_POLLEN, () => NO_INPUT);
  expect(idle.state.over).toBe("lost");
}, 60_000);

// The bot won with the seeds 1 to 3 in 73 to 75 seconds. It lost 0 or 1 spots and lit all 34 crystals: it sees in the dark, a
// player does not (2026-12-23).
test("the bot finds its way over the dark lake, and a player that does nothing loses", () => {
  for (const seed of [1, 2]) {
    const bot = run(seed, "echo", ECHO_POLLEN, createBot());
    expect(bot.state.over).toBe("won");
    expect(bot.hits).toBeLessThanOrEqual(4);
    expect(bot.seconds).toBeGreaterThan(60);
    expect(bot.seconds).toBeLessThan(95);
    expect(bot.state.attacks.echoLake.lit).toBeGreaterThanOrEqual(ECHO_LAKE.goal);
    expect(bot.state.dropped).toBeLessThanOrEqual(ECHO_POLLEN);
  }
  const idle = run(1, "echo", ECHO_POLLEN, () => NO_INPUT);
  expect(idle.state.over).toBe("lost");
}, 60_000);
