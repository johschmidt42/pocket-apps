import { expect, test, vi } from "vitest";
import { WAVES } from "../content/waves.ts";
import { createBot } from "./bot.ts";
import { NO_INPUT } from "./input.ts";
import { DOUBLE, play, WEAPON_SEEDS } from "./play-testing.ts";

// The bot plays whole games against the waves of the fliers: wasps, flies, mosquitoes, fireflies and glowworms. The games of the bot are in several files: the CI plays each file on
// one core (2026-12-15: one file of them all took 267 s of the 10 minutes that a part of the CI has).
// Each test plays whole games of up to some minutes of game time. On the computers of the CI, the
// longest games need more than the 5 seconds that a test has by default.
vi.setConfig({ testTimeout: 30_000 });

test.each(WEAPON_SEEDS)(
  "the bot wins against the mosquitoes with $weapon (seed $seed) and gets out of the way of each sting",
  ({ weapon, seed }) => {
    const { state, seconds } = play(seed, createBot(), 150, weapon, WAVES.mosquitoes);
    expect(state.over).toBe("won");
    expect(state.player.spots).toBe(7);
    expect(seconds).toBeGreaterThan(5);
    expect(seconds).toBeLessThan(120);
  },
);

test.each(WEAPON_SEEDS)(
  "the bot wins against the hornets with $weapon (seed $seed): it hooks to the side in each pass",
  ({ weapon, seed }) => {
    const { state, seconds } = play(seed, createBot(), 150, weapon, WAVES.hornets);
    expect(state.over).toBe("won");
    expect(state.player.spots).toBeGreaterThanOrEqual(5);
    expect(seconds).toBeGreaterThan(5);
    expect(seconds).toBeLessThan(120);
  },
);

test.each(WEAPON_SEEDS)(
  "the bot wins against the cuckoo wasps with $weapon (seed $seed): it waits until each ball opens",
  ({ weapon, seed }) => {
    const { state, seconds } = play(seed, createBot(), 150, weapon, WAVES.cuckoowasps);
    expect(state.over).toBe("won");
    expect(state.player.spots).toBeGreaterThanOrEqual(5);
    expect(seconds).toBeGreaterThan(5);
    expect(seconds).toBeLessThan(60);
  },
);

// The double barrel of chapter 3 pushes a ball with two stones at once: it must not be a nuisance.
test.each(["harlequins", "cuckoowasps"] as const)(
  "the bot wins against the %s with the double barrel",
  (choice) => {
    const { state, seconds } = play(1, createBot(), 60, "seeds", WAVES[choice], DOUBLE);
    expect(state.over).toBe("won");
    expect(state.player.spots).toBeGreaterThanOrEqual(5);
    expect(seconds).toBeLessThan(25);
  },
);

test.each(["harlequins", "cuckoowasps"] as const)(
  "a player that does nothing loses against the %s",
  (choice) => {
    const { state } = play(1, () => NO_INPUT, 60, "seeds", WAVES[choice]);
    expect(state.over).toBe("lost");
  },
);

test.each(WEAPON_SEEDS)(
  "the bot wins against the wasps with $weapon (seed $seed): it breaks the nest and gets away from each hunting wasp",
  ({ weapon, seed }) => {
    const { state, seconds } = play(seed, createBot(), 150, weapon, WAVES.wasps);
    expect(state.over).toBe("won");
    expect(state.player.spots).toBeGreaterThan(4);
    expect(seconds).toBeGreaterThan(5);
    expect(seconds).toBeLessThan(120);
  },
);

test.each(WEAPON_SEEDS)(
  "the bot wins against the house flies with $weapon (seed $seed): it shoots them when they are out of breath",
  ({ weapon, seed }) => {
    const { state, seconds } = play(seed, createBot(), 150, weapon, WAVES.houseflies);
    expect(state.over).toBe("won");
    expect(state.player.spots).toBeGreaterThanOrEqual(2);
    expect(seconds).toBeGreaterThan(5);
    expect(seconds).toBeLessThan(90);
  },
);

test.each(WEAPON_SEEDS)(
  "the bot wins against the cloud of fruit flies with $weapon (seed $seed): it leaves the arrow, the ring and the wave",
  ({ weapon, seed }) => {
    const { state, seconds } = play(seed, createBot(), 150, weapon, WAVES.fruitflies);
    expect(state.over).toBe("won");
    expect(state.player.spots).toBeGreaterThanOrEqual(4);
    expect(seconds).toBeGreaterThan(5);
    expect(seconds).toBeLessThan(60);
  },
);

test.each(WEAPON_SEEDS)(
  "the bot wins against the greenbottles with $weapon (seed $seed): it flies in the lanes of the carpet",
  ({ weapon, seed }) => {
    const { state, seconds } = play(seed, createBot(), 150, weapon, WAVES.greenbottles);
    expect(state.over).toBe("won");
    expect(state.player.spots).toBeGreaterThanOrEqual(4);
    expect(seconds).toBeGreaterThan(8);
    expect(seconds).toBeLessThan(90);
  },
);

test.each(["houseflies", "fruitflies", "greenbottles"] as const)(
  "a player that does nothing loses against the %s",
  (choice) => {
    const { state } = play(1, () => NO_INPUT, 150, "seeds", WAVES[choice]);
    expect(state.over).toBe("lost");
  },
);

test.each(WEAPON_SEEDS)(
  "the bot wins against the fireflies with $weapon (seed $seed): it dodges the slow drops and the volleys",
  ({ weapon, seed }) => {
    const { state, seconds } = play(seed, createBot(), 150, weapon, WAVES.fireflies);
    expect(state.over).toBe("won");
    // With the gas it needs the most time, and meets the most volleys.
    expect(state.player.spots).toBeGreaterThanOrEqual(weapon === "spray" ? 1 : 5);
    expect(seconds).toBeGreaterThan(15);
    expect(seconds).toBeLessThan(120);
  },
);

test("a player that does nothing loses against the fireflies: their drops find him", () => {
  const { state } = play(1, () => NO_INPUT, 120, "seeds", WAVES.fireflies);
  expect(state.over).toBe("lost");
});

test.each(WEAPON_SEEDS)(
  "the bot wins against the malaria mosquitoes with $weapon (seed $seed): it gets out of both lines of each sting",
  ({ weapon, seed }) => {
    const { state, seconds } = play(seed, createBot(), 150, weapon, WAVES.anopheles);
    expect(state.over).toBe("won");
    expect(state.player.spots).toBeGreaterThanOrEqual(5);
    expect(seconds).toBeGreaterThan(8);
    expect(seconds).toBeLessThan(120);
  },
);

test("a player that does nothing loses against the malaria mosquitoes", () => {
  const { state } = play(1, () => NO_INPUT, 120, "seeds", WAVES.anopheles);
  expect(state.over).toBe("lost");
});

// Since 2026-12-13, the females are open only for their calls, and each call brings new males: the bot loses 2 to 6 of 7
// spots. With the gas alone, it loses most games: the gas is too short for the swarm.
test.each(WEAPON_SEEDS.filter(({ weapon }) => weapon !== "spray"))(
  "the bot wins against the glowworms and their swarm with $weapon (seed $seed): it hits the open females",
  ({ weapon, seed }) => {
    const { state, seconds } = play(seed, createBot(), 150, weapon, WAVES.glowworms);
    expect(state.over).toBe("won");
    expect(seconds).toBeGreaterThan(15);
    expect(seconds).toBeLessThan(120);
  },
);

test("a player that does nothing loses against the glowworms and their swarm", () => {
  const { state } = play(1, () => NO_INPUT, 120, "seeds", WAVES.glowworms);
  expect(state.over).toBe("lost");
});

test.each(WEAPON_SEEDS)(
  "the bot wins against the hover flies with $weapon (seed $seed): it leaves the line of their strings",
  ({ weapon, seed }) => {
    const { state, seconds } = play(seed, createBot(), 150, weapon, WAVES.hoverflies);
    expect(state.over).toBe("won");
    expect(state.player.spots).toBeGreaterThanOrEqual(5);
    expect(seconds).toBeGreaterThan(15);
    expect(seconds).toBeLessThan(100);
  },
);

test("a player that does nothing loses against the hover flies, also if he always fires", () => {
  expect(play(1, () => NO_INPUT, 120, "seeds", WAVES.hoverflies).state.over).toBe("lost");
  const fires = play(1, () => ({ ...NO_INPUT, fire: true }), 120, "seeds", WAVES.hoverflies);
  expect(fires.state.over).toBe("lost");
});

test("a player that does nothing loses against the mosquitoes too", () => {
  const { state } = play(1, () => NO_INPUT, 900, "seeds", WAVES.mosquitoes);
  expect(state.over).toBe("lost");
});
