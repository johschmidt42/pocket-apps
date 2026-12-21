import { describe, expect, test } from "vitest";
import {
  canFight,
  DEFAULT_ROUND,
  MAX_KINDS,
  playedWaves,
  roundOf,
  toggleChoice,
  WAVE_CHOICES,
  FAMILIES,
  FAMILY_CHOICES,
  familyOf,
  waveOfChoices,
  wavesOfFight,
  wavesOfRound,
  withStep,
  RANDOM,
  rollRound,
  WAVE_ITEMS,
  type Round,
} from "./rounds.ts";
import { BOSS_WAVES, WAVES } from "./waves.ts";
import { ANT, BODY_GAP, CARPENTER, LEAFCUTTER, MOSQUITO, WOODANT } from "./enemies.ts";

describe("a round", () => {
  test("starts with one wave of ants, and offers each choice but 'all' for a wave", () => {
    expect(playedWaves(DEFAULT_ROUND.waves)).toEqual([["ants"]]);
    expect(WAVE_CHOICES).not.toContain("all");
    expect(WAVE_CHOICES).toContain("mothers");
    expect(roundOf("all").waves[0]).toEqual(["all"]);
  });

  test("a wave takes up to 3 choices, and a choice goes out with a second click", () => {
    let round = toggleChoice(DEFAULT_ROUND, 0, "mosquitoes");
    round = toggleChoice(round, 0, "beetles");
    expect(round.waves[0]).toEqual(["ants", "mosquitoes", "beetles"]);
    // Full: no fourth choice.
    expect(toggleChoice(round, 0, "wasps")).toBe(round);
    expect(round.waves[0]).toHaveLength(MAX_KINDS);
    round = toggleChoice(round, 0, "mosquitoes");
    expect(round.waves[0]).toEqual(["ants", "beetles"]);
    // A wave that does not exist changes nothing.
    expect(toggleChoice(round, 7, "ants")).toBe(round);
  });

  test("takes out the last enemy too, and then the round cannot start", () => {
    expect(canFight(DEFAULT_ROUND)).toBe(true);
    const empty = toggleChoice(DEFAULT_ROUND, 0, "ants");
    expect(empty.waves).toEqual([[], [], [], [], []]);
    expect(canFight(empty)).toBe(false);
    // A boss fight needs no waves.
    expect(canFight({ ...empty, fight: "boss" })).toBe(true);
    // With a second wave, the first one can be empty: it is not played.
    const two = toggleChoice(DEFAULT_ROUND, 2, "wasps");
    const emptied = toggleChoice(two, 0, "ants");
    expect(playedWaves(emptied.waves)).toEqual([["wasps"]]);
    expect(canFight(emptied)).toBe(true);
  });

  test("the settings have three steps each", () => {
    const round = withStep(DEFAULT_ROUND, "toughness", "high");
    expect(round.settings).toEqual({
      amount: "normal",
      toughness: "high",
      pollen: "normal",
    });
  });

  test("the dice makes a wave random, and a choice replaces the dice", () => {
    const random = toggleChoice(toggleChoice(DEFAULT_ROUND, 0, "wasps"), 0, RANDOM);
    expect(random.waves[0]).toEqual([RANDOM]);
    expect(toggleChoice(random, 0, "hornets").waves[0]).toEqual(["hornets"]);
    // The dice out again: the wave is empty.
    expect(toggleChoice(random, 0, RANDOM).waves[0]).toEqual([]);
    expect(WAVE_ITEMS.at(-1)).toBe(RANDOM);
  });

  test("the dice rolls 1 to 3 different choices for a random wave, with the numbers of the game", () => {
    const round: Round = { ...DEFAULT_ROUND, waves: [["ants"], [RANDOM], [], [RANDOM], []] };
    // A fixed list of numbers: 3 choices, then 1 choice.
    const numbers = [0.99, 0, 0, 0, 0.1, 0.5];
    const rolled = rollRound(round, () => numbers.shift() ?? 0);
    expect(rolled[0]).toEqual(["ants"]);
    expect(rolled[1]).toEqual(["ants", "carpenters", "fireants"]);
    expect(rolled[2]).toEqual([]);
    expect(rolled[3]).toHaveLength(1);
    // Many rolls: always 1 to 3 different choices of the setup.
    let seed = 1;
    const next = () => {
      seed = (seed * 16807) % 2147483647;
      return seed / 2147483647;
    };
    for (let roll = 0; roll < 50; roll++) {
      const [, wave = []] = rollRound(round, next);
      expect(wave.length).toBeGreaterThanOrEqual(1);
      expect(wave.length).toBeLessThanOrEqual(MAX_KINDS);
      expect(new Set(wave).size).toBe(wave.length);
      expect(wave.every((choice) => WAVE_CHOICES.some((other) => other === choice))).toBe(true);
    }
  });
});

describe("the fight of a round", () => {
  test("is its waves, or one wave with its boss alone: the amount does not change a boss", () => {
    const rolled = [["ants"], [], ["wasps"], [], []] satisfies Round["waves"];
    const round: Round = { ...DEFAULT_ROUND, waves: rolled };
    expect(wavesOfFight(round, rolled)).toEqual(wavesOfRound(rolled, round.settings));
    const boss: Round = {
      ...round,
      fight: "boss",
      settings: { ...round.settings, amount: "high" },
    };
    expect(wavesOfFight(boss, rolled)).toEqual([BOSS_WAVES.bigcaterpillar]);
  });
});

describe("the waves of a round", () => {
  test("one choice at the normal amount is its wave", () => {
    expect(
      wavesOfRound(
        DEFAULT_ROUND.waves.map((wave) => wave.filter((item) => item !== RANDOM)),
        DEFAULT_ROUND.settings,
      ),
    ).toEqual([WAVES.ants]);
    expect(waveOfChoices(["mothers"], 1)).toBe(WAVES.mothers);
  });

  test("the amount changes the number of the enemies of each group", () => {
    const many = waveOfChoices(["ants"], 1.5).ants!;
    const few = waveOfChoices(["ants"], 0.5).ants!;
    expect(many.columns * many.rows).toBeGreaterThan(50);
    expect(few.columns * few.rows).toBeLessThan(25);
    // A wider block keeps in the field.
    expect((many.columns - 1) * many.spacingX).toBeLessThanOrEqual(1150);
    expect(waveOfChoices(["mosquitoes"], 1.5).mosquitoes!.squads).toBe(6);
    expect(waveOfChoices(["wasps"], 0.5).wasps!.wasps).toBe(2);
    expect(waveOfChoices(["processionaries"], 0.5).processionaries!.length).toBe(7);
    expect(waveOfChoices(["glowworms"], 0.5)).toEqual({
      fireflies: { ...WAVES.glowworms.fireflies, count: 6 },
      glowworms: { ...WAVES.glowworms.glowworms, count: 2 },
    });
    // Each group keeps at least one enemy.
    expect(waveOfChoices(["beetles"], 0.1).beetles!.count).toBe(1);
  });

  test("more choices bring their groups together, fewer each, in bands from the top down", () => {
    const wave = waveOfChoices(["ants", "bombardiers", "mosquitoes"], 1);
    expect(Object.keys(wave).sort()).toEqual(["ants", "bombardiers", "mosquitoes"]);
    expect(wave.bombardiers!.top).toBe(420);
    expect(wave.ants!.top).toBe(300);
    // A block in a band has at most 2 rows.
    expect(wave.ants!.rows).toBe(2);
    // The band under the block is lower than 170: the bodies keep the gap to its lowest row.
    const lowestAnts = wave.ants!.top - wave.ants!.spacingY;
    expect(wave.mosquitoes!.top).toBe(lowestAnts - ANT.radius - MOSQUITO.radius - BODY_GAP);
    // 3 choices: each one 0.6 times its enemies.
    expect(wave.bombardiers!.count).toBe(2);
    // Two choices: two bands.
    const two = waveOfChoices(["fireants", "chafers"], 1);
    expect(two.chafers!.top).toBe(400);
    expect(two.fireants!.top).toBe(230);
    // The row of the trap-jaw ants is over the blocks: the blocks can dive under it.
    const jaws = waveOfChoices(["fireants", "trapjaws"], 1);
    expect(jaws.trapjaws!.top).toBe(400);
    expect(jaws.fireants!.top).toBe(230);
  });

  test("the rows of the blocks in three bands keep the gap between their bodies", () => {
    const wave = waveOfChoices(["woodants", "leafcutters", "carpenters"], 1);
    // The wood ants have the highest band of the blocks: from high up, the gaps of their fans are wide.
    const bands = [wave.woodants!, wave.carpenters!, wave.leafcutters!];
    const radii = [WOODANT.radius, CARPENTER.radius, LEAFCUTTER.radius];
    for (let band = 1; band < bands.length; band++) {
      const above = bands[band - 1]!;
      const lowest = above.top - (above.rows - 1) * above.spacingY;
      const gap = lowest - bands[band]!.top - radii[band - 1]! - radii[band]!;
      expect(gap).toBeGreaterThanOrEqual(BODY_GAP);
    }
  });

  test("a group that two choices bring comes one time, and groups with no band keep their places", () => {
    const wave = waveOfChoices(["glowworms", "fireflies", "earwigs"], 1);
    expect(Object.keys(wave).sort()).toEqual(["earwigs", "fireflies", "glowworms"]);
    // The fireflies of both choices come, 0.6 times each.
    const fireflies = WAVES.glowworms.fireflies!.count + WAVES.fireflies.fireflies!.count;
    expect(wave.fireflies!.count).toBe(Math.round(fireflies * 0.6));
    expect(wave.earwigs!.top).toBe(WAVES.earwigs.earwigs!.top);
    // The weavers come without their small block of ants. "All" brings its groups.
    expect(Object.keys(waveOfChoices(["weavers", "hornets"], 1)).sort()).toEqual([
      "hornets",
      "weavers",
    ]);
    expect(waveOfChoices(["all", "wasps"], 1).caterpillars).toBeDefined();
  });

  test("a round plays its waves with enemies, in their order", () => {
    const waves = wavesOfRound([["ants"], [], ["wasps"], [], ["hornets"]], DEFAULT_ROUND.settings);
    expect(waves).toHaveLength(3);
    expect(Object.keys(waves[2]!)).toEqual(["hornets"]);
  });
});

describe("the families of the setup screen", () => {
  test("each choice of a wave is in one family, and the dice is in none", () => {
    const all = FAMILIES.flatMap((family) => FAMILY_CHOICES[family]);
    expect(all.toSorted()).toEqual(WAVE_CHOICES.toSorted());
    expect(familyOf("wasps")).toBe("wings");
    expect(familyOf(RANDOM)).toBeNull();
  });

  // A second row makes the panel too high (`round-choice.tsx`). A family that is too long needs to be split.
  test("a family and the dice fit in one row of 15", () => {
    for (const family of FAMILIES) expect(FAMILY_CHOICES[family].length).toBeLessThanOrEqual(14);
  });
});
