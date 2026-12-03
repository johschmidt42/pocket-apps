import { describe, expect, it } from "vitest";
import { toV4 } from "./to-v4.ts";

/** Data of schema version 3, as Bugfight 36.0 wrote it. */
const V3_DATA = {
  setup: {
    round: {
      fight: "waves",
      boss: "bigcaterpillar",
      waves: [["ants"], ["mosquitoes", "random"], [], [], []],
      settings: { amount: "normal", toughness: "normal", pollen: "normal", upgrades: "high" },
    },
    scene: "cave",
    primary: "lens",
    special: "rocket",
    sevenColor: "yellow",
  },
  records: { games: 40, wins: 21, bestPollen: 1200 },
  campaign: { cleared: ["first-wings"], pollen: 230 },
};

describe("toV4", () => {
  it("keeps all data, and starts the sound at its full volume, not muted", () => {
    expect(toV4(V3_DATA)).toEqual({ ...V3_DATA, sound: { music: 1, effects: 1, muted: false } });
  });

  it("stops for data that is not version 3", () => {
    expect(() => toV4({ setup: V3_DATA.setup, records: V3_DATA.records })).toThrow();
  });
});
