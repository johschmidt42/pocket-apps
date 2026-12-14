import { describe, expect, test, vi } from "vitest";
import { waveOfHazard } from "../content/campaign.ts";
import { FROG_POLLEN } from "../content/frog.ts";
import { STORM_POLLEN } from "../content/storm.ts";
import { createBot } from "./bot.ts";
import { TICKS_PER_SECOND } from "./field.ts";
import { NO_INPUT, type Input } from "./input.ts";
import { winsEnough } from "./play-testing.ts";
import { createState, type GameState } from "./state.ts";
import { step } from "./step.ts";

// Whole games of the two hazard levels of the pond. Each game has about 8000 ticks.
vi.setConfig({ testTimeout: 60_000 });

const POLLEN = { frog: FROG_POLLEN, storm: STORM_POLLEN };

function playHazard(
  hazard: keyof typeof POLLEN,
  seed: number,
  input: (state: GameState) => Input,
): GameState {
  const state = createState(seed, waveOfHazard(hazard), { budget: POLLEN[hazard] });
  const gun = { level: 5, barrel: "double", core: "pierce", coreStep: 3, coat: "chili" };
  Object.assign(state.player, { weapon: "seeds", primary: "seeds", hasGas: false, ...gun });
  while (state.over === null && state.tick < 100 * TICKS_PER_SECOND) step(state, input(state));
  return state;
}

describe.each(["frog", "storm"] as const)("the hazard level %s", (hazard) => {
  test("the bot wins it, and gets a good part of the pollen, but never more than all", () => {
    const games = [1, 2, 3].map((seed) => playHazard(hazard, seed, createBot()));
    expect(winsEnough(games, 3, ({ over }) => over === "won")).toBe(true);
    const scores = games.map(({ score }) => score);
    expect(Math.min(...scores)).toBeGreaterThan(POLLEN[hazard] * 0.35);
    expect(Math.max(...scores)).toBeLessThanOrEqual(POLLEN[hazard]);
  });

  test("a player who does nothing loses before the half", () => {
    const state = playHazard(hazard, 1, () => NO_INPUT);
    expect(state.over).toBe("lost");
    expect(state.tick / TICKS_PER_SECOND).toBeLessThan(35);
    expect(state.score).toBeLessThan(POLLEN[hazard] * 0.25);
  });

  test("a player who only fires loses too, and gets little pollen", () => {
    const state = playHazard(hazard, 1, () => ({ ...NO_INPUT, fire: true }));
    expect(state.over).toBe("lost");
    expect(state.score).toBeLessThan(POLLEN[hazard] * 0.25);
  });
});
