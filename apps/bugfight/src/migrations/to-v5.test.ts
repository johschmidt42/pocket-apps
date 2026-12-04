import { describe, expect, it } from "vitest";
import { toV5 } from "./to-v5.ts";

/** Data of schema version 4, as Bugfight 45.1 wrote it. */
const V4_DATA = {
  setup: {
    round: {
      fight: "waves",
      boss: "bigcaterpillar",
      waves: [["ants"], ["mosquitoes", "random"], [], [], []],
      settings: { amount: "normal", toughness: "normal", pollen: "normal", upgrades: "high" },
    },
    scene: "garden",
    primary: "seeds",
    special: "rocket",
    sevenColor: "red",
  },
  records: { games: 12, wins: 5, bestPollen: 310 },
  campaign: { cleared: ["first-wings", "toolbox", "rain"], pollen: 41 },
  sound: { music: 0.6, effects: 1, muted: false },
};

describe("toV5", () => {
  it("keeps all data, and adds the upgrades of the workshop: none bought", () => {
    expect(toV5(V4_DATA)).toEqual({
      ...V4_DATA,
      campaign: { ...V4_DATA.campaign, upgrades: { strength: 0, magazine: 0 } },
    });
  });

  it("stops for data that is not version 4", () => {
    expect(() => toV5({ setup: V4_DATA.setup, records: V4_DATA.records })).toThrow();
  });
});
