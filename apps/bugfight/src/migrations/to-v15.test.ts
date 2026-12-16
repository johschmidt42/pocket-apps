import { expect, it } from "vitest";
import { toV15 } from "./to-v15.ts";

/** Data of schema version 14, as Bugfight 75.0 wrote it. */
const V14 = {
  setup: {
    round: {
      fight: "waves",
      boss: "antqueen",
      waves: [["ants"], ["fireants"]],
      settings: { amount: "normal", toughness: "normal", pollen: "normal", drops: "normal" },
    },
    scene: "antnest",
    primary: "seeds",
    special: "rocket",
    sevenColor: "black-red",
    firePower: 3,
  },
  records: { games: 52, wins: 30, bestPollen: 210 },
  campaign: {
    cleared: ["first-wings", "toolbox", "rain", "workshop", "fork-1"],
    pollen: 120,
    upgrades: { strength: 1, magazine: 0, charges: 0 },
    spots: 6,
    forks: { core: "pierce", coat: "plain", barrel: "single", drum: "plain", top: "none" },
    ways: { pierce: 1 },
    specials: { owned: ["silk"], worn: ["silk"], places: 1 },
    powers: {},
    talismans: { owned: ["acorn"], worn: ["acorn"], places: 1 },
    shelf: null,
    earned: { "first-wings": 23, toolbox: 28, rain: 20, "fork-1": 0 },
    bonuses: { noDamage: ["rain"], allPollen: ["toolbox"] },
  },
  sound: { music: 0.7, effects: 0.8, muted: false },
  flow: "journey",
  frameLimit: "60",
};

it("gives Seven his new look, and keeps the rest", () => {
  expect(toV15(V14)).toEqual({ ...V14, sevenLook: "new" });
});

it("refuses data with no setup", () => {
  expect(() => toV15({ records: {} })).toThrow();
});
