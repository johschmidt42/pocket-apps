import { describe, expect, it } from "vitest";
import { HAZARDS, waveOfHazard } from "./campaign.ts";
import { HARVESTER, HARVESTER_GUESTS, HARVESTER_POLLEN } from "./harvester.ts";

describe("the numbers of the harvester", () => {
  it("is a hazard level", () => {
    expect(HAZARDS).toContain("harvester");
    expect(waveOfHazard("harvester").harvester).toEqual(HARVESTER_GUESTS);
  });

  it("has one fuse or more at each part, and five in all", () => {
    expect(HARVESTER.fuses).toHaveLength(5);
    HARVESTER.stations.forEach((_, station) => {
      expect(HARVESTER.fuses.some((fuse) => fuse.station === station)).toBe(true);
    });
  });

  it("comes a little faster and higher after each stone", () => {
    const { rounds } = HARVESTER;
    for (const [index, round] of rounds.entries()) {
      const before = rounds[index - 1];
      if (before === undefined) continue;
      expect(round.creep).toBeGreaterThan(before.creep);
      expect(round.most).toBeGreaterThan(before.most);
    }
    expect(HARVESTER_POLLEN).toBeGreaterThan(90);
  });
});
