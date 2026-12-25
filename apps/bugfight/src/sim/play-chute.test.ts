import { expect, test, vi } from "vitest";
import { waveOfHazard } from "../content/campaign.ts";
import { COAL_POLLEN } from "../content/coal.ts";
import { createBot } from "./bot.ts";
import { TICKS_PER_SECOND } from "./field.ts";
import { NO_INPUT, type Input } from "./input.ts";
import { createState, type GameState } from "./state.ts";
import { step } from "./step.ts";
import { winsEnough, type Gun, toughnessOf } from "./play-testing.ts";

vi.setConfig({ testTimeout: 60_000 });

const GUN = {
  level: 6,
  barrel: "double",
  barrelStep: 3,
  core: "pierce",
  coreStep: 3,
  coat: "chili",
} as const;

/** Plays the level of the coal chute with the gun of chapter 5. */
function playCoal(seed: number, input: (state: GameState) => Input, gun: Gun = {}): GameState {
  const state = createState(seed, waveOfHazard("coal"), toughnessOf("chapter5"));
  state.round.budget = COAL_POLLEN;
  Object.assign(state.player, { primary: "seeds", weapon: "seeds", hasGas: false }, GUN, gun);
  while (state.over === null && state.tick < 130 * TICKS_PER_SECOND) step(state, input(state));
  return state;
}

// The coal chute of chapter 5 (2026-12-14). The bot won 60 of 60 games with six guns, in 81 to 98 seconds, with all 7 spots:
// it sees each lump 0.8 seconds ahead. With 0.2 seconds of delay, as a person has, it won 37 of 48, with 1 to 7 spots.
// Since 77.1, the splinters carry no resin: with splitting stones and resin, the bot got 42 to 55 % of the pollen (before 59 to
// 70 %). The mean of the three games fell from 35 % to 32 %,
// and to 29 % with 103.0 (the chili and the resin do less).
test("the bot wins the coal chute with the guns of the chapter, and gets a good part of the pollen", () => {
  const guns: Gun[] = [{}, { core: "split", coat: "resin" }, { barrel: "long" }];
  const games = guns.map((gun, index) => playCoal(index + 1, createBot(), gun));
  expect(winsEnough(games, 3, ({ over }) => over === "won")).toBe(true);
  const pollen = games.reduce((sum, { score }) => sum + score, 0) / games.length / COAL_POLLEN;
  expect(pollen).toBeGreaterThan(0.25);
  expect(pollen).toBeLessThan(0.95);
  for (const { dropped, tick } of games) {
    expect(dropped).toBeLessThanOrEqual(COAL_POLLEN);
    expect(tick / TICKS_PER_SECOND).toBeGreaterThan(70);
    expect(tick / TICKS_PER_SECOND).toBeLessThan(100);
  }
});

// The small lumps of the rain and those that roll at him: he is out after about 50 seconds.
test("a player who does nothing loses, and one who only stands and fires gets nearly no pollen", () => {
  const idle = playCoal(1, () => NO_INPUT);
  expect(idle.over).toBe("lost");
  expect(idle.tick / TICKS_PER_SECOND).toBeGreaterThan(30);
  const standing = playCoal(1, () => ({ ...NO_INPUT, fire: true }));
  expect(standing.score / COAL_POLLEN).toBeLessThan(0.15);
});
