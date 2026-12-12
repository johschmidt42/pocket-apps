import { describe, expect, it } from "vitest";
import { CAMPAIGN, LEVEL_IDS } from "../content/campaign.ts";
import { MAP_DIAMETERS, MAP_PLACES, pathStep } from "./map-places.ts";

describe("the places of the levels on the map", () => {
  it.each(LEVEL_IDS)("has the same place in numbers and in classes: %s", (id) => {
    const { x, y, place } = MAP_PLACES[id];
    expect(place).toBe(`top-[${String(y)}cqw] left-[${String(x)}cqw]`);
  });

  it.each(CAMPAIGN.map((part) => ({ id: part.id, levels: part.levels })))(
    "keeps the levels of the part $id apart, in the field, over the line with the name and the button",
    ({ levels }) => {
      const places = levels.map((level) => MAP_PLACES[level.id]);
      places.forEach((one, index) => {
        const radius = MAP_DIAMETERS[one.size] / 2;
        expect(one.x - radius).toBeGreaterThan(7);
        expect(one.x + radius).toBeLessThan(93);
        // The small Seven over a level is 4 high.
        expect(one.y - radius - 4).toBeGreaterThan(6.5);
        expect(one.y + radius).toBeLessThan(42);
        for (const other of places.slice(index + 1)) {
          const room = radius + MAP_DIAMETERS[other.size] / 2;
          expect(Math.hypot(one.x - other.x, one.y - other.y)).toBeGreaterThan(room + 1.5);
        }
      });
    },
  );

  it("makes each mini boss larger than a step, and the last boss of a part the largest", () => {
    for (const { levels } of CAMPAIGN) {
      const sizes = levels.map((level, index) =>
        level.kind !== "boss" ? "step" : index === levels.length - 1 ? "end" : "mini",
      );
      expect(levels.map((level) => MAP_PLACES[level.id].size)).toEqual(sizes);
    }
    expect(MAP_DIAMETERS.mini).toBeGreaterThan(MAP_DIAMETERS.step);
    expect(MAP_DIAMETERS.end).toBeGreaterThan(MAP_DIAMETERS.mini);
  });

  it("draws the path from level to level, and nothing after the last one", () => {
    const places = [
      { x: 0, y: 0 },
      { x: 6, y: 0 },
      { x: 12, y: 6 },
    ];
    expect(pathStep(places, 0)).toBe("M 0.00 0.00 C 1.00 0.00, 4.00 -1.00, 6.00 0.00");
    expect(pathStep(places, 1)).toBe("M 6.00 0.00 C 8.00 1.00, 11.00 5.00, 12.00 6.00");
    expect(pathStep(places, 2)).toBe("");
  });
});
