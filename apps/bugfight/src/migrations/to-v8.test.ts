import { expect, it } from "vitest";
import { toV8 } from "./to-v8.ts";

/** Data of schema version 7, as Bugfight 54.2 wrote it. */
const V7 = {
  setup: {
    round: {
      fight: "waves",
      boss: "antqueen",
      waves: [["ants"], ["fireants", "woodants"]],
      settings: { amount: "normal", toughness: "high", pollen: "normal", drops: "normal" },
    },
    scene: "garden",
    primary: "seeds",
    special: "rocket",
    sevenColor: "black-yellow",
    firePower: 1,
  },
  records: { games: 41, wins: 17, bestPollen: 162 },
  campaign: {
    cleared: ["first-wings", "toolbox", "rain", "workshop", "mini-boss", "nest-entrance"],
    pollen: 35,
    upgrades: { strength: 1, magazine: 1 },
  },
  sound: { music: 0, effects: 1, muted: false },
  flow: "journey",
};

it("adds the limit of the frame rate: no limit, as before, and keeps the rest", () => {
  expect(toV8(V7)).toEqual({ ...V7, frameLimit: "screen" });
});
