import { expect, it } from "vitest";
import { toV9 } from "./to-v9.ts";

/** Data of schema version 8, as Bugfight 59.0 wrote it. */
const V8 = {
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
    ],
    pollen: 61,
    upgrades: { strength: 1, magazine: 0 },
  },
  sound: { music: 0.6, effects: 1, muted: false },
  flow: "levels",
  frameLimit: "60",
};

it("gives the campaign all 7 spots of Seven, and keeps the rest", () => {
  expect(toV9(V8)).toEqual({ ...V8, campaign: { ...V8.campaign, spots: 7 } });
});
