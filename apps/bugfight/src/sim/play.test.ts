import { expect, test, vi } from "vitest";
import { FIRST_WAVE, WAVES } from "../content/waves.ts";
import type { WeaponName } from "../content/weapons.ts";
import { createBot } from "./bot.ts";
import { TICKS_PER_SECOND } from "./field.ts";
import { NO_INPUT } from "./input.ts";
import { createState } from "./state.ts";
import { step } from "./step.ts";
import { play, WEAPON_SEEDS, winsEnough } from "./play-testing.ts";

// The bot plays whole games against the first wave, the chestnut rockets, all enemies at once, and the same game for the same seed. The games of the bot are in several files: the CI plays each file on
// one core (2026-12-15: one file of them all took 267 s of the 10 minutes that a part of the CI has).
// Each test plays whole games of up to some minutes of game time. On the computers of the CI, the
// longest games need more than the 5 seconds that a test has by default.
vi.setConfig({ testTimeout: 30_000 });

const GAMES = (["lens", "seeds", "dandelion", "spray"] satisfies WeaponName[]).flatMap((weapon) =>
  [1, 2, 3, 4, 5].map((seed) => ({ weapon, seed })),
);

test.each(GAMES)("the bot wins the first wave with $weapon (seed $seed)", ({ weapon, seed }) => {
  const { state, seconds } = play(seed, createBot(), 150, weapon);
  expect(state.over).toBe("won");
  expect(state.player.spots).toBeGreaterThan(0);
  // The wave is not over at once, and it does not take forever.
  expect(seconds).toBeGreaterThan(8);
  expect(seconds).toBeLessThan(120);
});

/**
 * The games of the rocket test. The seeds of the dandelion seek the ants on their own and thin out the block: the bot
 * then meets fewer close groups, and fires fewer rockets. The test is about a rocket in a full block.
 */
const ROCKET_GAMES = GAMES.filter((game) => game.weapon !== "dandelion");

test.each(ROCKET_GAMES)(
  "the bot wins the first wave with $weapon and the chestnut rockets (seed $seed): each rocket bursts in the block",
  ({ weapon, seed }) => {
    // No drops: the test is about the rockets alone, and a drop changes the game by chance.
    const state = createState(seed, FIRST_WAVE, { drops: 0 });
    state.player.primary = weapon === "spray" ? "lens" : weapon;
    state.player.weapon = weapon;
    const bot = createBot({ rockets: true });
    let bursts = 0;
    let killed = 0;
    while (state.over === null && state.tick < 150 * TICKS_PER_SECOND) {
      const before = state.enemies.length;
      const events = step(state, bot(state));
      if (events.some((event) => event.type === "rocket-burst")) {
        bursts += 1;
        killed += before - state.enemies.length;
      }
    }
    expect(state.over).toBe("won");
    expect(state.player.spots).toBeGreaterThan(0);
    expect(bursts).toBeGreaterThanOrEqual(2);
    expect(state.player.charges).toBe(3 - bursts);
    // A rocket kills a group: at least 3 ants per burst on average.
    expect(killed / bursts).toBeGreaterThanOrEqual(3);
    expect(state.tick / TICKS_PER_SECOND).toBeLessThan(60);
  },
);

test.each(WEAPON_SEEDS.filter(({ weapon }) => weapon !== "spray"))(
  "the bot wins against all enemies with $weapon (seed $seed)",
  ({ weapon, seed }) => {
    const { state, seconds } = play(seed, createBot(), 150, weapon, WAVES.all);
    expect(state.over).toBe("won");
    expect(state.player.spots).toBeGreaterThan(0);
    expect(seconds).toBeGreaterThan(8);
    expect(seconds).toBeLessThan(120);
  },
);

/**
 * With the gas, all enemies are the hardest game for the bot: it must fly near the block, under the fans of the
 * bombardiers. It wins about half of the games: 9 of 16 when an ant spat each 30 seconds, 9 of 16 at 20 seconds
 * (2026-12-08). The test asked for wins in the games 1 to 3: the more frequent spits changed their course, and two of
 * them were lost. Thus it asks for at least 3 wins of 8.
 */
test("the bot wins against all enemies with spray in at least 3 of 8 games", () => {
  const enough = winsEnough([1, 2, 3, 4, 5, 6, 7, 8], 3, (seed) => {
    const { state, seconds } = play(seed, createBot(), 150, "spray", WAVES.all);
    return state.over === "won" && seconds > 8 && seconds < 120;
  });
  expect(enough).toBe(true);
}, 60000);

test("a player that does nothing loses", () => {
  const { state } = play(1, () => NO_INPUT, 900);
  expect(state.over).toBe("lost");
  expect(state.enemies).toHaveLength(40);
});

test("the same seed and the same player give the same game", () => {
  const first = play(7, createBot(), 30);
  const second = play(7, createBot(), 30);
  expect(second.state).toEqual(first.state);
  expect(play(8, createBot(), 30).state).not.toEqual(first.state);
});
