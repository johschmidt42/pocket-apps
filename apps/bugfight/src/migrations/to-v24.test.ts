import { expect, it } from "vitest";
import { toV24 } from "./to-v24.ts";

/** Data of schema version 23, as Bugfight 100.0 wrote it. */
const V23 = {
  setup: {
    round: "all",
    scene: "cellar",
    primary: "seeds",
    special: "cork",
    talismans: ["amber"],
    gear: {
      forks: { core: "pierce", coat: "chili", barrel: "double", drum: "refill", top: "fan" },
      steps: { core: 3, coat: 2, barrel: 4, drum: 1, top: 3 },
    },
    upgrades: { magazine: 3, charges: 1 },
  },
  records: { games: 80, wins: 51, bestPollen: 260 },
  campaign: {
    cleared: ["first-wings", "drum-workshop"],
    pollen: 340,
    upgrades: { strength: 5, magazine: 4, charges: 2 },
    spots: 7,
    forks: { core: "split", coat: "resin", barrel: "long", drum: "finale", top: "sight" },
    ways: { split: 3, long: 3, resin: 2, finale: 2, sight: 2 },
    gifts: ["firefly"],
  },
  flow: "levels",
};

it("gives the plain trigger to the campaign and to the free play, and keeps all other parts and steps", () => {
  expect(toV24(V23)).toEqual({
    ...V23,
    setup: {
      ...V23.setup,
      gear: {
        forks: { ...V23.setup.gear.forks, trigger: "plain" },
        steps: { ...V23.setup.gear.steps, trigger: 1 },
      },
    },
    campaign: { ...V23.campaign, forks: { ...V23.campaign.forks, trigger: "plain" } },
  });
});

it("rejects data without the parts of the weapon", () => {
  expect(() => toV24({ ...V23, setup: { round: "all" } })).toThrow();
});
