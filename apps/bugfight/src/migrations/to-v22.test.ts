import { expect, it } from "vitest";
import { toV22 } from "./to-v22.ts";

/** Data of schema version 21, as Bugfight 94.0 wrote it. */
const V21 = {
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
    specialStep: 2,
    sevenColor: "black-red",
    firePower: 6,
    talismans: ["amber"],
    gear: {
      forks: { core: "pierce", coat: "none", barrel: "single", drum: "plain", top: "sight" },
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
    forks: { core: "split", coat: "resin", barrel: "long", drum: "finale", top: "sight" },
    ways: { split: 3, long: 3, resin: 2, finale: 2, fan: 1, sight: 2 },
    specials: { owned: ["rocket"], worn: ["rocket"], places: 1 },
    powers: {},
    talismans: {
      owned: ["pouch", "key", "jelly"],
      worn: ["key", "jelly"],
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

it("takes the old key away from Seven and from the shelf, and gives its price back", () => {
  expect(toV22(V21)).toEqual({
    ...V21,
    campaign: {
      ...V21.campaign,
      pollen: 460,
      talismans: { owned: ["pouch", "jelly"], worn: ["jelly"], places: 3 },
      shelf: ["horn"],
      seenTalismans: ["horn", "pouch"],
    },
  });
});

it("keeps the pollen of a player without the key, and a shelf that is not there", () => {
  const talismans = { owned: ["pouch"], worn: [], places: 1 };
  const campaign = { ...V21.campaign, talismans, shelf: null, seenTalismans: ["pouch"] };
  expect(toV22({ ...V21, campaign })).toEqual({ ...V21, campaign });
});

it("rejects data without a campaign", () => {
  expect(() => toV22({ setup: V21.setup })).toThrow();
});
