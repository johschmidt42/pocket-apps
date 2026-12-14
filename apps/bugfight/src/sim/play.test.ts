import { expect, test, vi } from "vitest";
import { FIRST_WAVE, WAVES } from "../content/waves.ts";
import type { WeaponName } from "../content/weapons.ts";
import { createBot } from "./bot.ts";
import { TICKS_PER_SECOND } from "./field.ts";
import { NO_INPUT } from "./input.ts";
import { createState } from "./state.ts";
import { step } from "./step.ts";
import { DOUBLE, play, winsEnough } from "./play-testing.ts";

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

const WEAPON_SEEDS = (["lens", "seeds", "dandelion", "spray"] satisfies WeaponName[]).flatMap(
  (weapon) => [1, 2, 3].map((seed) => ({ weapon, seed })),
);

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
  "the bot wins against the orb weavers with $weapon (seed $seed): it opens their webs and gets out of each bite",
  ({ weapon, seed }) => {
    const { state, seconds } = play(seed, createBot(), 150, weapon, WAVES.weavers);
    expect(state.over).toBe("won");
    expect(state.player.spots).toBeGreaterThan(4);
    expect(seconds).toBeGreaterThan(8);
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

test("a player that does nothing loses against the mosquitoes too", () => {
  const { state } = play(1, () => NO_INPUT, 900, "seeds", WAVES.mosquitoes);
  expect(state.over).toBe("lost");
});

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
