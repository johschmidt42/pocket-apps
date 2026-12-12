import { expect, it } from "vitest";
import { toV10 } from "./to-v10.ts";

/** Data of schema version 9, as Bugfight 64.1 wrote it. */
const V9 = {
  setup: {
    round: {
      fight: "boss",
      boss: "seedcracker",
      waves: [["ants"], ["armyants", "fireants"]],
      settings: { amount: "normal", toughness: "normal", pollen: "normal", drops: "normal" },
    },
    scene: "antnest",
    primary: "seeds",
    special: "rocket",
    sevenColor: "black-yellow",
    firePower: 2,
  },
  records: { games: 52, wins: 20, bestPollen: 180 },
  campaign: {
    cleared: [
      "first-wings",
      "toolbox",
      "rain",
      "workshop",
      "mini-boss",
      "nest-entrance",
      "tunnels",
      "nuptial-flight",
      "bullet-ant",
      "nest-workshop",
    ],
    pollen: 37,
    upgrades: { strength: 2, magazine: 1 },
    spots: 4,
  },
  sound: { music: 0.6, effects: 1, muted: false },
  flow: "levels",
  frameLimit: "60",
};

it("gives the campaign the plain ways of the forks and no earned pollen, and keeps the rest", () => {
  expect(toV10(V9)).toEqual({
    ...V9,
    campaign: {
      ...V9.campaign,
      forks: { core: "plain", barrel: "single", drum: "plain" },
      earned: {},
    },
  });
});

it("takes the steps of the upgrades away that no workshop sells any more", () => {
  const rich = { ...V9.campaign, upgrades: { strength: 4, magazine: 3 } };
  expect(toV10({ ...V9, campaign: rich })).toMatchObject({
    campaign: { pollen: 37, upgrades: { strength: 2, magazine: 1 } },
  });
});
