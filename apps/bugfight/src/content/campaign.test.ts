import { NO_FORKS, STONE_FORK, SWAP_PRICE } from "./forks.ts";
import { FLOOD } from "./flood.ts";
import { describe, expect, it } from "vitest";
import {
  ANT_QUEEN,
  BAND_MOTIONS,
  BLOCK_ENTRIES,
  BLOCK_MOTIONS,
  type BlockEntry,
} from "./enemies.ts";
import { LEAST_SPOTS, NO_UPGRADES, spotPrice, UPGRADES } from "./upgrades.ts";
import {
  dropsIn,
  movesOfWave,
  formOf,
  bonusesOf,
  canPlay,
  dropFactorIn,
  heartOf,
  isClosed,
  mostPollenOf,
  highestFirePower,
  pollenInGame,
  CAMPAIGN,
  CAMPAIGN_LEVELS,
  CAMPAIGN_WEAPONS,
  lessonOf,
  LEVEL_IDS,
  levelToShowIn,
  NEW_PROGRESS,
  newPollen,
  nextLevel,
  onlyPrimaryIn,
  openLevels,
  openParts,
  partOf,
  canBuySpot,
  priceOfAllSpots,
  progressAfterSkip,
  canSkipTutorial,
  progressAfterSpot,
  progressAfterWay,
  progressAfterWin,
  progressBefore,
  canLeave,
  priceOfWay,
  waysIn,
  wayFreeIn,
  wavesOfLevel,
  type CampaignLevel,
} from "./campaign.ts";
import { HONEY, NUPTIAL, ROOF } from "./enemies.ts";
import { blocksIn, BOSS_WAVES, type Wave } from "./waves.ts";

/** The ways in of the blocks of a wave. */
function blockWays(wave: Wave): BlockEntry[] {
  return Object.values(wave).flatMap((group) =>
    "entry" in group && "formation" in group ? [group.entry] : [],
  );
}

/** The level with this id. */
function levelOf(id: string): CampaignLevel {
  const found = CAMPAIGN_LEVELS.find(({ level }) => level.id === id);
  if (found === undefined) throw new Error(`No level ${id}.`);
  return found.level;
}

describe("the campaign", () => {
  it("starts with the tutorial in the garden: two lessons, the shower of rain and the mini boss", () => {
    expect(CAMPAIGN.map((part) => part.id)).toEqual(["tutorial", "chapter1", "chapter2"]);
    expect(CAMPAIGN[0]?.scene).toBe("garden");
    expect(CAMPAIGN_LEVELS.map(({ level }) => level.id)).toEqual(LEVEL_IDS);
    expect(levelOf("mini-boss")).toEqual({
      id: "mini-boss",
      kind: "boss",
      boss: "bigcaterpillar",
      pollen: 40,
    });
  });

  it("goes on with chapter 1 in the ant nest: the fork, waves, three hazard levels, two mini bosses with a workshop after each, then the queen", () => {
    const chapter = CAMPAIGN[1];
    expect(chapter?.scene).toBe("antnest");
    expect(chapter?.levels.map((level) => level.kind)).toEqual([
      "workshop",
      "waves",
      "waves",
      "hazard",
      "boss",
      "workshop",
      "waves",
      "hazard",
      "waves",
      "boss",
      "workshop",
      "waves",
      "hazard",
      "waves",
      "workshop",
      "boss",
    ]);
    // The fork of the stones is the first level of the chapter (the user, 2026-12-10), at the entrance of the nest.
    expect(chapter?.levels[0]).toMatchObject({
      id: "fork-workshop",
      fork: STONE_FORK,
      offers: [],
      greeting: "fork",
      form: "entrance",
    });
    // Each chapter has one fork: its first level.
    const forks = CAMPAIGN_LEVELS.filter(
      ({ level }) => level.kind === "workshop" && level.fork !== undefined,
    );
    expect(forks.map(({ level }) => level)).toEqual(
      CAMPAIGN.slice(1).map((part) => part.levels[0]),
    );
    // The two mini bosses: the bullet ant first, at least 3 levels before the seed cracker (the user, 2026-12-10).
    const ids = chapter?.levels.map((level) => level.id) ?? [];
    expect(levelOf("bullet-ant")).toMatchObject({ boss: "bulletant", form: "tunnels" });
    expect(ids.indexOf("seed-cracker") - ids.indexOf("bullet-ant")).toBeGreaterThan(3);
    // A workshop comes after each mini boss.
    expect(ids[ids.indexOf("bullet-ant") + 1]).toBe("nest-workshop");
    expect(ids[ids.indexOf("seed-cracker") + 1]).toBe("cracker-workshop");
    expect(levelOf("cracker-workshop")).toMatchObject({
      greeting: "grains",
      upTo: { strength: 2, magazine: 1 },
      form: "storerooms",
    });
    // The workshops of the nest: high mounds, the second one in the brood chambers with a pupa case. Each has its own
    // trick and its own greeting, and each sells one step more. The second one comes just before the queen.
    expect(levelOf("nest-workshop")).toMatchObject({
      shop: { stand: "mound", trick: "loops" },
      greeting: "disguise",
      upTo: { strength: 2, magazine: 1 },
      form: "tunnels",
    });
    expect(levelOf("queen-workshop")).toMatchObject({
      shop: { stand: "brood", trick: "twist" },
      greeting: "ahead",
      upTo: { strength: 2, magazine: 1 },
      form: "brood",
    });
    expect(formOf(levelOf("queen-workshop"))).toBe("brood");
    expect(chapter?.levels.at(-2)?.id).toBe("queen-workshop");
    // The honey chamber plays in the storerooms, with its passes of honeypot ants.
    expect(levelOf("honey-chamber")).toMatchObject({ hazard: "honey", form: "storerooms" });
    expect(wavesOfLevel(levelOf("honey-chamber"))).toEqual([{ honey: { passes: HONEY.passes } }]);
    // After the roof crumbled, water breaks in.
    expect(levelOf("flood")).toMatchObject({ hazard: "flood", form: "tunnels" });
    expect(wavesOfLevel(levelOf("flood"))).toEqual([
      { flood: { rafts: FLOOD.rafts, jets: FLOOD.jets } },
    ]);
    // The nuptial flight plays in the tunnels of the nest, with its swarms. It took the place of the cave-in.
    expect(levelOf("nuptial-flight")).toMatchObject({ hazard: "nuptial", form: "tunnels" });
    expect(wavesOfLevel(levelOf("nuptial-flight"))).toEqual([
      { nuptial: { swarms: NUPTIAL.swarms } },
    ]);
    // In "The Crumbling Roof", the roof crumbles in each wave; in the other levels with waves, it does not.
    for (const level of chapter?.levels ?? []) {
      if (level.kind !== "waves") continue;
      const roofs = wavesOfLevel(level).map((wave) => wave.cavein);
      expect(roofs).toEqual(
        roofs.map(() => (level.id === "crumbling-roof" ? ROOF.waves : undefined)),
      );
    }
    // The leafcutter ants come only with other ants: alone, their leaves do no harm (the user).
    const waves = (chapter?.levels ?? []).flatMap((level) =>
      level.kind === "waves" ? level.waves : [],
    );
    expect(waves.filter((wave) => wave.includes("leafcutters") && wave.length === 1)).toEqual([]);
    expect(waves.filter((wave) => wave.includes("leafcutters")).length).toBeGreaterThan(0);
    expect(levelOf("queen")).toEqual({
      id: "queen",
      kind: "boss",
      boss: "antqueen",
      form: "throne",
      pollen: 100,
      drops: 1.75,
    });
    // In her hall, the queen comes after her court. In a boss level without her hall, she does not wait.
    expect(wavesOfLevel(levelOf("queen"))[0]?.antQueen?.gatherSeconds).toBe(
      ANT_QUEEN.gatherSeconds,
    );
    expect(
      wavesOfLevel({ id: "queen", kind: "boss", boss: "antqueen", pollen: 0 })[0]?.antQueen
        ?.gatherSeconds,
    ).toBeUndefined();
    expect(wavesOfLevel(levelOf("mini-boss"))[0]?.antQueen).toBeUndefined();
    // Drops come by chance in chapter 1: the tutorial taught them.
    expect(dropsIn(levelOf("nest-entrance"))).toBe(true);
    expect(onlyPrimaryIn(levelOf("nest-entrance"))).toBe(false);
  });

  it("offers the ways of a fork for free until the player leaves, and a swap of a taken way for many pollen", () => {
    const fork = levelOf("fork-workshop");
    const later = levelOf("nest-workshop");
    if (fork.kind !== "workshop" || later.kind !== "workshop") throw new Error("no workshop");
    const start = { ...NEW_PROGRESS, pollen: SWAP_PRICE };
    // At the fork: its two ways, and no way to go on before a choice.
    expect(waysIn(fork, start)).toEqual(["pierce", "split"]);
    expect(canLeave(fork, start)).toBe(false);
    expect(wayFreeIn(fork, start)).toBe(true);
    expect(waysIn(later, start)).toEqual([]);
    expect(wayFreeIn(later, start)).toBe(false);
    expect(canLeave(later, start)).toBe(true);
    const split = progressAfterWay(start, "split", true);
    expect(split).toMatchObject({ pollen: SWAP_PRICE, forks: { core: "split" }, earned: {} });
    expect(canLeave(fork, split)).toBe(true);
    // The choice stays free until the player leaves the workshop with "Continue" (a reload keeps it free).
    expect(wayFreeIn(fork, split)).toBe(true);
    expect(wayFreeIn(fork, { ...split, cleared: ["fork-workshop"] })).toBe(false);
    // Back at the fork: its two ways, and no swap twice.
    expect(waysIn(fork, split)).toEqual(["pierce", "split"]);
    expect(priceOfWay("split", split, true)).toBeNull();
    // A later workshop offers the other way, for `SWAP_PRICE`.
    expect(waysIn(later, split)).toEqual(["pierce"]);
    expect(priceOfWay("pierce", split, false)).toBe(SWAP_PRICE);
    const pierce = progressAfterWay(split, "pierce", false);
    expect(pierce).toMatchObject({ pollen: 0, forks: { core: "pierce" }, earned: {} });
    // Without the pollen, nothing changes.
    expect(progressAfterWay(pierce, "split", false)).toBe(pierce);
    // The way that the player has: nothing to take.
    expect(progressAfterWay(pierce, "pierce", true)).toBe(pierce);
  });

  it("names the parts in which the player can play, and the level that the map shows in each", () => {
    const tutorial = CAMPAIGN[0]!;
    const chapter = CAMPAIGN[1]!;
    const start = {
      cleared: [],
      pollen: 0,
      upgrades: NO_UPGRADES,
      spots: 7,
      forks: NO_FORKS,
      earned: {},
    };
    expect(openParts(start)).toEqual([tutorial]);
    expect(levelToShowIn(tutorial, start)?.id).toBe("first-wings");
    expect(levelToShowIn(chapter, start)).toBeUndefined();
    // After the tutorial: the next level is in chapter 1, and the tutorial shows its last level that is not closed.
    const later = {
      ...start,
      cleared: ["first-wings", "toolbox", "rain", "workshop", "mini-boss"],
    };
    expect(openParts(later)).toEqual([tutorial, chapter]);
    expect(levelToShowIn(chapter, later)?.id).toBe("fork-workshop");
    expect(levelToShowIn(tutorial, later)?.id).toBe("rain");
  });

  it("has no gas: no lesson teaches it, and Seven never carries it (the user's choice of 2026-12-10)", () => {
    expect(CAMPAIGN_WEAPONS.gas).toBe(false);
    const steps = CAMPAIGN_LEVELS.flatMap(({ level }) => lessonOf(level) ?? []);
    expect(steps.map((step) => step.kind)).not.toContain("spray");
  });

  it("gives Seven only his primary weapon in the first level: the special weapon comes later", () => {
    expect(onlyPrimaryIn(levelOf("first-wings"))).toBe(true);
    expect(onlyPrimaryIn(levelOf("toolbox"))).toBe(false);
    expect(onlyPrimaryIn(levelOf("rain"))).toBe(false);
    expect(onlyPrimaryIn(levelOf("mini-boss"))).toBe(false);
  });

  it("starts with the lesson First Wings: fly, shoot aphids, collect, empty the drum, then calm ants", () => {
    const lesson = levelOf("first-wings");
    expect(lesson.kind).toBe("lesson");
    if (lesson.kind !== "lesson") return;
    expect(lesson.steps.map((step) => step.kind)).toEqual(["fly", "shoot", "collect", "empty"]);
    const [wave] = wavesOfLevel(lesson);
    expect(wave?.ants?.calm).toBe(true);
    // A lesson whose ants spit keeps them as they are.
    const [spitting] = wavesOfLevel({ ...lesson, calm: false });
    expect(spitting?.ants?.calm).toBeUndefined();
  });

  it("has the lesson The Toolbox: a chestnut rocket against a group, a drop, then ants that spit", () => {
    const lesson = levelOf("toolbox");
    expect(lesson.kind).toBe("lesson");
    if (lesson.kind !== "lesson") return;
    expect(lesson.steps.map((step) => step.kind)).toEqual(["rocket", "catch"]);
    // The drops come by chance after this level: it has only its own drop.
    expect(dropsIn(lesson)).toBe(false);
    expect(dropsIn(levelOf("rain"))).toBe(true);
    expect(dropsIn(levelOf("first-wings"))).toBe(false);
    expect(dropsIn(levelOf("mini-boss"))).toBe(true);
    expect(lesson.calm).toBe(false);
    expect(onlyPrimaryIn(lesson)).toBe(false);
  });

  it("gives the progress before a level: all levels before it are won", () => {
    expect(progressBefore("mini-boss")).toEqual({
      cleared: ["first-wings", "toolbox", "rain", "workshop"],
      pollen: 0,
      upgrades: NO_UPGRADES,
      spots: 7,
      forks: NO_FORKS,
      earned: {},
    });
    expect(progressBefore("first-wings")).toEqual(NEW_PROGRESS);
  });

  it("has each id one time", () => {
    expect(new Set(LEVEL_IDS).size).toBe(LEVEL_IDS.length);
  });

  it("plays the levels in their order: the next level is the first level that the player has not won", () => {
    expect(nextLevel(NEW_PROGRESS)?.id).toBe("first-wings");
    expect(
      nextLevel({
        cleared: ["first-wings"],
        pollen: 0,
        upgrades: NO_UPGRADES,
        spots: 7,
        forks: NO_FORKS,
        earned: {},
      })?.id,
    ).toBe("toolbox");
    // An unknown id (for example of a level that is gone) does no harm.
    expect(
      nextLevel({
        cleared: ["old-level", "first-wings"],
        pollen: 0,
        upgrades: NO_UPGRADES,
        spots: 7,
        forks: NO_FORKS,
        earned: {},
      })?.id,
    ).toBe("toolbox");
    expect(
      nextLevel({
        cleared: [...LEVEL_IDS],
        pollen: 0,
        upgrades: NO_UPGRADES,
        spots: 7,
        forks: NO_FORKS,
        earned: {},
      }),
    ).toBeNull();
  });

  it("opens the levels that the player won, and the next level", () => {
    expect(openLevels(NEW_PROGRESS).map((level) => level.id)).toEqual(["first-wings"]);
    expect(
      openLevels({
        cleared: ["first-wings"],
        pollen: 0,
        upgrades: NO_UPGRADES,
        spots: 7,
        forks: NO_FORKS,
        earned: {},
      }).map((level) => level.id),
    ).toEqual(["first-wings", "toolbox"]);
  });

  it("knows the part of each level", () => {
    expect(partOf(levelOf("toolbox")).id).toBe("tutorial");
    expect(() =>
      partOf({
        id: "first-wings",
        kind: "waves",
        waves: [],
        amount: 1,
        onlyPrimary: false,
        pollen: 0,
      }),
    ).toThrow();
  });

  it("gives a fifth more for no damage, and a tenth of the level more for all its pollen", () => {
    const level = levelOf("nest-entrance");
    expect(level.pollen).toBe(40);
    expect(bonusesOf(level, 39, false)).toEqual({ noDamage: 8, allPollen: 0 });
    expect(bonusesOf(level, 40, true)).toEqual({ noDamage: 0, allPollen: 4 });
    expect(mostPollenOf(level)).toBe(52);
    expect(mostPollenOf(levelOf("workshop"))).toBe(0);
    // A boss fight has no bonus for all pollen (the user, 2026-12-12).
    expect(bonusesOf(levelOf("queen"), 100, false)).toEqual({ noDamage: 20, allPollen: 0 });
    expect(mostPollenOf(levelOf("queen"))).toBe(120);
  });

  it("opens each workshop only one time: a visited one stays on the map, but the player cannot play it again", () => {
    const visited = progressBefore("mini-boss");
    const workshop = levelOf("workshop");
    expect(openLevels(visited)).toContain(workshop);
    expect(isClosed(workshop, visited)).toBe(true);
    expect(canPlay(workshop, visited)).toBe(false);
    expect(canPlay(workshop, progressBefore("workshop"))).toBe(true);
    // Other won levels can be played again, levels in the fog not.
    expect(canPlay(levelOf("rain"), visited)).toBe(true);
    expect(canPlay(levelOf("queen"), visited)).toBe(false);
  });

  it("closes a beaten boss, but not the other won levels", () => {
    const progress = progressBefore("fork-workshop");
    expect(isClosed(levelOf("mini-boss"), progress)).toBe(true);
    expect(canPlay(levelOf("mini-boss"), progress)).toBe(false);
    expect(canPlay(levelOf("mini-boss"), progressBefore("mini-boss"))).toBe(true);
    expect(canPlay(levelOf("toolbox"), progress)).toBe(true);
  });

  it("lets the end boss of a part drop the heart, a mini boss a little one, and no other level one", () => {
    const hearts = CAMPAIGN_LEVELS.map(({ level }) => [level.id, heartOf(level)] as const);
    expect(hearts.filter(([, heart]) => heart !== null)).toEqual([
      ["mini-boss", "heart"],
      ["bullet-ant", "little-heart"],
      ["seed-cracker", "little-heart"],
      ["queen", "heart"],
      ["giant-leafcutter", "little-heart"],
      ["giant-centipede", "little-heart"],
      ["stag-beetle", "heart"],
    ]);
  });

  it("lets drops come more often in the fight with the queen, and none before the player knows them", () => {
    expect(dropFactorIn(levelOf("queen"))).toBeGreaterThan(1);
    expect(dropFactorIn(levelOf("bullet-ant"))).toBe(1);
    expect(dropFactorIn(levelOf("tunnels"))).toBe(1);
    expect(dropFactorIn(levelOf("first-wings"))).toBe(0);
  });

  it("counts the pollen of Seven in a game: only the grains that he did not earn in this level before", () => {
    const level = levelOf("rain");
    const progress = { ...NEW_PROGRESS, pollen: 62, earned: { rain: 14 } };
    expect(pollenInGame(progress, level, 0)).toBe(62);
    expect(pollenInGame(progress, level, 14)).toBe(62);
    expect(pollenInGame(progress, level, 17)).toBe(65);
    expect(pollenInGame(progress, levelOf("mini-boss"), 5)).toBe(67);
  });

  it("skips the tutorial: its levels count as won without pollen, and what the player won stays", () => {
    const before = {
      ...progressBefore("toolbox"),
      pollen: 18,
      spots: 4,
      earned: { "first-wings": 18 },
    };
    expect(canSkipTutorial(before)).toBe(true);
    const after = progressAfterSkip(before);
    // He starts chapter 1 with all spots, as after the boss of the tutorial.
    expect(after).toEqual({
      ...before,
      cleared: progressBefore("fork-workshop").cleared,
      spots: 7,
    });
    expect(nextLevel(after)?.id).toBe("fork-workshop");
    expect(canSkipTutorial(after)).toBe(false);
  });

  it("counts a won level one time, and adds its pollen and its bonus; a replay gives only what is new", () => {
    const level = levelOf("first-wings");
    const first = progressAfterWin(NEW_PROGRESS, level, 10, true, 7);
    expect(first).toEqual({
      cleared: ["first-wings"],
      pollen: 10,
      upgrades: NO_UPGRADES,
      spots: 7,
      forks: NO_FORKS,
      earned: { "first-wings": 10 },
    });
    // The player plays a won level again and collects less: nothing new (else, he could collect pollen without end).
    // Seven keeps the spots that he has left at the end of the level.
    const worse = progressAfterWin(first, level, 8, true, 4);
    expect(worse).toEqual({ ...first, spots: 4 });
    // All 15 grains and the bonuses of 3 and 2: the 10 grains above the first 10 are new.
    expect(newPollen(worse, level, 15, false)).toBe(10);
    expect(progressAfterWin(worse, level, 15, false, 7)).toEqual({
      ...first,
      pollen: 20,
      earned: { "first-wings": 20 },
    });
  });

  it("has at least three levels with fights before each boss of a chapter", () => {
    for (const part of CAMPAIGN.slice(1)) {
      const fights = part.levels.filter((level) => level.kind !== "workshop");
      const bosses = fights.flatMap((level, index) => (level.kind === "boss" ? [index] : []));
      const before = bosses.map((index, boss) => index - (bosses[boss - 1] ?? -1) - 1);
      expect(Math.min(...before)).toBeGreaterThanOrEqual(3);
    }
  });

  it("gives each level a fixed sum of pollen, and no upgrade is for sale in the tutorial", () => {
    const sumOf = (ids: readonly string[]) => ids.reduce((sum, id) => sum + levelOf(id).pollen, 0);
    const before = (id: string) => sumOf(LEVEL_IDS.slice(0, LEVEL_IDS.indexOf(levelOf(id).id)));
    expect(sumOf(["first-wings", "toolbox", "rain", "mini-boss"])).toBe(100);
    expect(before("nest-workshop")).toBe(300);
    expect(before("cracker-workshop")).toBe(540);
    expect(before("queen-workshop")).toBe(730);
    for (const { level } of CAMPAIGN_LEVELS) {
      expect(level.pollen > 0).toBe(level.kind !== "workshop");
    }
    // The tutorial sells only spots (the user, 2026-12-12). In chapter 1: at most the fire power 3.
    expect(levelOf("workshop")).toMatchObject({ offers: [], upTo: NO_UPGRADES });
    for (const id of ["nest-workshop", "cracker-workshop", "queen-workshop"]) {
      expect(levelOf(id)).toMatchObject({
        offers: ["strength", "magazine"],
        upTo: { strength: 2, magazine: 1 },
      });
    }
    expect(UPGRADES.strength.prices).toEqual([150, 200, 300]);
    expect(UPGRADES.magazine.prices).toEqual([150, 250]);
  });

  it("names the highest fire power of a chapter, and in the tutorial the one of chapter 1", () => {
    for (const id of ["workshop", "nest-workshop", "queen-workshop"]) {
      expect(highestFirePower(levelOf(id))).toBe(3);
    }
    for (const id of ["barrel-workshop", "beetle-workshop"]) {
      expect(highestFirePower(levelOf(id))).toBe(4);
    }
  });

  it("has enough pollen in chapter 2 for its two upgrades", () => {
    const pollenBetween = (from: string, to: string) => {
      const ids: readonly string[] = LEVEL_IDS;
      return CAMPAIGN_LEVELS.slice(ids.indexOf(from), ids.indexOf(to)).reduce(
        (sum, { level }) => sum + level.pollen,
        0,
      );
    };
    const first = pollenBetween("barrel-workshop", "leafcutter-workshop");
    const second = pollenBetween("leafcutter-workshop", "beetle-workshop");
    expect([first, second]).toEqual([342, 390]);
    // The fire power 4 costs 300, the second step of the magazine 250.
    expect(levelOf("queen").pollen + first + second).toBeGreaterThan(300 + 250);
  });

  it("keeps at least 3 spots after a won level, and sells spots in the workshop at rising prices, up to all", () => {
    expect(progressAfterWin(NEW_PROGRESS, levelOf("first-wings"), 0, true, 1).spots).toBe(
      LEAST_SPOTS,
    );
    expect([3, 4, 5, 6].map(spotPrice)).toEqual([15, 20, 25, 30]);
    expect(priceOfAllSpots(3)).toBe(90);
    expect(priceOfAllSpots(7)).toBe(0);
    const few = { ...NEW_PROGRESS, spots: 3, pollen: 40 };
    expect(canBuySpot(few)).toBe(true);
    const one = progressAfterSpot(few);
    expect(one).toEqual({ ...few, spots: 4, pollen: 25 });
    // The next spot costs 20: 25 pollen buy it, then 5 are left, too few for the third one.
    const two = progressAfterSpot(one);
    expect(two).toEqual({ ...few, spots: 5, pollen: 5 });
    expect(canBuySpot(two)).toBe(false);
    expect(progressAfterSpot(two)).toBe(two);
    // All spots: nothing to buy.
    const full = { ...NEW_PROGRESS, pollen: 100 };
    expect(canBuySpot(full)).toBe(false);
    expect(progressAfterSpot(full)).toBe(full);
  });

  it("gives a wave of a level its moves, or the classic block", () => {
    const entrance = levelOf("nest-entrance");
    expect(movesOfWave(entrance, 0)).toEqual({
      formation: "ring",
      entry: "heart",
      motion: "orbit",
    });
    expect(movesOfWave(entrance, 9)).toBeNull();
    expect(movesOfWave(levelOf("toolbox"), 0)).toBeNull();
    expect(movesOfWave(levelOf("storerooms"), 0)).toBeNull();
    const [first, second] = wavesOfLevel(entrance);
    expect(first?.ants).toMatchObject({ formation: "ring", entry: "heart", motion: "orbit" });
    expect(second?.fireants).toMatchObject({ formation: "wheels", entry: "swoop", motion: "sway" });
    // In a mixed wave, a kind can have its own way in and its own formation.
    const [, , third] = wavesOfLevel(entrance);
    expect(third?.ants).toMatchObject({ formation: "block", entry: "sides", motion: "dive" });
    expect(third?.leafcutters).toMatchObject({ entry: "rain", motion: "dive" });
    const last = wavesOfLevel(levelOf("tunnels"))[3];
    expect(last?.carpenters).toMatchObject({ formation: "checker", entry: "sides" });
    // A lesson keeps the classic block.
    expect(wavesOfLevel(levelOf("toolbox"))[0]?.ants).toMatchObject({
      formation: "block",
      entry: "corners",
      motion: "sway",
    });
  });

  it("gives each wave of a level of the chapters its own motion and its own way in", () => {
    for (const { part, level } of CAMPAIGN_LEVELS) {
      if (part.id === "tutorial" || level.kind !== "waves") continue;
      const waves = wavesOfLevel(level);
      const moves = level.waves.map((_, index) => movesOfWave(level, index));
      // Each wave with a block has its moves.
      waves.forEach((wave, index) => {
        expect(blocksIn(wave) > 0).toBe(moves[index] !== null);
      });
      const named = moves.filter((one) => one !== null);
      expect(new Set(named.map((one) => one.motion)).size).toBe(named.length);
      // Each way in comes one time in a level. A flyby and the lanes have no way in: their entry does not count.
      const entries = waves.flatMap((wave, index) => {
        const one = moves[index];
        return one != null && "entry" in one ? blockWays(wave) : [];
      });
      expect(new Set(entries).size).toBe(entries.length);
      // A mixed wave keeps the formations of its bands, and its bands move in step.
      waves.forEach((wave, index) => {
        const one = moves[index];
        if (one === null || one === undefined || blocksIn(wave) < 2) return;
        expect(one.formation).toBeUndefined();
        expect(BAND_MOTIONS).toContain(one.motion);
      });
    }
    // The levels get a mix: chapter 1 uses each motion, each new way in and each new formation.
    const all = CAMPAIGN_LEVELS.flatMap(({ level }) =>
      level.kind === "waves" ? (level.moves ?? []) : [],
    ).filter((one) => one !== null);
    for (const motion of BLOCK_MOTIONS) expect(all.map((one) => one.motion)).toContain(motion);
    const ways = all.flatMap((one) => [
      ...("entry" in one ? [one.entry] : []),
      ...Object.values(one.own ?? {}).map((own) => own.entry),
    ]);
    for (const entry of BLOCK_ENTRIES) expect(ways).toContain(entry);
    for (const formation of ["ring", "wheels", "squads", "checker", "pillars", "coil"] as const) {
      expect(all.map((one) => one.formation)).toContain(formation);
    }
  });

  it("builds the waves of a level: its choices of the enemies with its amount, its rain, or its boss", () => {
    const toolbox = levelOf("toolbox");
    const waves = wavesOfLevel(toolbox);
    // The ants and the caterpillars come together, in one wave (the user's wish). Then fire ants: another kind of ant.
    expect(waves).toHaveLength(2);
    expect(waves[0]?.ants).toBeDefined();
    expect(waves[0]?.caterpillars).toBeDefined();
    expect(Object.keys(waves[1] ?? {})).toEqual(["fireants"]);
    expect(wavesOfLevel(levelOf("rain"))).toEqual([{ rain: { seconds: 35 } }]);
    expect(wavesOfLevel(levelOf("mini-boss"))).toEqual([BOSS_WAVES.bigcaterpillar]);
  });
});
