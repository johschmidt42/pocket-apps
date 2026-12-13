import { currentVersion } from "@pocket-apps/core/data-file";
import { describe, expect, it } from "vitest";
import { DEFAULT_ROUND } from "./content/rounds.ts";
import { schema } from "./schema.ts";

describe("the data file of Bugfight", () => {
  it("is at schema version 11: the campaign keeps the ways with their steps, the special weapons and the talismans", () => {
    expect(currentVersion(schema)).toBe(11);
  });

  it("starts with the default setup and no records", () => {
    const initial = schema.initial();
    expect(schema.validate.parse(initial)).toEqual(initial);
    expect(initial.setup.round).toEqual(DEFAULT_ROUND);
    expect(initial.records).toEqual({ games: 0, wins: 0, bestPollen: 0 });
    expect(initial.flow).toBe("levels");
    expect(initial.frameLimit).toBe("60");
    expect(initial.campaign).toEqual({
      cleared: [],
      pollen: 0,
      upgrades: { strength: 0, magazine: 0, blast: 0, charges: 0 },
      spots: 7,
      forks: { core: "plain", barrel: "single", drum: "plain" },
      ways: {},
      specials: { owned: ["rocket"], worn: ["rocket"], places: 1 },
      talismans: { owned: [], worn: [], places: 2 },
      shelf: null,
      earned: {},
    });
  });

  it("refuses a round with no wave of enemies, too many waves, or an unknown location", () => {
    const initial = schema.initial();
    const round = (waves: string[][]) => ({
      ...initial,
      setup: { ...initial.setup, round: { ...DEFAULT_ROUND, waves } },
    });
    expect(schema.validate.safeParse(round([[], [], [], [], []])).success).toBe(false);
    expect(schema.validate.safeParse(round([["ants"], [], [], [], [], []])).success).toBe(false);
    expect(
      schema.validate.safeParse({ ...initial, setup: { ...initial.setup, scene: "winter" } })
        .success,
    ).toBe(false);
    expect(
      schema.validate.safeParse({ ...initial, records: { games: -1, wins: 0, bestPollen: 0 } })
        .success,
    ).toBe(false);
  });
});
