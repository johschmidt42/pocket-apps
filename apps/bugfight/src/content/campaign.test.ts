import { CHANCE_DROPS } from "./drops.ts";
import { STONE_FORK } from "./forks.ts";
import { FLOOD } from "./flood.ts";
import { describe, expect, it } from "vitest";
import { LEAST_SPOTS, spotPrice, UPGRADES } from "./upgrades.ts";
import { TALISMANS } from "./talismans.ts";
import { offersIn, shopOf, ONLY_SPOTS } from "./workshop.ts";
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
  bubblesOf,
  progressAfterSkip,
  SKIP_POLLEN,
  workshopsUpTo,
  soldBefore,
  canSkipTutorial,
  progressAfterWin,
  bonusesWon,
  progressBefore,
  progressOfAll,
  withAllOwned,
  wavesOfLevel,
  viewOfHazard,
  viewOfLevel,
  type CampaignLevel,
} from "./campaign.ts";
import {
  ANT_QUEEN,
  BAND_MOTIONS,
  BLOCK_ENTRIES,
  BLOCK_MOTIONS,
  type BlockEntry,
  HONEY,
  NUPTIAL,
  ROOF,
} from "./enemies.ts";
import { canPlaySide } from "../sim/side-view.ts";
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

describe("the view of a level", () => {
  it("is the front, but a level can say that it plays from the side, and the rolling bales always do", () => {
    const ants = CAMPAIGN_LEVELS.map(({ level }) => level).find(({ kind }) => kind === "waves")!;
    expect(viewOfLevel(ants)).toBe("front");
    expect(viewOfLevel({ ...ants, view: "side" } as CampaignLevel)).toBe("side");
    expect(viewOfHazard("bales")).toBe("side");
    expect(viewOfLevel(levelOf("flood"))).toBe("front");
    expect(viewOfLevel(levelOf("mini-boss"))).toBe("front");
  });

  it("is the side only with enemies that can come from there", () => {
    const wrong = CAMPAIGN_LEVELS.map(({ level }) => level)
      .filter((level) => level.kind === "waves" && viewOfLevel(level) === "side")
      .filter((level) => !wavesOfLevel(level).every(canPlaySide));
    expect(wrong.map(({ id }) => id)).toEqual([]);
  });
});

describe("the campaign", () => {
  it("starts with the tutorial in the garden: two lessons, the shower of rain and the mini boss", () => {
    expect(CAMPAIGN.map((part) => part.id)).toEqual([
      "tutorial",
      "chapter1",
      "chapter2",
      "chapter3",
      "chapter4",
      "chapter5",
      "chapter6",
      "chapter7",
      "chapter8",
      "chapter9",
    ]);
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
    // The fork of the stones is the first level of the chapter (the user, 2026-12-10), on the trails at the entrance.
    expect(chapter?.levels[0]).toMatchObject({
      id: "fork-workshop",
      fork: STONE_FORK,
      greeting: "fork",
      form: "trails",
    });
    // Two chapters with a fork, then one with a gift of the mentor (the user, 2026-12-23): always in the first level.
    // The gifts of the chapters 6 and 9 are open (the user, 2026-12-26).
    const forks = CAMPAIGN_LEVELS.filter(
      ({ level }) => level.kind === "workshop" && level.fork !== undefined,
    );
    expect(forks.map(({ level }) => level)).toEqual(
      [1, 2, 4, 5, 7, 8].map((chapterOf) => CAMPAIGN[chapterOf]?.levels[0]),
    );
    const gifts = CAMPAIGN.map(({ levels: [first] }) =>
      first?.kind === "workshop" ? (first.gifts ?? null) : null,
    );
    expect(gifts).toEqual([
      ...[null, null, null, ["firefly", "butterfly"]],
      ...[null, null, null, null, null, null],
    ]);
    expect(levelOf("potting-workshop")).toMatchObject({ kind: "workshop", greeting: "sun" });
    expect(levelOf("field-workshop")).toMatchObject({ kind: "workshop", greeting: "harvest" });
    expect(CAMPAIGN.slice(-4).map((part) => part.levels[0]?.id)).toEqual([
      "potting-workshop",
      "field-workshop",
      "cave-workshop",
      "autumn-workshop",
    ]);
    // The two mini bosses: the bullet ant first, at least 3 levels before the seed cracker (the user, 2026-12-10).
    const ids = chapter?.levels.map((level) => level.id) ?? [];
    expect(levelOf("bullet-ant")).toMatchObject({ boss: "bulletant", form: "burrow" });
    expect(ids.indexOf("seed-cracker") - ids.indexOf("bullet-ant")).toBeGreaterThan(3);
    // A workshop comes after each mini boss.
    expect(ids[ids.indexOf("bullet-ant") + 1]).toBe("nest-workshop");
    expect(ids[ids.indexOf("seed-cracker") + 1]).toBe("cracker-workshop");
    expect(levelOf("cracker-workshop")).toMatchObject({
      greeting: "grains",
      form: "granary",
    });
    // The workshops of the nest: high mounds, the second one at the pit of the pupae with a pupa case. Each has its own
    // trick and its own greeting, and each sells one step more. The second one comes just before the queen.
    expect(levelOf("nest-workshop")).toMatchObject({
      shop: { stand: "mound", trick: "loops" },
      greeting: "disguise",
      form: "burrow",
    });
    expect(levelOf("queen-workshop")).toMatchObject({
      shop: { stand: "brood", trick: "twist" },
      greeting: "ahead",
      form: "nursery",
    });
    expect(formOf(levelOf("queen-workshop"))).toBe("nursery");
    expect(chapter?.levels.at(-2)?.id).toBe("queen-workshop");
    // The honey chamber plays at the stores with the honey, with its passes of honeypot ants.
    expect(levelOf("honey-chamber")).toMatchObject({ hazard: "honey", form: "stores" });
    expect(wavesOfLevel(levelOf("honey-chamber"))).toEqual([{ honey: { passes: HONEY.passes } }]);
    // After the roof crumbled, the brook floods the tunnels that it laid bare.
    expect(levelOf("flood")).toMatchObject({ hazard: "flood", form: "brookside" });
    expect(wavesOfLevel(levelOf("flood"))).toEqual([
      { flood: { rafts: FLOOD.rafts, jets: FLOOD.jets } },
    ]);
    // The nuptial flight plays on the meadow over the nest, with its swarms. It took the place of the cave-in.
    expect(levelOf("nuptial-flight")).toMatchObject({ hazard: "nuptial", form: "meadow" });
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
      form: "anthill",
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

  it("deals two talismans in each workshop after the tutorial, enough for all of them, and sells no second place for a special weapon", () => {
    const shops = CAMPAIGN_LEVELS.flatMap(({ part, level }) =>
      level.kind === "workshop" ? [{ id: level.id, part: part.id, stock: level.stock }] : [],
    );
    const dealt = shops.map(({ stock }) => stock.talismans);
    expect(dealt).toEqual([0, ...dealt.slice(1).map(() => 2)]);
    expect(dealt.reduce((sum, count) => sum + count)).toBeGreaterThan(TALISMANS.length);
    const first = ["rocket", "silk"];
    const specials = {
      tutorial: [],
      chapter1: first,
      chapter2: first,
      chapter3: [...first, "berries"],
      chapter4: [...first, "berries", "balsam"],
      chapter5: [...first, "berries", "balsam", "cork"],
      chapter6: [...first, "berries", "balsam", "cork", "doll"],
      chapter7: [...first, "berries", "balsam", "cork", "doll", "spring", "vortex"],
      chapter8: [...first, "berries", "balsam", "cork", "doll", "spring", "vortex"],
      chapter9: [...first, "berries", "balsam", "cork", "doll", "spring", "vortex"],
    };
    for (const { id, part, stock } of shops) {
      // The corks come after the fork of chapter 5, and the air vortex after the Diva.
      const known = specials[part].filter(
        (s) =>
          (s !== "cork" || id !== "attachment-workshop") &&
          (s !== "vortex" || id !== "field-workshop"),
      );
      expect(stock.specials).toEqual(known);
    }
  });

  it("gives more pollen with the pollen pouch, and does not count it as earned", () => {
    const level = levelOf("first-wings");
    const talismans = { owned: ["pouch" as const], worn: ["pouch" as const], places: 1 };
    const won = progressAfterWin({ ...NEW_PROGRESS, talismans }, level, 10, true, 7);
    expect(won).toMatchObject({ pollen: 12, earned: { "first-wings": 10 } });
    // Without the pouch at his neck, it gives nothing.
    const aside = { ...NEW_PROGRESS, talismans: { ...talismans, worn: [] } };
    expect(progressAfterWin(aside, level, 10, true, 7).pollen).toBe(10);
  });

  it("gives more pollen with the thistle head too, on top of the pouch, and does not count it as earned", () => {
    const level = levelOf("first-wings");
    const worn = ["pouch" as const, "thistle" as const];
    const talismans = { owned: worn, worn, places: 2 };
    // 10 new grains: 2 from the pouch and 3 from the thistle head.
    const won = progressAfterWin({ ...NEW_PROGRESS, talismans }, level, 10, true, 7);
    expect(won).toMatchObject({ pollen: 15, earned: { "first-wings": 10 } });
  });

  it("starts a later chapter with the first way of each fork before it, and all levels with both", () => {
    expect(progressBefore("barrel-workshop").ways).toEqual({ pierce: 1 });
    expect(progressOfAll()).toMatchObject({
      ways: { pierce: 1, double: 1 },
      forks: { core: "pierce", barrel: "double" },
    });
  });

  it("names the parts in which the player can play, and the level that the map shows in each", () => {
    const tutorial = CAMPAIGN[0]!;
    const chapter = CAMPAIGN[1]!;
    const start = { ...NEW_PROGRESS, cleared: [] };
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

  it("has the lesson The Toolbox: a spot after a raindrop, a charge for the silk bomb, then ants with a rush and a shield", () => {
    const lesson = levelOf("toolbox");
    expect(lesson.kind).toBe("lesson");
    if (lesson.kind !== "lesson") return;
    expect(lesson.steps).toMatchObject([
      { kind: "catch", drop: "spot" },
      { kind: "silk", chargeBubble: true },
    ]);
    // All four drops: the spot, the charge of the silk bomb, and the bubbles of the two waves.
    expect(bubblesOf(lesson)).toEqual(["rush", "shield"]);
    expect([...bubblesOf(lesson), "spot", "charge"].toSorted()).toEqual(
      [...CHANCE_DROPS].toSorted(),
    );
    expect(bubblesOf(levelOf("rain"))).toEqual([]);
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
      ...NEW_PROGRESS,
      cleared: ["first-wings", "toolbox", "rain", "workshop"],
    });
    expect(progressBefore("first-wings")).toEqual(NEW_PROGRESS);
  });

  it("has each id one time", () => {
    expect(new Set(LEVEL_IDS).size).toBe(LEVEL_IDS.length);
  });

  it("plays the levels in their order: the next level is the first level that the player has not won", () => {
    expect(nextLevel(NEW_PROGRESS)?.id).toBe("first-wings");
    expect(nextLevel({ ...NEW_PROGRESS, cleared: ["first-wings"] })?.id).toBe("toolbox");
    // An unknown id (for example of a level that is gone) does no harm.
    expect(nextLevel({ ...NEW_PROGRESS, cleared: ["old-level", "first-wings"] })?.id).toBe(
      "toolbox",
    );
    expect(nextLevel({ ...NEW_PROGRESS, cleared: [...LEVEL_IDS] })).toBeNull();
  });

  it("opens the levels that the player won, and the next level", () => {
    expect(openLevels(NEW_PROGRESS).map((level) => level.id)).toEqual(["first-wings"]);
    expect(
      openLevels({ ...NEW_PROGRESS, cleared: ["first-wings"] }).map((level) => level.id),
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
      ["fly-lord", "little-heart"],
      ["harvestman", "little-heart"],
      ["wasp-queen", "heart"],
      ["emperor-dragonfly", "little-heart"],
      ["master-builder", "little-heart"],
      ["giant-mosquito", "heart"],
      ["deathwatch", "little-heart"],
      ["roach-king", "little-heart"],
      ["iron-woodlouse", "heart"],
      ["walking-leaf", "little-heart"],
      ["atlas-moth", "little-heart"],
      ["praying-mantis", "heart"],
      ["diva", "little-heart"],
      ["black-biker", "little-heart"],
      ["green-knight", "heart"],
      ["blind-watchman", "little-heart"],
      ["the-count", "little-heart"],
      ["great-weaver", "heart"],
      ["drillmaster", "little-heart"],
      ["fog-crow", "little-heart"],
      ["thorn-king", "heart"],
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
    // He starts chapter 1 with all spots, as after the boss of the tutorial, and with some pollen. He keeps his silk bomb.
    expect(after).toEqual({
      ...before,
      cleared: progressBefore("fork-workshop").cleared,
      pollen: SKIP_POLLEN,
      spots: 7,
    });
    expect(after.specials).toEqual({ owned: ["silk"], worn: ["silk"], places: 1 });
    // More pollen than that stay.
    expect(progressAfterSkip({ ...before, pollen: 64 }).pollen).toBe(64);
    expect(nextLevel(after)?.id).toBe("fork-workshop");
    expect(canSkipTutorial(after)).toBe(false);
  });

  it("knows what the workshops before a level sold: before the first one of chapter 1, only the spots and the choice", () => {
    const level = (id: string) => {
      const found = CAMPAIGN.flatMap(({ levels }) => levels).find((entry) => entry.id === id);
      if (found === undefined) throw new Error(id);
      return found;
    };
    // No workshop before it sold a thing: there, all things are new.
    expect(soldBefore(level("first-wings"))).toBeNull();
    expect(soldBefore(level("fork-workshop"))).toBeNull();
    expect(() => soldBefore({ ...level("first-wings") })).toThrow("not in the campaign");
    const nest = soldBefore(level("nest-workshop"));
    expect(nest).toMatchObject({ strength: 2, pierce: 4, rocket: 4 });
    expect(nest?.charges).toBeUndefined();
    // Chapter 2 sold one more step of the strength, and the barrel. At its fork, the choice showed both ways.
    expect(soldBefore(level("barrel-workshop"))).toMatchObject({ strength: 2, double: 1, long: 1 });
    const picnic = soldBefore(level("drum-workshop"));
    expect(picnic).toMatchObject({ strength: 3, charges: 1, double: 4, rocket: 4 });
    expect(picnic?.berries).toBeUndefined();
    // The fork of the drum is in chapter 7.
    expect(picnic?.refill).toBeUndefined();
    expect(soldBefore(level("field-workshop"))).toMatchObject({ refill: 1, finale: 1, doll: 4 });
  });

  it("gives a workshop the music of the levels after it, not of the levels before it", () => {
    const at = (id: string) => workshopsUpTo(levelOf(id));
    expect(at("fork-workshop")).toBe(at("nest-entrance"));
    expect(at("nest-workshop")).toBe(at("storerooms"));
    expect(at("cracker-workshop")).toBe(at("crumbling-roof"));
    expect(at("barrel-workshop")).toBe(at("forest-edge"));
    expect(at("leafcutter-workshop")).toBe(at("mushroom-glade"));
    expect(at("centipede-workshop")).toBe(at("leaf-litter"));
  });

  it("gives the levels after each workshop of a chapter the next variation of the music", () => {
    const turns = CAMPAIGN.flatMap(({ levels }) =>
      levels
        .filter(({ kind }) => kind === "waves" || kind === "hazard")
        .map((level) => [level.id, workshopsUpTo(level)]),
    );
    expect(Object.fromEntries(turns)).toEqual({
      rain: 0,
      "nest-entrance": 0,
      tunnels: 0,
      "nuptial-flight": 0,
      storerooms: 1,
      "honey-chamber": 1,
      "fungus-garden": 1,
      "crumbling-roof": 2,
      flood: 2,
      "brood-chambers": 2,
      "forest-edge": 0,
      "dead-wood": 0,
      puffballs: 0,
      "leaf-road": 0,
      "mushroom-glade": 1,
      "egg-thieves": 1,
      "spider-thicket": 1,
      "leaf-litter": 2,
      "ball-rollers": 2,
      "old-oak": 2,
      "picnic-lawn": 0,
      "picnic-blanket": 0,
      "fly-swatter": 0,
      "cream-cake": 0,
      melon: 1,
      grill: 1,
      popcorn: 1,
      "jam-jars": 2,
      "bottle-run": 2,
      "paper-nest": 2,
      "misty-shore": 0,
      reeds: 0,
      frog: 0,
      "water-lilies": 0,
      "before-storm": 1,
      thunderstorm: 1,
      "wild-brook": 1,
      "day-dance": 2,
      "water-pearl": 2,
      "black-water": 2,
      "cellar-stairs": 0,
      pantry: 0,
      mousetraps: 0,
      "wine-cellar": 0,
      "coal-cellar": 1,
      "coal-chute": 1,
      "boiler-room": 1,
      "old-drain": 2,
      candlelight: 2,
      "old-vault": 2,
      "seed-trays": 0,
      "tomato-house": 0,
      "pest-control": 0,
      "orchid-house": 0,
      "cactus-house": 1,
      "midday-heat": 1,
      "palm-house": 1,
      "bog-bench": 2,
      "feeding-time": 2,
      jungle: 2,
      "morning-dew": 0,
      "long-rows": 0,
      "the-harvester": 0,
      "big-blossoms": 0,
      crosswind: 1,
      "the-pinwheel": 1,
      "poppy-strip": 1,
      "stubble-field": 2,
      "rolling-bales": 2,
      scarecrow: 2,
      "cave-mouth": 0,
      dripstones: 0,
      "dripstone-organ": 0,
      "crystal-hall": 0,
      "silk-gallery": 1,
      "glowing-curtain": 1,
      trapdoors: 1,
      "black-lake": 2,
      "the-echo": 2,
      "the-larder": 2,
      windfall: 0,
      "under-the-oak": 0,
      "chestnut-rain": 0,
      "ivy-wall": 0,
      "pumpkin-patch": 1,
      "the-kite": 1,
      "morning-fog": 1,
      "cold-night": 2,
      "first-frost": 2,
      "last-feast": 2,
    });
  });

  it("counts a won level one time, and adds its pollen and its bonus; a replay gives only what is new", () => {
    const level = levelOf("first-wings");
    const first = progressAfterWin(NEW_PROGRESS, level, 10, true, 7);
    expect(first).toEqual({
      ...NEW_PROGRESS,
      cleared: ["first-wings"],
      pollen: 10,
      earned: { "first-wings": 10 },
    });
    // The player plays a won level again and collects less: nothing new (else, he could collect pollen without end).
    // Seven keeps the spots that he has left at the end of the level.
    const worse = progressAfterWin(first, level, 8, true, 4);
    expect(worse).toEqual({ ...first, spots: 4 });
    // All 15 grains and the bonuses of 3 and 2: the 10 grains above the first 10 are new.
    expect(newPollen(worse, level, 15, false)).toBe(10);
    // The map keeps both bonuses of this game (the user's wish, 2026-12-15).
    expect(progressAfterWin(worse, level, 15, false, 7)).toEqual({
      ...first,
      pollen: 20,
      earned: { "first-wings": 20 },
      bonuses: { noDamage: ["first-wings"], allPollen: ["first-wings"] },
    });
  });

  it("keeps each bonus of a level for the map, also from two games, and none for a workshop or all pollen of a boss", () => {
    const level = levelOf("toolbox");
    const hurt = progressAfterWin(NEW_PROGRESS, level, level.pollen, true, 7);
    expect(bonusesWon(hurt, level)).toEqual({ noDamage: false, allPollen: true });
    const both = progressAfterWin(hurt, level, 3, false, 7);
    expect(bonusesWon(both, level)).toEqual({ noDamage: true, allPollen: true });
    // A second game does not add the level twice.
    expect(progressAfterWin(both, level, level.pollen, false, 7).bonuses).toEqual(both.bonuses);
    // A bonus counts only when it gives pollen, as on the screen after the level: 2 grains give no bonus.
    expect(progressAfterWin(NEW_PROGRESS, level, 2, false, 7).bonuses).toEqual(
      NEW_PROGRESS.bonuses,
    );
    const workshop = levelOf("workshop");
    expect(progressAfterWin(NEW_PROGRESS, workshop, 0, false, 7).bonuses).toEqual(
      NEW_PROGRESS.bonuses,
    );
    const boss = levelOf("mini-boss");
    expect(progressAfterWin(NEW_PROGRESS, boss, boss.pollen, false, 7).bonuses).toEqual({
      noDamage: ["mini-boss"],
      allPollen: [],
    });
    const beaten = { ...NEW_PROGRESS, earned: { "mini-boss": mostPollenOf(boss) } };
    expect(bonusesWon(beaten, boss)).toEqual({ noDamage: true, allPollen: false });
    // A file of before version 14 knows no bonus: a level with all its pollen shows both.
    const old = { ...NEW_PROGRESS, earned: { toolbox: mostPollenOf(level) } };
    expect(bonusesWon(old, level)).toEqual({ noDamage: true, allPollen: true });
    expect(bonusesWon(NEW_PROGRESS, level)).toEqual({ noDamage: false, allPollen: false });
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
    expect(before("cracker-workshop")).toBe(526);
    expect(before("queen-workshop")).toBe(716);
    for (const { level } of CAMPAIGN_LEVELS) {
      expect(level.pollen > 0).toBe(level.kind !== "workshop");
    }
    // The tutorial sells only spots (the user, 2026-12-12). In chapter 1: at most the fire power 3.
    expect(levelOf("workshop")).toMatchObject({ stock: ONLY_SPOTS });
    for (const id of ["fork-workshop", "nest-workshop", "cracker-workshop", "queen-workshop"]) {
      expect(levelOf(id)).toMatchObject({
        stock: { upgrades: { strength: 2, magazine: 1, charges: 0 } },
      });
    }
    expect(UPGRADES.strength.prices).toEqual([100, 200, 300, 400, 500, 600, 700, 800]);
    expect(UPGRADES.magazine.prices).toEqual([150, 250, 350, 450, 550]);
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
    expect([first, second]).toEqual([342, 530]);
    // The fire power 4 costs 300, the second step of the magazine 250.
    expect(levelOf("queen").pollen + first + second).toBeGreaterThan(300 + 250);
  });

  it("keeps at least 3 spots after a won level, and each spot costs more than the one before", () => {
    expect(progressAfterWin(NEW_PROGRESS, levelOf("first-wings"), 0, true, 1).spots).toBe(
      LEAST_SPOTS,
    );
    expect(progressAfterWin(NEW_PROGRESS, levelOf("first-wings"), 0, true, 1, "hard").spots).toBe(
      1,
    );
    expect(progressAfterWin(NEW_PROGRESS, levelOf("first-wings"), 0, true, 1, "easy").spots).toBe(
      7,
    );
    expect([3, 4, 5, 6].map(spotPrice)).toEqual([15, 20, 25, 30]);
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

  it("lets the water flow faster in the wild brook than in the pond", () => {
    const flows = (id: string) =>
      wavesOfLevel(levelOf(id)).flatMap((wave) => wave.waterscorpions?.flow ?? []);
    expect(Math.min(...flows("wild-brook"))).toBeGreaterThan(Math.max(...flows("black-water")));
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
    // The levels get a mix: the chapters use each motion, each new way in and each new formation.
    const all = CAMPAIGN_LEVELS.flatMap(({ level }) =>
      level.kind === "waves" ? (level.moves ?? []) : [],
    ).filter((one) => one !== null);
    for (const motion of BLOCK_MOTIONS) expect(all.map((one) => one.motion)).toContain(motion);
    const ways = all.flatMap((one) => [
      ...("entry" in one ? [one.entry] : []),
      ...Object.values(one.own ?? {}).map((own) => own.entry),
    ]);
    for (const entry of BLOCK_ENTRIES) expect(ways).toContain(entry);
    const shapes = ["ring", "wheels", "squads", "checker", "pillars", "coil"] as const;
    const flights = ["windmill", "daisy", "chevrons", "hourglass"] as const;
    const things = ["lily", "fish", "paperboat"] as const;
    for (const formation of [...shapes, ...flights, ...things]) {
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

it("gives Seven all that the workshops sell with ?owned=all: the last workshop has no price left", () => {
  const level = CAMPAIGN_LEVELS.map((entry) => entry.level).findLast(
    (one) => one.kind === "workshop",
  );
  if (level?.kind !== "workshop") throw new Error("no workshop");
  const progress = withAllOwned({ ...NEW_PROGRESS, pollen: 9999 });
  const states = offersIn(shopOf(level, progress), progress).map(({ item, state }) => [
    item,
    state.kind,
  ]);
  expect(states.length).toBeGreaterThan(20);
  expect(states.filter(([, kind]) => kind === "price")).toEqual([]);
});
