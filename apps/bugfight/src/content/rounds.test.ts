import { describe, expect, test } from "vitest";
import {
  DEFAULT_ROUND,
  MAX_KINDS,
  playedWaves,
  roundOf,
  toggleChoice,
  WAVE_CHOICES,
  waveOfChoices,
  wavesOfRound,
  withStep,
  type Round,
} from "./rounds.ts";
import { WAVES } from "./waves.ts";

describe("a round", () => {
  test("starts with one wave of ants, and offers each choice but 'all' for a wave", () => {
    expect(playedWaves(DEFAULT_ROUND)).toEqual([["ants"]]);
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

  test("keeps at least one wave with enemies", () => {
    expect(toggleChoice(DEFAULT_ROUND, 0, "ants")).toBe(DEFAULT_ROUND);
    // With a second wave, the first one can be empty: it is not played.
    const two = toggleChoice(DEFAULT_ROUND, 2, "wasps");
    const emptied = toggleChoice(two, 0, "ants");
    expect(playedWaves(emptied)).toEqual([["wasps"]]);
  });

  test("the settings have three steps each", () => {
    const round = withStep(DEFAULT_ROUND, "toughness", "high");
    expect(round.settings).toEqual({ amount: "normal", toughness: "high", loot: "normal" });
  });
});

describe("the waves of a round", () => {
  test("one choice at the normal amount is its wave", () => {
    expect(wavesOfRound(DEFAULT_ROUND)).toEqual([WAVES.ants]);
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
    expect(wave.mosquitoes!.top).toBe(170);
    // A block in a band has at most 2 rows.
    expect(wave.ants!.rows).toBe(2);
    // 3 choices: each one 0.6 times its enemies.
    expect(wave.bombardiers!.count).toBe(2);
    // Two choices: two bands.
    const two = waveOfChoices(["fireants", "chafers"], 1);
    expect(two.chafers!.top).toBe(400);
    expect(two.fireants!.top).toBe(230);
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
    const round: Round = { ...DEFAULT_ROUND, waves: [["ants"], [], ["wasps"], [], ["hornets"]] };
    expect(wavesOfRound(round)).toHaveLength(3);
    expect(Object.keys(wavesOfRound(round)[2]!)).toEqual(["hornets"]);
  });
});
