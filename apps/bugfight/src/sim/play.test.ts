import { eggsOf } from "./egg-thieves.ts";
import { expect, test, vi } from "vitest";
import { BOSS_WAVES, FIRST_WAVE, WAVES, type Wave } from "../content/waves.ts";
import { CAMPAIGN, CAMPAIGN_LEVELS, waveOfHazard, wavesOfLevel } from "../content/campaign.ts";
import { POPCORN_POLLEN } from "../content/popcorn.ts";
import { SWATTER_POLLEN } from "../content/swatter.ts";
import type { WeaponName } from "../content/weapons.ts";
import { createBot } from "./bot.ts";
import type { SimEvent } from "./events.ts";
import { TICKS_PER_SECOND } from "./field.ts";
import { NO_INPUT, type Input } from "./input.ts";
import { createState, type GameState } from "./state.ts";
import { step } from "./step.ts";

// Each test plays whole games of up to some minutes of game time. On the computers of the CI, the
// longest games need more than the 5 seconds that a test has by default.
vi.setConfig({ testTimeout: 30_000 });

/** What a player has at the end of chapter 2: the fire power 4 and the double barrel. */
const DOUBLE = { level: 4, barrel: "double" } as const;

/** Plays a game until it is over or the time ends. Returns the state and the seconds that the game took. */
function play(
  seed: number,
  input: (state: GameState) => Input,
  mostSeconds: number,
  weapon: WeaponName = "seeds",
  wave: Wave = FIRST_WAVE,
  gun: Partial<Pick<GameState["player"], "level" | "barrel" | "core">> = {},
) {
  const state = createState(seed, wave);
  Object.assign(state.player, gun);
  // The game starts with the weapon. With the gas, the primary weapon is the burning glass.
  state.player.primary = weapon === "spray" ? "lens" : weapon;
  state.player.weapon = weapon;
  while (state.over === null && state.tick < mostSeconds * TICKS_PER_SECOND) {
    step(state, input(state));
  }
  return { state, seconds: state.tick / TICKS_PER_SECOND };
}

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
}, 60000);

// The honey chamber of chapter 1: the bot dodges the drops of honey and shoots the honeypot ants. With the "Kernspucker"
// and the fire power 2 to 3 (the strength of a player at this place), it killed 16 to 18 of 35 ants, collected about 36
// grains of pollen and lost 4 to 5 spots (it dodges much better than a person). With the fire power 1, it lost. A
// player who does nothing died after about 34 seconds: the drops fall on him. (The first numbers, where the bot lost at
// most 1 spot, were much too easy for the user, 2026-12-10.)
test("the bot wins the honey chamber with the Kernspucker, and a player that does nothing loses", () => {
  const level = CAMPAIGN_LEVELS.find((entry) => entry.level.id === "honey-chamber")?.level;
  if (level === undefined) throw new Error("No honey chamber.");
  const [wave = {}] = wavesOfLevel(level);
  const won = play(2, createBot(), 100, "seeds", wave, { level: 2 });
  expect(won.state.over).toBe("won");
  expect(won.state.player.spots).toBeGreaterThanOrEqual(2);
  // The bot does not chase the pollen: it collects only about 10 of the 70 grains.
  expect(won.state.score).toBeGreaterThan(5);
  expect(play(1, () => NO_INPUT, 100, "seeds", wave).state.over).toBe("lost");
}, 60000);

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
}, 60000);

// The egg thieves of chapter 2: the bot shoots them, picks up the eggs and brings them back. With the fire power of the
// level, the thieves took 10 eggs, and the bot saved all but one. With the fire power 1, it lost all eggs: but it did
// not die (2026-12-13). A player who does nothing dies: the thieves hunt him when there is no egg to take.
test("the bot saves most eggs from the egg thieves, and a player that does nothing loses", () => {
  const level = CAMPAIGN_LEVELS.find((entry) => entry.level.id === "egg-thieves")?.level;
  if (level === undefined) throw new Error("No egg thieves.");
  const [wave = {}] = wavesOfLevel(level);
  const state = createState(1, wave);
  Object.assign(state.player, { weapon: "seeds", primary: "seeds", level: 3 });
  Object.assign(state.player, { barrel: "double", core: "pierce" });
  const bot = createBot();
  while (state.over === null && state.tick < 90 * TICKS_PER_SECOND) step(state, bot(state));
  expect(state.over).toBe("won");
  expect(eggsOf(state).filter((egg) => egg.state === "open").length).toBeGreaterThan(5);
  expect(play(1, () => NO_INPUT, 80, "seeds", wave).state.over).toBe("lost");
}, 60000);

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
      Object.assign(state.player, { weapon: "seeds", primary: "seeds", level: 3 });
      Object.assign(state.player, { barrel: "double", core: "pierce" });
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
    Object.assign(state.player, { weapon: "seeds", primary: "seeds", level: 3 });
    Object.assign(state.player, { barrel: "double", core: "pierce" });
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
}, 60000);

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
}, 60000);

// The seed cracker, the mini boss of chapter 1: with the "Kernspucker" and the fire power 2 (a player at its place in
// the chapter), the bot won 5 of 6 games in about 68 seconds and kept 1 or 2 spots; with the fire power 3, 5 of 6 in
// about 63 seconds (2026-12-10). With the fire power 1, it lost. Then it got 25 % more hit points (1600 -> 2000; the
// user, 2026-12-12: too short). With the fire power 2, the fight takes about 83 seconds: the bot lost 6 of 6, twice with
// less than 110 of the 2000 hit points left (it does not use its rockets here). With the fire power 3, it won 5 of 6 in
// about 69 seconds and kept 1 or 2 spots. A long game can end in another way on the Linux of the CI: the test asks for
// 3 wins of 4 known games. A player who does nothing died after about 26 seconds.
test("the bot beats the seed cracker with the Kernspucker and the fire power 3 in most games", () => {
  const games = [1, 2, 3, 6].map(
    (seed) => play(seed, createBot(), 120, "seeds", BOSS_WAVES.seedcracker, { level: 3 }).state,
  );
  expect(games.filter((state) => state.over === "won").length).toBeGreaterThanOrEqual(3);
}, 120000);

test("a player that does nothing loses against the seed cracker", () => {
  const { state } = play(1, () => NO_INPUT, 90, "seeds", BOSS_WAVES.seedcracker);
  expect(state.over).toBe("lost");
}, 30000);

// The prototypes of two mini bosses (2026-12-10, third round after the user played them), with the "Kernspucker" (the
// times include the entrance of about 9.5 seconds). The giant leafcutter (her whirl sweeps across the field, her ring
// catches the shots; 30 % more hit points since 2026-12-13): with the fire power 3 and the double barrel, as a player has
// them there, the bot won 4 of 4 games in 61 to 65 seconds and kept 3 to 6 spots; with the fire power 2, 2 of 4. The bullet ant: with the fire power
// 2, the bot won 12 of 12 games in 71 to 78 seconds and kept 1 to 4 spots; with the fire power 3, 6 of 6 in about 68
// seconds; with the fire power 1, 6 of 6 in about 95 seconds. Her sprints never hit the bot (it sees her lane): only her
// venom does. A player who does nothing died after about 38 seconds (the leafcutter) and 18 seconds (the bullet ant).
// A long game can end in another way on the Linux of the CI: the tests ask for 3 wins of 4 known games.
test("the bot beats the giant leafcutter with the fire power 3 and the double barrel in most games", () => {
  const games = [1, 2, 3, 5].map(
    (seed) =>
      play(seed, createBot(), 120, "seeds", BOSS_WAVES.giantcutter, { ...DOUBLE, level: 3 }).state,
  );
  expect(games.filter((state) => state.over === "won").length).toBeGreaterThanOrEqual(3);
}, 120000);

test("the bot beats the bullet ant with the Kernspucker and the fire power 2 in most games", () => {
  const games = [1, 2, 4, 5].map(
    (seed) => play(seed, createBot(), 120, "seeds", BOSS_WAVES.bulletant, { level: 2 }).state,
  );
  expect(games.filter((state) => state.over === "won").length).toBeGreaterThanOrEqual(3);
}, 120000);

test("a player that does nothing loses against the giant leafcutter and against the bullet ant", () => {
  expect(play(1, () => NO_INPUT, 90, "seeds", BOSS_WAVES.giantcutter).state.over).toBe("lost");
  expect(play(1, () => NO_INPUT, 90, "seeds", BOSS_WAVES.bulletant).state.over).toBe("lost");
}, 30000);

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
  const wins = [1, 2, 3, 4, 5, 6, 7, 8].filter((seed) => {
    const { state, seconds } = play(seed, createBot(), 150, "spray", WAVES.all);
    return state.over === "won" && seconds > 8 && seconds < 120;
  });
  expect(wins.length).toBeGreaterThanOrEqual(3);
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

const BOSS_GAMES = (["lens", "seeds", "dandelion"] satisfies WeaponName[]).flatMap((weapon) =>
  [1, 2, 3].map((seed) => ({ weapon, seed })),
);

/**
 * The games against the ant queen, the boss of chapter 1: much harder and longer than the mini boss (the user found
 * the first versions "much too easy"). She flies from place to place, lets acid fall, sprays fans and rings of acid,
 * rams and commands her soldiers. The bot gets out of her ram, but it dodges worse than a player: it loses most
 * games. It aims at her, not at her armored carriers. Each game comes to an end (no fight that never ends), and the
 * bot can beat her with the "Kernspucker".
 */
const QUEEN_GAMES = (["lens", "seeds", "dandelion"] satisfies WeaponName[]).flatMap((weapon) =>
  [1, 2, 3, 4, 5, 6].map((seed) => ({ weapon, seed })),
);

test.each(QUEEN_GAMES)(
  "the fight of the bot with the ant queen comes to an end with $weapon (seed $seed)",
  ({ weapon, seed }) => {
    const { state } = play(seed, createBot(), 300, weapon, BOSS_WAVES.antqueen);
    expect(state.over).not.toBeNull();
  },
);

/**
 * Games against the queen with the fire power 6 and the double barrel: more than a player has in chapter 1, but a
 * player flies better than the bot. The fire power gives no second stone any more (2026-12-13): only the double barrel
 * does. The bot won 5 of 5
 * games in 57 to 85 seconds, 1 of 5 with the fire power 5 and none with 4. A long game can end in another way on another computer (the CI runs on Linux): small differences in the
 * numbers grow. Thus the test asks for two wins of the five.
 */
const QUEEN_WINS = [1, 2, 3, 4, 5];

test("the bot can beat the ant queen with the fire power 6 and the double barrel: it wins at least two of five games, through her five phases", () => {
  const wins = QUEEN_WINS.filter((seed) => {
    const { state, seconds } = play(seed, createBot(), 300, "seeds", BOSS_WAVES.antqueen, {
      ...DOUBLE,
      level: 6,
    });
    return state.over === "won" && seconds > 40;
  });
  expect(wins.length).toBeGreaterThanOrEqual(2);
}, 30000);

/**
 * Games against the stag beetle, the boss of chapter 2, with the drops of his level and the double barrel of the first
 * workshop. In the balance test of 2026-12-13, the bot won 5 of 6 games with the fire power 4, in about 130 seconds,
 * and 4 of 6 with the fire power 3, in about 155 seconds, with 1 to 5 of its 7 spots left. A player who does nothing
 * dies after about half a minute.
 */
test("the bot beats the stag beetle with the fire power 4 and the double barrel, in at least two of three games, through his five phases", () => {
  const wins = [1, 2, 3].filter((seed) => {
    const { state, seconds } = play(seed, createBot(), 240, "seeds", BOSS_WAVES.stagbeetle, DOUBLE);
    return state.over === "won" && seconds > 60;
  });
  expect(wins.length).toBeGreaterThanOrEqual(2);
});

test("a player who does nothing loses against the stag beetle in 20 to 50 seconds", () => {
  const { state, seconds } = play(1, () => NO_INPUT, 60, "seeds", BOSS_WAVES.stagbeetle);
  expect(state.over).toBe("lost");
  expect(seconds).toBeGreaterThan(20);
  expect(seconds).toBeLessThan(50);
});

/**
 * Games against the wasp queen, the boss of chapter 3. In the balance test of 2026-12-14, the bot won 24 of 24 games
 * with the fire power 4: in about 155 seconds with the single barrel, 114 with the double and 115 with the long one,
 * with 2 to 6 of its 7 spots left. A player who does nothing dies after 54 seconds.
 */
test("the bot beats the wasp queen with the fire power 4 and the double barrel, through her five phases", () => {
  const { state, seconds } = play(1, createBot(), 240, "seeds", BOSS_WAVES.waspqueen, DOUBLE);
  expect(state.over).toBe("won");
  expect(seconds).toBeGreaterThan(70);
});

test("a player who does nothing loses against the wasp queen in 25 to 75 seconds", () => {
  const { state, seconds } = play(1, () => NO_INPUT, 90, "seeds", BOSS_WAVES.waspqueen);
  expect(state.over).toBe("lost");
  expect(seconds).toBeGreaterThan(25);
  expect(seconds).toBeLessThan(75);
});

/**
 * Games against the giant centipede, the second mini boss of chapter 2. In the balance test of 2026-12-13, the bot won
 * 17 of 18 games with the fire power 3: in about 118 seconds with the single barrel, and 90 with the double and the long
 * one (about 9 seconds of them are its entrance), with 1 to 5 of its 7 spots left. A player who does nothing dies after
 * 50 seconds.
 */
test("the bot beats the giant centipede with the fire power 3, in at least one of two games, through its three phases", () => {
  const wins = [1, 2].filter((seed) => {
    const { state, seconds } = play(seed, createBot(), 120, "seeds", BOSS_WAVES.centipede, {
      level: 3,
      barrel: "double",
    });
    return state.over === "won" && seconds > 45;
  });
  expect(wins.length).toBeGreaterThanOrEqual(1);
});

test("a player who does nothing loses against the giant centipede in 30 to 65 seconds", () => {
  const { state, seconds } = play(1, () => NO_INPUT, 75, "seeds", BOSS_WAVES.centipede);
  expect(state.over).toBe("lost");
  expect(seconds).toBeGreaterThan(30);
  expect(seconds).toBeLessThan(65);
});

/**
 * Games against the harvestman, the second mini boss of chapter 3. In the balance test of 2026-12-14, the bot won 23 of
 * 24 games with the fire power 4: in about 80 seconds with the single barrel, and 60 with the double and the long one
 * (about 10 seconds of them are its entrance), with 2 to 6 of its 7 spots left. A player who does nothing dies after 31
 * seconds.
 */
test("the bot beats the harvestman with the fire power 4, through its three phases", () => {
  const { state, seconds } = play(1, createBot(), 120, "seeds", BOSS_WAVES.harvestman, DOUBLE);
  expect(state.over).toBe("won");
  expect(seconds).toBeGreaterThan(45);
});

test("a player who does nothing loses against the harvestman in 20 to 50 seconds", () => {
  const { state, seconds } = play(1, () => NO_INPUT, 60, "seeds", BOSS_WAVES.harvestman);
  expect(state.over).toBe("lost");
  expect(seconds).toBeGreaterThan(20);
  expect(seconds).toBeLessThan(50);
});

/**
 * Games against the Lord of the Flies, the first mini boss of chapter 3. In the balance test of 2026-12-14, the bot won
 * 24 of 24 games with the fire power 4: in about 88 seconds with the single barrel, 71 with the double and 68 with the
 * long one, with 2 to 6 of its 7 spots left. A player who does nothing dies after 29 seconds.
 */
test("the bot beats the Lord of the Flies with the fire power 4, through his three phases", () => {
  const { state, seconds } = play(1, createBot(), 120, "seeds", BOSS_WAVES.flylord, {
    ...DOUBLE,
    core: "pierce",
  });
  expect(state.over).toBe("won");
  expect(seconds).toBeGreaterThan(50);
});

test("a player who does nothing loses against the Lord of the Flies in 20 to 45 seconds", () => {
  const { state, seconds } = play(1, () => NO_INPUT, 60, "seeds", BOSS_WAVES.flylord);
  expect(state.over).toBe("lost");
  expect(seconds).toBeGreaterThan(20);
  expect(seconds).toBeLessThan(45);
});

test.each(BOSS_GAMES)(
  "the bot beats the big caterpillar with $weapon (seed $seed), through its three phases",
  ({ weapon, seed }) => {
    const { state, seconds } = play(seed, createBot(), 240, weapon, BOSS_WAVES.bigcaterpillar);
    expect(state.over).toBe("won");
    // A boss fight takes longer than a wave of ants, but not forever.
    expect(seconds).toBeGreaterThan(20);
    expect(seconds).toBeLessThan(200);
  },
);

/**
 * The levels with waves of chapter 1, as the campaign plays them: the "Kernspucker" and the chestnut rocket (no gas
 * since 2026-12-10: the bot did not take it in these levels before either), the fire power 1 of a player who bought no strength, and drops. In the balance test of 2026-12-07, the bot won 8 of 8
 * games of each level (7 of 8 in the brood chambers), in about 2 to 3.5 minutes. A long game of the bot can end in
 * another way on another computer: the test asks for 2 wins of 3.
 */
const wavesIn = (id: string) =>
  CAMPAIGN_LEVELS.filter(({ part, level }) => part.id === id && level.kind === "waves").map(
    ({ level }) => ({ id: level.id, level }),
  );
const CHAPTER_LEVELS = wavesIn("chapter1");

test.each(CHAPTER_LEVELS)(
  "the bot wins the level $id of chapter 1 with the fire power 1, in at least two of three games",
  ({ level }) => {
    const results = [1, 2, 3].map((seed) => {
      const [first = {}, ...next] = wavesOfLevel(level);
      const state = createState(seed, first, { next, drops: 1 });
      state.player.primary = "seeds";
      state.player.weapon = "seeds";
      state.player.special = "rocket";
      state.player.hasGas = false;
      const bot = createBot();
      while (state.over === null && state.tick < 400 * TICKS_PER_SECOND) step(state, bot(state));
      return { won: state.over === "won", seconds: state.tick / TICKS_PER_SECOND };
    });
    expect(results.filter((result) => result.won).length).toBeGreaterThanOrEqual(2);
    // A level takes some time, but not forever (CAMPAIGN.md: 2 to 5 minutes for a player).
    for (const result of results) expect(result.seconds).toBeGreaterThan(60);
  },
  120000,
);

/**
 * The levels with waves of chapters 2 and 3, with what a player brings from the chapter before (the fire power, a piercing
 * stone, the double barrel of the first workshop of chapter 2) and the tougher enemies of the chapter. In the balance
 * test of 2026-12-13 (4 games of each level of chapter 2), the bot won 22 of 24 games, in 80 to 150 seconds (the old oak:
 * about 185), and lost 1 to 6 of 7 spots. With the fire power 4: 24 of 24. Chapter 3 (2026-12-14): 28 of 28 games, in 90
 * to 137 seconds, with 0 to 6 spots lost. The bot pendulates between two earwigs at times: a game of it can take very
 * long.
 */
test.each([
  ...wavesIn("chapter2").map((one) => ({ ...one, chapter: "chapter2", power: 3 })),
  ...wavesIn("chapter3").map((one) => ({ ...one, chapter: "chapter3", power: 4 })),
])(
  "the bot wins the level $id of $chapter with the weapons of the chapter before, in at least two of three games",
  ({ level, chapter, power }) => {
    const tougher = CAMPAIGN.find((part) => part.id === chapter)?.tougher ?? {};
    const won = [1, 2, 3].filter((seed) => {
      const [first = {}, ...next] = wavesOfLevel(level);
      const state = createState(seed, first, { next, drops: 1, tougher });
      Object.assign(state.player, { primary: "seeds", weapon: "seeds", special: "rocket" });
      Object.assign(state.player, {
        hasGas: false,
        level: power,
        core: "pierce",
        barrel: "double",
      });
      const bot = createBot();
      while (state.over === null && state.tick < 300 * TICKS_PER_SECOND) step(state, bot(state));
      return state.over === "won";
    });
    expect(won.length).toBeGreaterThanOrEqual(2);
  },
  120000,
);
