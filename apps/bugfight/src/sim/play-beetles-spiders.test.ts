import { expect, test, vi } from "vitest";
import { WAVES } from "../content/waves.ts";
import { createBot } from "./bot.ts";
import { NO_INPUT } from "./input.ts";
import { play, WEAPON_SEEDS } from "./play-testing.ts";

// The bot plays whole games against the waves of the crawlers and the beetles: caterpillars, spiders, earwigs, beetles and ladybugs. The games of the bot are in several files: the CI plays each file on
// one core (2026-12-15: one file of them all took 267 s of the 10 minutes that a part of the CI has).
// Each test plays whole games of up to some minutes of game time. On the computers of the CI, the
// longest games need more than the 5 seconds that a test has by default.
vi.setConfig({ testTimeout: 30_000 });

test.each(WEAPON_SEEDS)(
  "the bot wins against the harlequin ladybugs with $weapon (seed $seed): it leaves the line of each burst",
  ({ weapon, seed }) => {
    const { state, seconds } = play(seed, createBot(), 150, weapon, WAVES.harlequins);
    expect(state.over).toBe("won");
    expect(state.player.spots).toBeGreaterThanOrEqual(5);
    expect(seconds).toBeGreaterThan(8);
    expect(seconds).toBeLessThan(60);
  },
);

test.each(WEAPON_SEEDS)(
  "the bot wins against the rose chafers with $weapon (seed $seed): it leaves each drop, and the lens takes the gas",
  ({ weapon, seed }) => {
    const { state, seconds } = play(seed, createBot(), 150, weapon, WAVES.chafers);
    expect(state.over).toBe("won");
    expect(state.player.spots).toBeGreaterThanOrEqual(5);
    expect(seconds).toBeGreaterThan(5);
    expect(seconds).toBeLessThan(120);
  },
);

test.each(WEAPON_SEEDS)(
  "the bot wins against the caterpillars with $weapon (seed $seed) and leaves the circle of each burst",
  ({ weapon, seed }) => {
    const { state, seconds } = play(seed, createBot(), 150, weapon, WAVES.caterpillars);
    expect(state.over).toBe("won");
    expect(state.player.spots).toBe(7);
    expect(seconds).toBeGreaterThan(5);
    expect(seconds).toBeLessThan(120);
  },
);

test.each(WEAPON_SEEDS)(
  "the bot wins against the earwigs with $weapon (seed $seed): it takes the gas for the armor, and leaves each line",
  ({ weapon, seed }) => {
    const { state, seconds } = play(seed, createBot(), 150, weapon, WAVES.earwigs);
    expect(state.over).toBe("won");
    expect(state.player.spots).toBe(7);
    expect(seconds).toBeGreaterThan(5);
    expect(seconds).toBeLessThan(120);
  },
);

test.each(WEAPON_SEEDS)(
  "the bot wins against the rhinoceros beetles with $weapon (seed $seed): it takes the stones for the armor",
  ({ weapon, seed }) => {
    const { state, seconds } = play(seed, createBot(), 150, weapon, WAVES.beetles);
    expect(state.over).toBe("won");
    expect(state.player.spots).toBeGreaterThan(3);
    expect(seconds).toBeGreaterThan(8);
    expect(seconds).toBeLessThan(120);
  },
);

test.each(WEAPON_SEEDS)(
  "the bot wins against the bombardier beetles with $weapon (seed $seed) and gets out of the way of each fan",
  ({ weapon, seed }) => {
    const { state, seconds } = play(seed, createBot(), 150, weapon, WAVES.bombardiers);
    expect(state.over).toBe("won");
    expect(state.player.spots).toBe(7);
    expect(seconds).toBeGreaterThan(4);
    expect(seconds).toBeLessThan(120);
  },
);

test.each(WEAPON_SEEDS)(
  "the bot wins against the stink bugs with $weapon (seed $seed) and keeps out of the stink clouds",
  ({ weapon, seed }) => {
    const { state, seconds } = play(seed, createBot(), 150, weapon, WAVES.stinkbugs);
    expect(state.over).toBe("won");
    expect(state.player.spots).toBe(7);
    expect(seconds).toBeGreaterThan(8);
    expect(seconds).toBeLessThan(120);
  },
);

test.each(WEAPON_SEEDS)(
  "the bot wins against the orb weavers with $weapon (seed $seed): it opens their webs and gets out of each bite",
  ({ weapon, seed }) => {
    const { state, seconds } = play(seed, createBot(), 150, weapon, WAVES.weavers);
    expect(state.over).toBe("won");
    expect(state.player.spots).toBeGreaterThan(4);
    expect(seconds).toBeGreaterThan(8);
    expect(seconds).toBeLessThan(120);
  },
);

test("a player that does nothing loses against the orb weavers: they bite him, and the ants spit", () => {
  const { state } = play(1, () => NO_INPUT, 600, "seeds", WAVES.weavers);
  expect(state.over).toBe("lost");
});

test("a player that does nothing loses against the stink bugs: the clouds take his spots", () => {
  const { state } = play(1, () => NO_INPUT, 300, "seeds", WAVES.stinkbugs);
  expect(state.over).toBe("lost");
});

test.each(WEAPON_SEEDS)(
  "the bot wins against the processionary caterpillars with $weapon (seed $seed): it keeps away from the chains, but their hairs can hit it",
  ({ weapon, seed }) => {
    const { state, seconds } = play(seed, createBot(), 150, weapon, WAVES.processionaries);
    expect(state.over).toBe("won");
    expect(state.player.spots).toBeGreaterThanOrEqual(2);
    expect(seconds).toBeGreaterThan(10);
    expect(seconds).toBeLessThan(120);
  },
);

test.each(WEAPON_SEEDS)(
  "the bot wins against the peacock caterpillars with $weapon (seed $seed): it keeps away from their rings of spines",
  ({ weapon, seed }) => {
    const { state, seconds } = play(seed, createBot(), 150, weapon, WAVES.peacocks);
    expect(state.over).toBe("won");
    expect(state.player.spots).toBeGreaterThanOrEqual(3);
    expect(seconds).toBeGreaterThan(15);
    expect(seconds).toBeLessThan(120);
  },
);

test("a player that does nothing loses against the peacock caterpillars: their spines find him", () => {
  const { state } = play(1, () => NO_INPUT, 120, "seeds", WAVES.peacocks);
  expect(state.over).toBe("lost");
});

test.each(WEAPON_SEEDS)(
  "the bot wins against the wasp spiders with $weapon (seed $seed): it lures them out of the band",
  ({ weapon, seed }) => {
    const { state, seconds } = play(seed, createBot(), 150, weapon, WAVES.argiopes);
    expect(state.over).toBe("won");
    expect(state.player.spots).toBeGreaterThanOrEqual(5);
    expect(seconds).toBeGreaterThan(10);
    expect(seconds).toBeLessThan(120);
  },
);

test("a player that does nothing loses against the wasp spiders: they bite him, and the ants spit", () => {
  const { state } = play(1, () => NO_INPUT, 600, "seeds", WAVES.argiopes);
  expect(state.over).toBe("lost");
});

// The spiderlings drop no loot (the user's choice: no farming). Without capsules from them, the burning glass and the
// dandelion stay weak, and the bot does not win against the mothers with them. The Kernspucker and the gas win.
test.each(WEAPON_SEEDS.filter(({ weapon }) => weapon === "seeds" || weapon === "spray"))(
  "the bot wins against the spider mothers with $weapon (seed $seed): it shoots the egg sacs and the broods",
  ({ weapon, seed }) => {
    const { state, seconds } = play(seed, createBot(), 150, weapon, WAVES.mothers);
    expect(state.over).toBe("won");
    expect(state.player.spots).toBeGreaterThanOrEqual(5);
    expect(seconds).toBeGreaterThan(10);
    expect(seconds).toBeLessThan(120);
  },
);

test("a player that does nothing loses against the spider mothers: the broods find him", () => {
  const { state } = play(1, () => NO_INPUT, 120, "seeds", WAVES.mothers);
  expect(state.over).toBe("lost");
});

test.each(WEAPON_SEEDS)(
  "the bot wins against the mortar beetles with $weapon (seed $seed): it gets out of the rings",
  ({ weapon, seed }) => {
    const { state, seconds } = play(seed, createBot(), 150, weapon, WAVES.mortars);
    expect(state.over).toBe("won");
    expect(state.player.spots).toBeGreaterThanOrEqual(4);
    expect(seconds).toBeGreaterThan(8);
    expect(seconds).toBeLessThan(120);
  },
);

test("a player that does nothing loses against the mortar beetles: their bubbles burst on him", () => {
  const { state } = play(1, () => NO_INPUT, 120, "seeds", WAVES.mortars);
  expect(state.over).toBe("lost");
});
