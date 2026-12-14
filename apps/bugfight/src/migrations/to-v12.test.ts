import { describe, expect, it } from "vitest";
import { toV12 } from "./to-v12.ts";

/** Data of schema version 11, as Bugfight 67.0 wrote it. */
const V11 = {
  setup: {
    round: {
      fight: "boss",
      boss: "centipede",
      waves: [["ants"], ["armyants", "fireants"]],
      settings: { amount: "normal", toughness: "normal", pollen: "normal", drops: "normal" },
    },
    scene: "lawn",
    primary: "seeds",
    special: "silk",
    sevenColor: "black-yellow",
    firePower: 2,
  },
  records: { games: 88, wins: 41, bestPollen: 240 },
  campaign: {
    cleared: ["first-wings", "toolbox", "rain", "workshop", "mini-boss", "fork-workshop"],
    pollen: 112,
    upgrades: { strength: 4, magazine: 3, blast: 2, charges: 1 },
    spots: 6,
    forks: { core: "split", barrel: "long", drum: "refill" },
    ways: { pierce: 1, split: 3, long: 2, refill: 1 },
    specials: { owned: ["rocket", "berries"], worn: ["berries"], places: 1 },
    talismans: { owned: ["maple", "horn"], worn: ["horn"], places: 2 },
    shelf: ["nettle", "wing"],
    earned: { "first-wings": 20, rain: 48 },
  },
  sound: { music: 0.6, effects: 1, muted: false },
  flow: "levels",
  frameLimit: "60",
};

/** The same file with other stones and ways. */
const withStones = (core: string, ways: Record<string, number>) => ({
  ...V11,
  campaign: { ...V11.campaign, forks: { core, barrel: "long", drum: "refill" }, ways },
});

describe("schema version 12", () => {
  it("gives the stones no coating, and keeps all that Seven has", () => {
    expect(toV12(V11)).toEqual({
      ...V11,
      campaign: {
        ...V11.campaign,
        forks: { core: "split", coat: "none", barrel: "long", drum: "refill" },
      },
    });
  });

  it.each([
    ["chili", { split: 3, pierce: 1 }, "pierce", { split: 3, pierce: 1, chili: 1 }],
    ["resin", { split: 2 }, "split", { split: 2, resin: 1 }],
    ["resin", { split: 2, resin: 3 }, "split", { split: 2, resin: 3 }],
    ["chili", {}, "plain", { chili: 1 }],
  ])("makes %s stones a coating on the stones that he owns (%o)", (coat, ways, core, all) => {
    expect(toV12(withStones(coat, ways))).toMatchObject({
      campaign: { forks: { core, coat, barrel: "long", drum: "refill" }, ways: all },
    });
  });
});
