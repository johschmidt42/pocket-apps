import { expect, it } from "vitest";
import { toV17 } from "./to-v17.ts";

/** Data of schema version 16, as Bugfight 83.0 wrote it. */
const V16 = {
  setup: {
    round: {
      fight: "waves",
      boss: "antqueen",
      waves: [["ants"], ["fireants"]],
      settings: { amount: "normal", toughness: "normal", pollen: "normal", drops: "normal" },
    },
    scene: "cellar",
    primary: "seeds",
    special: "cork",
    sevenColor: "black-red",
    firePower: 6,
    talismans: ["amber"],
  },
  records: { games: 80, wins: 51, bestPollen: 260 },
  campaign: {
    cleared: ["first-wings", "toolbox", "rain", "workshop", "fork-1"],
    pollen: 340,
    upgrades: { strength: 4, magazine: 2, charges: 1 },
    spots: 7,
    forks: { core: "split", coat: "resin", barrel: "long", drum: "finale", top: "fan" },
    ways: { split: 3, long: 3, resin: 2, finale: 2, fan: 1 },
    specials: { owned: ["rocket"], worn: ["rocket"], places: 1 },
    powers: {},
    talismans: {
      owned: ["pouch", "clover", "jelly"],
      worn: ["pouch", "clover", "jelly"],
      places: 3,
    },
    shelf: ["horn", "key"],
    earned: { "first-wings": 23, toolbox: 28 },
    bonuses: { noDamage: ["rain"], allPollen: ["toolbox"] },
  },
  sound: { music: 0.7, effects: 0.8, muted: false },
  flow: "levels",
  frameLimit: "60",
  sevenLook: "new",
};

it("gives the campaign no seen talismans, and keeps the rest", () => {
  expect(toV17(V16)).toEqual({ ...V16, campaign: { ...V16.campaign, seenTalismans: [] } });
});

it("refuses data with no campaign", () => {
  expect(() => toV17({ setup: {} })).toThrow();
});
