import { describe, expect, it } from "vitest";
import { toV3 } from "./to-v3.ts";

/** Data of schema version 2, as Bugfight 30.0 wrote it. */
const V2_DATA = {
  setup: {
    round: {
      fight: "boss",
      boss: "antqueen",
      waves: [["ants", "wasps"], ["random"], [], [], []],
      settings: { amount: "high", toughness: "normal", pollen: "low", upgrades: "normal" },
    },
    scene: "antnest",
    primary: "seeds",
    special: "silk",
    sevenColor: "red",
  },
  records: { games: 12, wins: 3, bestPollen: 512 },
};

describe("toV3", () => {
  it("keeps the setup and the records, and starts the campaign with no level won and no pollen", () => {
    expect(toV3(V2_DATA)).toEqual({ ...V2_DATA, campaign: { cleared: [], pollen: 0 } });
  });

  it("stops for data that is not version 2", () => {
    expect(() => toV3({ setup: { round: { waves: "ants" } } })).toThrow();
  });
});
