import { expect, test, vi } from "vitest";
import { BOSS_WAVES } from "../content/waves.ts";
import type { WeaponName } from "../content/weapons.ts";
import { createBot } from "./bot.ts";
import { NO_INPUT } from "./input.ts";
import { DOUBLE, play, winsEnough } from "./play-testing.ts";

// Each test plays whole games of up to some minutes of game time. On the computers of the CI, the
// longest games need more than the 5 seconds that a test has by default.
vi.setConfig({ testTimeout: 120_000 });

/**
 * What a player has at the bosses of chapter 3 since 100.2: the fire power 5, the third step of the double barrel and the little
 * firefly. With it, the bot won 6 of 6 games against each boss: the Lord of the Flies in about 79 seconds, the harvestman in 76
 * and the wasp queen in 155 (2026-12-23).
 */
const CHAPTER_3 = {
  level: 5,
  barrel: "double",
  barrelStep: 3,
  core: "pierce",
  firefly: true,
} as const;

// The seed cracker, the mini boss of chapter 1: with the "Kernspucker" and the fire power 2 (a player at its place in
// the chapter), the bot won 5 of 6 games in about 68 seconds and kept 1 or 2 spots; with the fire power 3, 5 of 6 in
// about 63 seconds (2026-12-10). With the fire power 1, it lost. Then it got 25 % more hit points (1600 -> 2000; the
// user, 2026-12-12: too short). With the fire power 2, the fight takes about 83 seconds: the bot lost 6 of 6, twice with
// less than 110 of the 2000 hit points left (it does not use its rockets here). With the fire power 3, it won 5 of 6 in
// about 69 seconds and kept 1 or 2 spots. A long game can end in another way on the Linux of the CI: the test asks for
// 3 wins of 4 known games. A player who does nothing died after about 26 seconds. Since 100.2, a level of the fire power is
// worth less: with the level 4, the bot won 6 of 6 in about 67 seconds, with the level 3 only 1 of 6. A player beat it well with
// the level 2 (the play test of 2026-12-23).
test("the bot beats the seed cracker with the Kernspucker and the fire power 4 in most games", () => {
  const won = (seed: number) =>
    play(seed, createBot(), 120, "seeds", BOSS_WAVES.seedcracker, { level: 4 }).state.over ===
    "won";
  expect(winsEnough([1, 2, 3, 6], 3, won)).toBe(true);
});

test("a player that does nothing loses against the seed cracker", () => {
  const { state } = play(1, () => NO_INPUT, 90, "seeds", BOSS_WAVES.seedcracker);
  expect(state.over).toBe("lost");
});

// The prototypes of two mini bosses (2026-12-10, third round after the user played them), with the "Kernspucker" (the
// times include the entrance of about 9.5 seconds). The giant leafcutter (her whirl sweeps across the field, her ring
// catches the shots; 30 % more hit points since 2026-12-13): with the fire power 3 and the double barrel, as a player has
// them there, the bot won 4 of 4 games in 61 to 65 seconds and kept 3 to 6 spots; with the fire power 2, 2 of 4. The bullet ant: with the fire power
// 2, the bot won 12 of 12 games in 71 to 78 seconds and kept 1 to 4 spots; with the fire power 3, 6 of 6 in about 68
// seconds; with the fire power 1, 6 of 6 in about 95 seconds. Her sprints never hit the bot (it sees her lane): only her
// venom does. A player who does nothing died after about 38 seconds (the leafcutter) and 18 seconds (the bullet ant).
// A long game can end in another way on the Linux of the CI: the tests ask for 3 wins of 4 known games.
test("the bot beats the giant leafcutter with the fire power 3 and the double barrel in most games", () => {
  const won = (seed: number) =>
    play(seed, createBot(), 120, "seeds", BOSS_WAVES.giantcutter, { ...DOUBLE, level: 3 }).state
      .over === "won";
  expect(winsEnough([1, 2, 3, 5], 3, won)).toBe(true);
});

test("the bot beats the bullet ant with the Kernspucker and the fire power 2 in most games", () => {
  const won = (seed: number) =>
    play(seed, createBot(), 120, "seeds", BOSS_WAVES.bulletant, { level: 2 }).state.over === "won";
  expect(winsEnough([1, 2, 4, 5], 3, won)).toBe(true);
});

test("a player that does nothing loses against the giant leafcutter and against the bullet ant", () => {
  expect(play(1, () => NO_INPUT, 90, "seeds", BOSS_WAVES.giantcutter).state.over).toBe("lost");
  expect(play(1, () => NO_INPUT, 90, "seeds", BOSS_WAVES.bulletant).state.over).toBe("lost");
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
 * Since 100.2, a level is worth less: with the level 9 and the third step of the double barrel (as strong as the old level 6), the
 * bot won 6 of 6, in 72 to 114 seconds.
 */
const QUEEN_WINS = [1, 2, 3, 4, 5];

test("the bot can beat the ant queen with the fire power 9 and the double barrel: it wins at least two of five games, through her five phases", () => {
  const enough = winsEnough(QUEEN_WINS, 2, (seed) => {
    const { state, seconds } = play(seed, createBot(), 300, "seeds", BOSS_WAVES.antqueen, {
      ...DOUBLE,
      barrelStep: 3,
      level: 9,
    });
    return state.over === "won" && seconds > 40;
  });
  expect(enough).toBe(true);
});

/**
 * Games against the stag beetle, the boss of chapter 2, with the drops of his level and the double barrel of the first
 * workshop. In the balance test of 2026-12-13, the bot won 5 of 6 games with the fire power 4, in about 130 seconds,
 * and 4 of 6 with the fire power 3, in about 155 seconds, with 1 to 5 of its 7 spots left. A player who does nothing
 * dies after about half a minute. Since 100.2 (a level is worth less) and with the guests at the sap, the bot needs more
 * than a player has there: a player beat him with the fire power 4 (the play test of 2026-12-23).
 */
test("the bot beats the stag beetle with the fire power 9 and the double barrel, in at least two of three games, through his five phases", () => {
  const enough = winsEnough([1, 2, 3], 2, (seed) => {
    const { state, seconds } = play(seed, createBot(), 240, "seeds", BOSS_WAVES.stagbeetle, {
      ...DOUBLE,
      core: "pierce",
      barrelStep: 3,
      level: 9,
    });
    return state.over === "won" && seconds > 60;
  });
  expect(enough).toBe(true);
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
test("the bot beats the wasp queen with the fire power 5 and the double barrel, through her five phases", () => {
  const { state, seconds } = play(1, createBot(), 240, "seeds", BOSS_WAVES.waspqueen, CHAPTER_3);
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
test("the bot beats the giant centipede with the fire power 4, in at least one of two games, through its three phases", () => {
  const enough = winsEnough([1, 2], 1, (seed) => {
    const { state, seconds } = play(seed, createBot(), 120, "seeds", BOSS_WAVES.centipede, {
      level: 4,
      barrel: "double",
      barrelStep: 3,
    });
    return state.over === "won" && seconds > 45;
  });
  expect(enough).toBe(true);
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
test("the bot beats the harvestman with the fire power 5, through its three phases", () => {
  const { state, seconds } = play(1, createBot(), 120, "seeds", BOSS_WAVES.harvestman, CHAPTER_3);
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
test("the bot beats the Lord of the Flies with the fire power 5, through his three phases", () => {
  const { state, seconds } = play(1, createBot(), 120, "seeds", BOSS_WAVES.flylord, CHAPTER_3);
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
