import { currentVersion } from "@pocket-apps/core/data-file";
import { describe, expect, it } from "vitest";
import { DEFAULT_ROUND } from "./content/rounds.ts";
import { schema } from "./schema.ts";

describe("the data file of Bugfight", () => {
  it("is at schema version 25: the potato beetles come in place of the whiteflies", () => {
    expect(currentVersion(schema)).toBe(25);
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
      upgrades: { strength: 0, magazine: 0, charges: 0 },
      spots: 7,
      forks: {
        core: "plain",
        coat: "none",
        barrel: "single",
        drum: "plain",
        top: "none",
        trigger: "plain",
      },
      ways: {},
      specials: { owned: ["silk"], worn: ["silk"], places: 1 },
      powers: {},
      talismans: { owned: [], worn: [], places: 1 },
      gifts: [],
      shelf: null,
      seenTalismans: [],
      earned: {},
      bonuses: { noDamage: [], allPollen: [] },
    });
  });

  it("keeps the things of the later chapters: the coating, the drums, the snowberries, the talismans and the third place", () => {
    const campaign = {
      ...schema.initial().campaign,
      forks: {
        core: "pierce",
        coat: "resin",
        barrel: "long",
        drum: "finale",
        top: "sight",
        trigger: "drawn",
      },
      ways: { pierce: 3, resin: 2, long: 2, refill: 1, finale: 2, drawn: 3 },
      upgrades: { strength: 4, magazine: 3, charges: 2 },
      specials: { owned: ["rocket", "berries"], worn: ["berries"], places: 2 },
      powers: { rocket: 3, berries: 1 },
      talismans: {
        owned: ["maple", "nettle", "horn"],
        worn: ["maple", "nettle", "horn"],
        places: 3,
      },
      gifts: ["firefly", "holster"],
      shelf: ["maple", "nettle"],
    };
    const file: unknown = JSON.parse(JSON.stringify({ ...schema.initial(), campaign }));
    expect(schema.validate.parse(file).campaign).toEqual(campaign);
  });

  it("keeps a round with no enemy, and refuses too many waves or an unknown location", () => {
    const initial = schema.initial();
    const round = (waves: string[][]) => ({
      ...initial,
      setup: { ...initial.setup, round: { ...DEFAULT_ROUND, waves } },
    });
    // The player can take out the last enemy: the setup then does not start the fight (`canFight()`).
    expect(schema.validate.safeParse(round([[], [], [], [], []])).success).toBe(true);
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
