import { expect, it } from "vitest";
import { toV25 } from "./to-v25.ts";

/** Data of schema version 24, as Bugfight 103.0 wrote it (a part of it). */
const V24 = {
  setup: {
    round: {
      fight: "waves",
      boss: "none",
      waves: [["whiteflies"], ["fungusgnats", "whiteflies", "froghoppers"], []],
      settings: { amount: "normal" },
    },
    scene: "tomatoes",
    primary: "seeds",
  },
  records: { games: 80, wins: 51, bestPollen: 260 },
  campaign: { cleared: ["first-wings"], pollen: 499, spots: 3 },
  flow: "levels",
};

it("puts the potato beetles in the place of the whiteflies, and keeps all other data", () => {
  expect(toV25(V24)).toEqual({
    ...V24,
    setup: {
      ...V24.setup,
      round: {
        ...V24.setup.round,
        waves: [["potatobeetles"], ["fungusgnats", "potatobeetles", "froghoppers"], []],
      },
    },
  });
});
