import { expect, it } from "vitest";
import { toV20 } from "./to-v20.ts";

/** Data of schema version 19, as Bugfight 92.0 wrote it. */
const V19 = {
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
    gear: {
      forks: { core: "pierce", coat: "none", barrel: "single", drum: "plain", top: "crank" },
      steps: { core: 1, coat: 1, barrel: 1, drum: 1, top: 3 },
    },
    upgrades: { magazine: 1, charges: 0 },
  },
  records: { games: 80, wins: 51, bestPollen: 260 },
  campaign: {
    cleared: ["first-wings", "toolbox", "rain", "workshop", "fork-1"],
    pollen: 340,
    upgrades: { strength: 4, magazine: 2, charges: 1 },
    spots: 7,
    forks: { core: "split", coat: "resin", barrel: "long", drum: "finale", top: "crank" },
    ways: { split: 3, long: 3, resin: 2, finale: 2, fan: 1, crank: 2 },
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
  sound: { music: 0.7, effects: 0.8, musicOn: true, effectsOn: true },
  flow: "levels",
  frameLimit: "60",
  sevenLook: "new",
  barrelAim: "straight",
  graphics: { resolution: "auto", glow: true, showFps: false },
};

it("gives the sight in the place of the crank, with the same steps, and keeps the rest", () => {
  expect(toV20(V19)).toEqual({
    ...V19,
    setup: {
      ...V19.setup,
      gear: { ...V19.setup.gear, forks: { ...V19.setup.gear.forks, top: "sight" } },
    },
    campaign: {
      ...V19.campaign,
      forks: { ...V19.campaign.forks, top: "sight" },
      ways: { split: 3, long: 3, resin: 2, finale: 2, fan: 1, sight: 2 },
    },
  });
});

it("changes nothing for a player without the crank", () => {
  const fan = {
    ...V19,
    setup: { ...V19.setup, gear: { ...V19.setup.gear, forks: { top: "none" } } },
    campaign: { ...V19.campaign, forks: { ...V19.campaign.forks, top: "fan" }, ways: { fan: 1 } },
  };
  expect(toV20(fan)).toEqual(fan);
});

it("refuses data with no gear", () => {
  expect(() => toV20({ setup: {}, campaign: V19.campaign })).toThrow();
});
