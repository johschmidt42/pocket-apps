import { eggsOf } from "./egg-thieves.ts";
import { expect, test, vi } from "vitest";
import { CAMPAIGN_LEVELS, waveOfHazard, wavesOfLevel } from "../content/campaign.ts";
import { POPCORN_POLLEN } from "../content/popcorn.ts";
import { SWATTER_POLLEN } from "../content/swatter.ts";
import { createBot } from "./bot.ts";
import type { SimEvent } from "./events.ts";
import { TICKS_PER_SECOND } from "./field.ts";
import { NO_INPUT, type Input } from "./input.ts";
import { createState, type GameState } from "./state.ts";
import { step } from "./step.ts";
import { play } from "./play-testing.ts";

// Each test plays whole games of up to some minutes of game time. On the computers of the CI, the
// longest games need more than the 5 seconds that a test has by default.
vi.setConfig({ testTimeout: 60_000 });

// The nuptial flight of chapter 1: the bot shoots the swarms and gets out of their way. With the "Kernspucker" and no
// upgrade, it hit 138 of 177 members and 10 of 19 swarms whole, collected about 50 grains of pollen and lost 1 spot.
// A player who does nothing died after about 66 seconds: the columns fall at him. (At the place 8 of the chapter, with
// denser and faster swarms, the bot lost 5 spots: too hard for the place 3, 2026-12-10.) One seed is enough: the
// swarms come by a fixed list, and the bot played the same game with each of 6 seeds (only the pollen of the males
// differed).
test("the bot wins the nuptial flight with the Kernspucker, and a player that does nothing loses", () => {
  const level = CAMPAIGN_LEVELS.find((entry) => entry.level.id === "nuptial-flight")?.level;
  if (level === undefined) throw new Error("No nuptial flight.");
  const [wave = {}] = wavesOfLevel(level);
  const won = play(1, createBot(), 90, "seeds", wave);
  expect(won.state.over).toBe("won");
  expect(won.state.player.spots).toBeGreaterThanOrEqual(5);
  // Since the pollen of the level is fixed (60 grains, 2026-12-12), the bot collects only about 20 of them.
  expect(won.state.score).toBeGreaterThan(10);
  expect(play(1, () => NO_INPUT, 90, "seeds", wave).state.over).toBe("lost");
});

// The honey chamber of chapter 1: the bot dodges the drops of honey and shoots the honeypot ants. With the "Kernspucker"
// and the fire power 2 to 3 (the strength of a player at this place), it killed 16 to 18 of 35 ants, collected about 36
// grains of pollen and lost 4 to 5 spots (it dodges much better than a person). With the fire power 1, it lost. A
// player who does nothing died after about 34 seconds: the drops fall on him. (The first numbers, where the bot lost at
// most 1 spot, were much too easy for the user, 2026-12-10.)
test("the bot wins the honey chamber with the Kernspucker, and a player that does nothing loses", () => {
  const level = CAMPAIGN_LEVELS.find((entry) => entry.level.id === "honey-chamber")?.level;
  if (level === undefined) throw new Error("No honey chamber.");
  const [wave = {}] = wavesOfLevel(level);
  const won = play(2, createBot(), 100, "seeds", wave, { level: 3 });
  expect(won.state.over).toBe("won");
  expect(won.state.player.spots).toBeGreaterThanOrEqual(2);
  // The bot does not chase the pollen: it collects only about 10 of the 70 grains.
  expect(won.state.score).toBeGreaterThan(5);
  expect(play(1, () => NO_INPUT, 100, "seeds", wave).state.over).toBe("lost");
});

// The puffballs of chapter 2: the bot keeps out of their way and shoots some of them. At the place of the level, a player
// has the fire power 3, a piercing stone and a double barrel: the bot shot about half of them and lost no spot (2026-12-13).
// A player who does nothing lost 3 of 7 spots, and gets no pollen.
test("the bot wins the puffballs, and a player that does nothing loses spots and gets no pollen", () => {
  const level = CAMPAIGN_LEVELS.find((entry) => entry.level.id === "puffballs")?.level;
  if (level === undefined) throw new Error("No puffballs.");
  const [wave = {}] = wavesOfLevel(level);
  const won = play(2, createBot(), 80, "seeds", wave, { level: 3 });
  expect(won.state.over).toBe("won");
  expect(won.state.player.spots).toBeGreaterThanOrEqual(3);
  expect(won.state.score).toBeGreaterThan(3);
  const idle = play(1, () => NO_INPUT, 80, "seeds", wave).state;
  expect(idle.player.spots).toBeLessThan(6);
  expect(idle.score).toBe(0);
});

// The egg thieves of chapter 2: the bot shoots them, picks up the eggs and brings them back. With the fire power of the
// level, the thieves took 10 eggs, and the bot saved all but one. With the fire power 1, it lost all eggs: but it did
// not die (2026-12-13). A player who does nothing dies: the thieves hunt him when there is no egg to take.
test("the bot saves most eggs from the egg thieves, and a player that does nothing loses", () => {
  const level = CAMPAIGN_LEVELS.find((entry) => entry.level.id === "egg-thieves")?.level;
  if (level === undefined) throw new Error("No egg thieves.");
  const [wave = {}] = wavesOfLevel(level);
  const state = createState(1, wave);
  Object.assign(state.player, { weapon: "seeds", primary: "seeds", level: 4 });
  Object.assign(state.player, { barrel: "double", barrelStep: 2, core: "pierce", coreStep: 2 });
  const bot = createBot();
  while (state.over === null && state.tick < 90 * TICKS_PER_SECOND) step(state, bot(state));
  expect(state.over).toBe("won");
  expect(eggsOf(state).filter((egg) => egg.state === "open").length).toBeGreaterThan(5);
  expect(play(1, () => NO_INPUT, 80, "seeds", wave).state.over).toBe("lost");
});

// The two hazard levels of the picnic (chapter 3). With the fire power of these tests, the bot lost no spot in both, and
// none to three of the five muffins. A player who does nothing loses his 7 spots after 57 of 60 and 46 of 72 seconds
// (2026-12-14, after the user found the popcorn too easy).
test.each([
  ["swatter", SWATTER_POLLEN],
  ["popcorn", POPCORN_POLLEN],
] as const)(
  "the bot wins the %s, and a player that does nothing loses spots",
  (hazard, pollen) => {
    const run = (control: (state: GameState) => Input) => {
      const state = createState(1, waveOfHazard(hazard));
      state.round.budget = pollen;
      Object.assign(state.player, { weapon: "seeds", primary: "seeds", level: 5 });
      Object.assign(state.player, { barrel: "double", barrelStep: 3, core: "pierce", coreStep: 2 });
      const events: SimEvent[] = [];
      while (state.over === null && state.tick < 90 * TICKS_PER_SECOND)
        events.push(...step(state, control(state)));
      return {
        state,
        count: (type: SimEvent["type"]) => events.filter((e) => e.type === type).length,
      };
    };
    const bot = run(createBot());
    expect(bot.state.over).toBe("won");
    expect(bot.state.player.spots).toBeGreaterThanOrEqual(5);
    expect(bot.state.tick / TICKS_PER_SECOND).toBeLessThan(76);
    expect(bot.state.dropped).toBeGreaterThan(pollen * 0.5);
    expect(bot.state.dropped).toBeLessThanOrEqual(pollen);
    expect(bot.count("fly-squashed") + bot.count("muffin-saved")).toBeGreaterThanOrEqual(2);
    const idle = run(() => NO_INPUT).state;
    expect(idle.player.spots).toBeLessThan(4);
    expect(idle.tick / TICKS_PER_SECOND).toBeGreaterThan(45);
  },
  60000,
);

// The ball rollers of chapter 2: the bot pushes the balls back over their beetles. With the fire power of the level, it lost
// 1 of 7 spots, rolled over 20 of the 35 beetles and shot 7 (2026-12-13). A player who does nothing died after 38 seconds.
// One who stays in his place and only shoots lost 4 spots: the small balls out of the sides come under his stones.
test("the bot wins the ball rollers, and a player that does nothing loses", () => {
  const level = CAMPAIGN_LEVELS.find((entry) => entry.level.id === "ball-rollers")?.level;
  if (level === undefined) throw new Error("No ball rollers.");
  const [wave = {}] = wavesOfLevel(level);
  const run = (control: (state: GameState) => Input) => {
    const state = createState(1, wave);
    state.round.budget = level.pollen;
    Object.assign(state.player, { weapon: "seeds", primary: "seeds", level: 4 });
    Object.assign(state.player, { barrel: "double", barrelStep: 2, core: "pierce", coreStep: 2 });
    let bowled = 0;
    while (state.over === null && state.tick < 90 * TICKS_PER_SECOND) {
      bowled += step(state, control(state)).filter(({ type }) => type === "bowled").length;
    }
    return { state, bowled };
  };
  const bot = run(createBot());
  expect(bot.state.over).toBe("won");
  expect(bot.state.player.spots).toBeGreaterThanOrEqual(3);
  expect(bot.bowled).toBeGreaterThan(12);
  const idle = run(() => NO_INPUT).state;
  expect(idle.over).toBe("lost");
  expect(idle.tick / TICKS_PER_SECOND).toBeGreaterThan(25);
  expect(run(() => ({ ...NO_INPUT, fire: true })).state.player.spots).toBeLessThan(6);
});

// The flood of chapter 1: the bot flies out of the jets and shoots the rafts. With the "Kernspucker", it won with each
// fire power: with 1, it lost 4 of 7 spots, with 2 (a player at this place), 3 spots, with 3, 1 spot. It shot 10 to 14
// of the 20 rafts. (The first numbers, with 24 jets and calm ants, cost it at most 1 spot: too easy.) A player who does
// nothing died after about 15 seconds.
test("the bot wins the flood with the Kernspucker, and a player that does nothing loses", () => {
  const level = CAMPAIGN_LEVELS.find((entry) => entry.level.id === "flood")?.level;
  if (level === undefined) throw new Error("No flood.");
  const [wave = {}] = wavesOfLevel(level);
  const won = play(2, createBot(), 80, "seeds", wave, { level: 2 });
  expect(won.state.over).toBe("won");
  expect(won.state.player.spots).toBeGreaterThanOrEqual(2);
  expect(won.state.score).toBeGreaterThan(5);
  expect(play(1, () => NO_INPUT, 80, "seeds", wave).state.over).toBe("lost");
});
