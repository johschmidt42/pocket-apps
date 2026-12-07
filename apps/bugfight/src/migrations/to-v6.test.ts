import { expect, it } from "vitest";
import { toV6 } from "./to-v6.ts";

/** Data of schema version 5, as Bugfight 48.0 wrote it. */
const V5 = {
  setup: {
    round: {
      fight: "waves",
      boss: "antqueen",
      waves: [["ants"], ["mosquitoes", "wasps"]],
      settings: { amount: "normal", toughness: "high", pollen: "low", upgrades: "high" },
    },
    scene: "pond",
    primary: "seeds",
    special: "silk",
    sevenColor: "red",
  },
  records: { games: 12, wins: 7, bestPollen: 88 },
  campaign: { cleared: ["first-wings"], pollen: 25, upgrades: { strength: 1, magazine: 0 } },
  sound: { music: 0.6, effects: 0.8, muted: false },
};

it("turns the setting of the capsules into the setting of the drops, and starts the fire power at 1", () => {
  const next = toV6(V5) as typeof V5 & {
    setup: { round: { settings: Record<string, string> } };
  };
  expect(next.setup.round.settings).toEqual({
    amount: "normal",
    toughness: "high",
    pollen: "low",
    drops: "high",
  });
  expect(next.setup).toMatchObject({ firePower: 1, scene: "pond", primary: "seeds" });
  expect(next.campaign).toEqual(V5.campaign);
  expect(next.records).toEqual(V5.records);
});
