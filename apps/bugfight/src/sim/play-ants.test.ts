import { expect, test, vi } from "vitest";
import { WAVES } from "../content/waves.ts";
import type { WeaponName } from "../content/weapons.ts";
import { createBot } from "./bot.ts";
import { NO_INPUT } from "./input.ts";
import { play, WEAPON_SEEDS } from "./play-testing.ts";

// The bot plays whole games against the waves of the ants. The games of the bot are in several files: the CI plays each file on
// one core (2026-12-15: one file of them all took 267 s of the 10 minutes that a part of the CI has).
// Each test plays whole games of up to some minutes of game time. On the computers of the CI, the
// longest games need more than the 5 seconds that a test has by default.
vi.setConfig({ testTimeout: 30_000 });

test.each(WEAPON_SEEDS)(
  "the bot wins against the carpenter ants with $weapon (seed $seed) and gets out of the way of their dives",
  ({ weapon, seed }) => {
    const { state, seconds } = play(seed, createBot(), 150, weapon, WAVES.carpenters);
    expect(state.over).toBe("won");
    // They spit and dive: the drops can come with a dive. The bot loses at most 3 spots.
    expect(state.player.spots).toBeGreaterThanOrEqual(4);
    expect(seconds).toBeGreaterThan(5);
    expect(seconds).toBeLessThan(120);
  },
);

test.each(WEAPON_SEEDS)(
  "the bot wins against the fire ants with $weapon (seed $seed): it lives through their anger",
  ({ weapon, seed }) => {
    const { state, seconds } = play(seed, createBot(), 150, weapon, WAVES.fireants);
    expect(state.over).toBe("won");
    expect(state.player.spots).toBeGreaterThanOrEqual(5);
    expect(seconds).toBeGreaterThan(15);
    expect(seconds).toBeLessThan(120);
  },
);

test.each(WEAPON_SEEDS)(
  "the bot wins against the wood ants with $weapon (seed $seed): it gets out of their fans of acid",
  ({ weapon, seed }) => {
    const { state, seconds } = play(seed, createBot(), 150, weapon, WAVES.woodants);
    expect(state.over).toBe("won");
    // Close to the block, a fan is hard to dodge: the gas is a risk against them.
    expect(state.player.spots).toBeGreaterThanOrEqual(weapon === "spray" ? 1 : 3);
    expect(seconds).toBeGreaterThan(15);
    expect(seconds).toBeLessThan(120);
  },
  30000,
);

// The columns change their paths: the bot wins most games with each weapon. In 10 games of each, it won all with the
// "Kernspucker", the dandelion and the gas, and 9 with the burning glass (its beam must stay on a moving column).
test.each(["lens", "seeds", "dandelion", "spray"] satisfies WeaponName[])(
  "the bot wins against the army ants with %s in at least two of three games: it gets out of the way of their columns",
  (weapon) => {
    const games = [1, 2, 3].map((seed) => play(seed, createBot(), 150, weapon, WAVES.armyants));
    expect(games.filter(({ state }) => state.over === "won").length).toBeGreaterThanOrEqual(2);
    for (const { seconds } of games) {
      expect(seconds).toBeGreaterThan(10);
      expect(seconds).toBeLessThan(120);
    }
  },
  60000,
);

// In 10 games of each weapon, the bot won all, in 16 to 35 seconds, and lost 0 to 2 spots.
test.each(WEAPON_SEEDS)(
  "the bot wins against the kamikaze ants with $weapon (seed $seed): it lives through their bursts",
  ({ weapon, seed }) => {
    const { state, seconds } = play(seed, createBot(), 150, weapon, WAVES.kamikazes);
    expect(state.over).toBe("won");
    expect(state.player.spots).toBeGreaterThanOrEqual(2);
    expect(seconds).toBeGreaterThan(10);
    expect(seconds).toBeLessThan(120);
  },
  30000,
);

test("a player that does nothing loses against the kamikaze ants: their dives find him", () => {
  const { state } = play(1, () => NO_INPUT, 300, "seeds", WAVES.kamikazes);
  expect(state.over).toBe("lost");
}, 30000);

// In 10 games of each weapon, the bot won all with the burning glass, the "Kernspucker" and the dandelion (it reads the
// warnings and keeps out of the rings), and 8 with the gas, which brings it close.
test.each(["lens", "seeds", "dandelion", "spray"] satisfies WeaponName[])(
  "the bot wins against the trap-jaw ants with %s in at least two of three games: it gets out of their rings",
  (weapon) => {
    const games = [1, 2, 3].map((seed) => play(seed, createBot(), 150, weapon, WAVES.trapjaws));
    expect(games.filter(({ state }) => state.over === "won").length).toBeGreaterThanOrEqual(2);
    for (const { seconds } of games) {
      expect(seconds).toBeGreaterThan(10);
      expect(seconds).toBeLessThan(120);
    }
  },
  60000,
);

test("a player that does nothing loses against the trap-jaw ants: their rings find him", () => {
  const { state } = play(1, () => NO_INPUT, 300, "seeds", WAVES.trapjaws);
  expect(state.over).toBe("lost");
}, 30000);

test("a player that does nothing loses against the army ants: their columns find him", () => {
  const { state } = play(1, () => NO_INPUT, 300, "seeds", WAVES.armyants);
  expect(state.over).toBe("lost");
}, 30000);

test("a player that does nothing loses against the wood ants: their fans find him", () => {
  const { state } = play(1, () => NO_INPUT, 300, "seeds", WAVES.woodants);
  expect(state.over).toBe("lost");
}, 30000);

test("a player that does nothing loses against the fire ants: they spit down on him", () => {
  const { state } = play(1, () => NO_INPUT, 300, "seeds", WAVES.fireants);
  expect(state.over).toBe("lost");
});

test.each(WEAPON_SEEDS)(
  "the bot wins against the leafcutter ants with $weapon (seed $seed): it shoots through their curtain of leaves",
  ({ weapon, seed }) => {
    const { state, seconds } = play(seed, createBot(), 150, weapon, WAVES.leafcutters);
    expect(state.over).toBe("won");
    expect(state.player.spots).toBeGreaterThanOrEqual(5);
    // The seeds of the dandelion fly through the leaves: it is the fastest weapon here.
    expect(seconds).toBeGreaterThan(10);
    expect(seconds).toBeLessThan(120);
  },
);
