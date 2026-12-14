import { expect, it } from "vitest";
import { toV13 } from "./to-v13.ts";

/** Data of schema version 12, as Bugfight 68.0 wrote it. */
const V12 = {
  setup: {
    round: {
      fight: "boss",
      boss: "dragonfly",
      waves: [["ants"], ["striders", "whirligigs"]],
      settings: { amount: "normal", toughness: "normal", pollen: "normal", drops: "normal" },
    },
    scene: "pond",
    primary: "seeds",
    special: "balsam",
    sevenColor: "red-black",
    firePower: 4,
  },
  records: { games: 131, wins: 64, bestPollen: 312 },
  campaign: {
    cleared: ["first-wings", "toolbox", "rain", "coating-workshop", "misty-shore"],
    pollen: 208,
    upgrades: { strength: 5, magazine: 4, blast: 3, charges: 2 },
    spots: 7,
    forks: { core: "pierce", coat: "chili", barrel: "double", drum: "finale" },
    ways: { pierce: 3, split: 1, double: 2, finale: 2, chili: 1 },
    specials: { owned: ["rocket", "silk", "balsam"], worn: ["balsam", "silk"], places: 2 },
    talismans: { owned: ["pearl", "horn", "airbell"], worn: ["pearl", "horn"], places: 3 },
    shelf: ["nettle", "wing"],
    earned: { "first-wings": 20, "misty-shore": 61 },
  },
  sound: { music: 0.6, effects: 1, muted: false },
  flow: "journey",
  frameLimit: "screen",
};

it("gives the barrel no attachment, and keeps all that Seven has", () => {
  expect(toV13(V12)).toEqual({
    ...V12,
    campaign: {
      ...V12.campaign,
      forks: { core: "pierce", coat: "chili", barrel: "double", drum: "finale", top: "none" },
    },
  });
});
