import { expect, test, vi } from "vitest";
import { waveOfHazard } from "../content/campaign.ts";
import type { EnemyKindName } from "../content/enemies.ts";
import { HEAT_POLLEN } from "../content/heat.ts";
import { POISON_POLLEN } from "../content/poison.ts";
import { createBot } from "./bot.ts";
import { TICKS_PER_SECOND } from "./field.ts";
import { NO_INPUT, type Input } from "./input.ts";
import { createState, type GameState } from "./state.ts";
import { giveGun, type Gun } from "./play-testing.ts";
import { step } from "./step.ts";

// Each test plays whole games of more than a minute of game time.
vi.setConfig({ testTimeout: 60_000 });

/**
 * The gear at the start of chapter 6: the gear at the end of chapter 5 (the fire power 6, the third steps of the stones,
 * the barrel and the coating, the second step of the attachment) and the little firefly.
 */
const CHAPTER_6_GEAR: Gun = {
  level: 6,
  ...{ barrel: "double", barrelStep: 3, core: "pierce", coreStep: 3, coat: "chili", coatStep: 3 },
  ...{ firefly: true, top: "fan", topStep: 2 },
  upgrades: { strength: 5, magazine: 2, charges: 0 },
};

/**
 * The enemies of the tests: a little tougher than in chapter 5 (1.1 times its `tougher` values). Chapter 6 has no own
 * values yet.
 */
const TOUGHER: Partial<Record<EnemyKindName, number>> = {
  ...{ ant: 5.6, fireant: 5.6, carpenter: 5.2, hoverfly: 3 },
  ...{ mosquito: 5, fruitfly: 3, housefly: 2.3, aphid: 3 },
};

function run(hazard: "poison" | "heat", pollen: number, control: (state: GameState) => Input) {
  const state = createState(1, waveOfHazard(hazard), { budget: pollen, tougher: TOUGHER });
  Object.assign(state.player, { weapon: "seeds", primary: "seeds", hasGas: false });
  giveGun(state, CHAPTER_6_GEAR);
  let hits = 0;
  while (state.over === null && state.tick < 120 * TICKS_PER_SECOND)
    hits += step(state, control(state)).filter(({ type }) => type === "player-hit").length;
  return { state, hits, seconds: state.tick / TICKS_PER_SECOND };
}

// With the gear of the start of chapter 6, the bot won both levels in 72 to 80 seconds with the seeds 1 to 3. In the
// poison, it lost at most 1 spot, and the poison killed 83 to 99 pests. In the heat, it lost at most 2 spots, it burst
// all drops but one, and the sun killed 5 to 8 guests. It collected 60 to 71 of the about 100 grains. A player who does
// nothing loses all 7 spots: after 50 seconds in the poison, after 59 seconds in the heat (2026-12-21).
test.each([
  ["poison", POISON_POLLEN],
  ["heat", HEAT_POLLEN],
] as const)(
  "the bot wins the %s with the gear of chapter 6, and a player that does nothing loses",
  (hazard, pollen) => {
    const bot = run(hazard, pollen, createBot());
    expect(bot.state.over).toBe("won");
    expect(bot.hits).toBeLessThanOrEqual(3);
    expect(bot.seconds).toBeLessThan(85);
    expect(bot.state.score).toBeGreaterThan(pollen * 0.45);
    expect(bot.state.dropped).toBeLessThanOrEqual(pollen);
    const idle = run(hazard, pollen, () => NO_INPUT);
    expect(idle.state.over).toBe("lost");
    expect(idle.seconds).toBeGreaterThan(40);
  },
);
