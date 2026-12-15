import { expect, it } from "vitest";
import { toV14 } from "./to-v14.ts";

/** Data of schema version 13, as Bugfight 70.0 wrote it. */
const V13 = {
  setup: {
    round: {
      fight: "waves",
      boss: "antqueen",
      waves: [["ants"], ["fireants"]],
      settings: { amount: "normal", toughness: "normal", pollen: "normal", drops: "normal" },
    },
    scene: "garden",
    primary: "seeds",
    special: "rocket",
    sevenColor: "red-black",
    firePower: 2,
  },
  records: { games: 40, wins: 22, bestPollen: 180 },
  campaign: {
    cleared: ["first-wings", "toolbox", "rain", "workshop"],
    pollen: 48,
    upgrades: { strength: 0, magazine: 0, charges: 0 },
    spots: 5,
    forks: { core: "plain", coat: "plain", barrel: "single", drum: "plain", top: "none" },
    ways: {},
    specials: { owned: ["silk"], worn: ["silk"], places: 1 },
    powers: {},
    talismans: { owned: [], worn: [], places: 1 },
    shelf: null,
    earned: { "first-wings": 23, toolbox: 28, rain: 20 },
  },
  sound: { music: 1, effects: 0.8, muted: false },
  flow: "levels",
  frameLimit: "screen",
};

it("gives the progress two empty lists of bonuses, and keeps the rest", () => {
  expect(toV14(V13)).toEqual({
    ...V13,
    campaign: { ...V13.campaign, bonuses: { noDamage: [], allPollen: [] } },
  });
});

it("refuses data with no progress of the campaign", () => {
  expect(() => toV14({ setup: {} })).toThrow();
});
