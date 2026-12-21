import { expect, it } from "vitest";
import { toV19 } from "./to-v19.ts";

/** Data of schema version 18, as Bugfight 89.2 wrote it. */
const V18 = {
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
  graphics: { resolution: "auto", glow: true, showFps: false },
};

it("gives the old file the straight barrels, and no parts and no upgrades in the free play, and keeps the rest", () => {
  expect(toV19(V18)).toEqual({
    ...V18,
    setup: {
      ...V18.setup,
      gear: {
        forks: { core: "plain", coat: "none", barrel: "single", drum: "plain", top: "none" },
        steps: { core: 1, coat: 1, barrel: 1, drum: 1, top: 1 },
      },
      upgrades: { magazine: 0, charges: 0 },
    },
    sound: { music: 0.7, effects: 0.8, musicOn: true, effectsOn: true },
    barrelAim: "straight",
  });
});

it("turns off the music and the sounds of a file that was muted", () => {
  const muted = { ...V18, sound: { music: 0.7, effects: 0.8, muted: true } };
  expect(toV19(muted)).toMatchObject({
    sound: { music: 0.7, effects: 0.8, musicOn: false, effectsOn: false },
  });
});

it("refuses data with no settings of the picture", () => {
  expect(() => toV19({ setup: {} })).toThrow();
  expect(() => toV19({ ...V18, sound: { music: 1, effects: 1 } })).toThrow();
});

it("gives the silk bomb to an old file in which Seven owns no special weapon yet", () => {
  const before = {
    ...V18,
    campaign: { ...V18.campaign, specials: { owned: [], worn: [], places: 1 } },
  };
  expect(toV19(before)).toMatchObject({
    campaign: { specials: { owned: ["silk"], worn: ["silk"], places: 1 } },
  });
});
