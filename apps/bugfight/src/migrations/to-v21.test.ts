import { expect, it } from "vitest";
import { toV21 } from "./to-v21.ts";

/** Data of schema version 20, as Bugfight 93.1 wrote it. */
const V20 = {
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

it("gives the special weapon of the free play its plain strength, and keeps the rest", () => {
  expect(toV21(V20)).toEqual({ ...V20, setup: { ...V20.setup, specialStep: 0 } });
});

it("rejects data without a setup", () => {
  expect(() => toV21({ campaign: V20.campaign })).toThrow();
});
