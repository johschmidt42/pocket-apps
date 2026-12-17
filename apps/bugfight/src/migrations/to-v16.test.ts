import { expect, it } from "vitest";
import { toV16 } from "./to-v16.ts";

/** Data of schema version 15, as Bugfight 77.0 wrote it. */
const V15 = {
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
    shelf: null,
    earned: { "first-wings": 23, toolbox: 28 },
    bonuses: { noDamage: ["rain"], allPollen: ["toolbox"] },
  },
  sound: { music: 0.7, effects: 0.8, muted: false },
  flow: "levels",
  frameLimit: "60",
  sevenLook: "new",
};

it("gives the free play no talismans, and keeps the rest", () => {
  expect(toV16(V15)).toEqual({ ...V15, setup: { ...V15.setup, talismans: [] } });
});

it("refuses data with no setup", () => {
  expect(() => toV16({ records: {} })).toThrow();
});
