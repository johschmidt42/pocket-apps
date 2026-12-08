import { expect, it } from "vitest";
import { toV7 } from "./to-v7.ts";

/** Data of schema version 6, as Bugfight 51.0 wrote it. */
const V6 = {
  setup: {
    round: {
      fight: "boss",
      boss: "antqueen",
      waves: [["ants"], ["fireants"]],
      settings: { amount: "high", toughness: "normal", pollen: "normal", drops: "low" },
    },
    scene: "antnest",
    primary: "seeds",
    special: "rocket",
    sevenColor: "red",
    firePower: 2,
  },
  records: { games: 30, wins: 11, bestPollen: 140 },
  campaign: {
    cleared: ["first-wings", "toolbox"],
    pollen: 60,
    upgrades: { strength: 2, magazine: 1 },
  },
  sound: { music: 0.5, effects: 1, muted: true },
};

it("adds the flow of the campaign: level by level, as before, and keeps the rest", () => {
  expect(toV7(V6)).toEqual({ ...V6, flow: "levels" });
});
