import { expect, it } from "vitest";
import { toV11 } from "./to-v11.ts";

/** Data of schema version 10, as Bugfight 65.0 wrote it. */
const V10 = {
  setup: {
    round: {
      fight: "boss",
      boss: "centipede",
      waves: [["ants"], ["armyants", "fireants"]],
      settings: { amount: "normal", toughness: "normal", pollen: "normal", drops: "normal" },
    },
    scene: "forestfloor",
    primary: "seeds",
    special: "silk",
    sevenColor: "black-yellow",
    firePower: 2,
  },
  records: { games: 61, wins: 24, bestPollen: 180 },
  campaign: {
    cleared: ["first-wings", "toolbox", "rain", "workshop", "mini-boss", "fork-workshop"],
    pollen: 37,
    upgrades: { strength: 2, magazine: 1 },
    spots: 4,
    forks: { core: "split", barrel: "single", drum: "plain" },
    earned: { "first-wings": 20, rain: 48 },
  },
  sound: { music: 0.6, effects: 1, muted: false },
  flow: "levels",
  frameLimit: "60",
};

it("keeps the way that the player used as his own, and gives him the rocket and no talisman", () => {
  expect(toV11(V10)).toEqual({
    ...V10,
    campaign: {
      ...V10.campaign,
      upgrades: { strength: 2, magazine: 1, blast: 0, charges: 0 },
      ways: { split: 1 },
      specials: { owned: ["rocket"], worn: ["rocket"], places: 1 },
      talismans: { owned: [], worn: [], places: 2 },
      shelf: null,
    },
  });
});

it("gives no way before the first fork, and both ways after the second one", () => {
  const withForks = (core: string, barrel: string) => ({
    ...V10,
    campaign: { ...V10.campaign, forks: { core, barrel, drum: "plain" } },
  });
  expect(toV11(withForks("plain", "single"))).toMatchObject({ campaign: { ways: {} } });
  expect(toV11(withForks("pierce", "long"))).toMatchObject({
    campaign: { ways: { pierce: 1, long: 1 } },
  });
});
