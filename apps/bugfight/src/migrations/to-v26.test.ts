import { expect, it } from "vitest";
import { toV26 } from "./to-v26.ts";

/** Data of schema version 25, as Bugfight 104.0 wrote it (a part of it). */
const V25 = {
  records: { games: 80, wins: 51, bestPollen: 260 },
  campaign: { cleared: ["first-wings"], pollen: 499, spots: 3 },
  flow: "levels",
  barrelAim: "straight",
};

it("sets the difficulty to normal, and keeps all other data", () => {
  expect(toV26(V25)).toEqual({ ...V25, difficulty: "normal" });
});
