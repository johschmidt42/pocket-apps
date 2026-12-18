import { expect, it } from "vitest";
import { toV18 } from "./to-v18.ts";

/** Data of schema version 17, as Bugfight 86.13 wrote it. */
const V17 = {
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
    seenTalismans: ["horn", "key", "pouch"],
    earned: { "first-wings": 23, toolbox: 28 },
    bonuses: { noDamage: ["rain"], allPollen: ["toolbox"] },
  },
  sound: { music: 0.7, effects: 0.8, muted: false },
  flow: "levels",
  frameLimit: "60",
  sevenLook: "new",
};

it("gives the old file the settings of the picture that the game had before, and keeps the rest", () => {
  expect(toV18(V17)).toEqual({
    ...V17,
    graphics: { resolution: "auto", glow: true, showFps: false },
  });
});

it("refuses data with no look of Seven", () => {
  expect(() => toV18({ setup: {} })).toThrow();
});
