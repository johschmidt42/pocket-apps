import { expect, test, vi } from "vitest";
import { waveOfHazard } from "../content/campaign.ts";
import { PEARL_POLLEN } from "../content/pearl.ts";
import { createBot } from "./bot.ts";
import { TICKS_PER_SECOND } from "./field.ts";
import { NO_INPUT, type Input } from "./input.ts";
import { createState, type GameState } from "./state.ts";
import { step } from "./step.ts";
import { winsEnough } from "./play-testing.ts";

vi.setConfig({ testTimeout: 60_000 });

/** Plays the level of the water pearl with the gun of chapter 4. */
function playPearl(seed: number, input: (state: GameState) => Input, fires = true): GameState {
  const state = createState(seed, waveOfHazard("pearl"));
  state.round.budget = PEARL_POLLEN;
  Object.assign(state.player, { primary: "seeds", weapon: "seeds", hasGas: false });
  Object.assign(state.player, {
    level: 5,
    barrel: "double",
    core: "pierce",
    coreStep: 3,
    coat: "chili",
  });
  while (state.over === null && state.tick < 160 * TICKS_PER_SECOND) {
    const wish = input(state);
    step(state, fires ? wish : { ...wish, fire: false });
  }
  return state;
}

// The water pearl of chapter 4 (2026-12-14). The bot won 30 of 30 games (10 each with the double, the long and the double
// barrel with piercing stones), in 100 to 128 seconds, with 4 to 7 of 7 spots. It got 60 to 66 % of the pollen: it cleared
// one or two of the four pictures.
test("the bot wins the water pearl with the gun of the chapter, and gets a good part of the pollen", () => {
  const games = [1, 2, 3].map((seed) => playPearl(seed, createBot()));
  expect(winsEnough(games, 3, ({ over }) => over === "won")).toBe(true);
  const pollen = games.reduce((sum, { score }) => sum + score, 0) / games.length / PEARL_POLLEN;
  expect(pollen).toBeGreaterThan(0.45);
  expect(pollen).toBeLessThan(0.95);
  for (const { dropped, tick } of games) {
    expect(dropped).toBeLessThanOrEqual(PEARL_POLLEN);
    expect(tick / TICKS_PER_SECOND).toBeLessThan(132);
  }
});

// Each pearl that he does not catch costs a spot: he is out after about 50 seconds. One who only stands and fires lives 10
// seconds longer, and his stones break few plants.
test("a player who does nothing loses, also one who stands and fires", () => {
  const idle = playPearl(1, () => NO_INPUT);
  expect(idle.over).toBe("lost");
  expect(idle.tick / TICKS_PER_SECOND).toBeGreaterThan(30);
  const standing = playPearl(1, () => ({ ...NO_INPUT, fire: true }));
  expect(standing.over).toBe("lost");
  expect(standing.score / PEARL_POLLEN).toBeLessThan(0.2);
});

test("the pearl is the strong tool: a bot that never fires still gets a good part of the pollen", () => {
  const calm = playPearl(2, createBot(), false);
  expect(calm.over).toBe("won");
  expect(calm.score / PEARL_POLLEN).toBeGreaterThan(0.25);
});
