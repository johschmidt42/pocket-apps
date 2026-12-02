import { describe, expect, it } from "vitest";
import { toV2 } from "./to-v2.ts";

/** Data of schema version 1, as Bugfight 28.0 wrote it. */
const V1_DATA = {
  setup: {
    round: {
      waves: [["ants", "wasps"], ["random"], [], [], []],
      settings: { amount: "high", toughness: "normal", pollen: "low", upgrades: "normal" },
    },
    scene: "cave",
    primary: "glass",
    special: "rockets",
    sevenColor: "red",
  },
  records: { games: 4, wins: 1, bestPollen: 312 },
};

describe("toV2", () => {
  it("keeps the round, the setup and the records, and the round fights its waves", () => {
    expect(toV2(V1_DATA)).toEqual({
      ...V1_DATA,
      setup: {
        ...V1_DATA.setup,
        round: { fight: "waves", boss: "bigcaterpillar", ...V1_DATA.setup.round },
      },
    });
  });

  it("stops for data that is not version 1", () => {
    expect(() => toV2({ setup: { round: { waves: "ants" } } })).toThrow();
  });
});
