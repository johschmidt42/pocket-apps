import { describe, expect, it } from "vitest";
import { CAMPAIGN, LEVEL_IDS } from "../content/campaign.ts";
import { fogOf, MAP_SIZES, MAP_PLACES, pathStep, shownSteps } from "./map-places.ts";

describe("the places of the levels on the map", () => {
  it.each(LEVEL_IDS)("has the same place in numbers and in classes: %s", (id) => {
    const { x, y, place } = MAP_PLACES[id];
    expect(place).toBe(`top-[${String(y)}cqw] left-[${String(x)}cqw]`);
  });

  it("has the same size in numbers and in classes", () => {
    for (const { diameter, classes } of Object.values(MAP_SIZES)) {
      expect(classes.split(" ")[0]).toBe(`size-[${String(diameter)}cqw]`);
    }
  });

  it.each(CAMPAIGN.map((part) => ({ id: part.id, levels: part.levels })))(
    "keeps the levels of the part $id apart, in the field, over the line with the name and the button",
    ({ levels }) => {
      const places = levels.map((level) => MAP_PLACES[level.id]);
      places.forEach((one, index) => {
        const radius = MAP_SIZES[one.size].diameter / 2;
        expect(one.x - radius).toBeGreaterThan(7);
        expect(one.x + radius).toBeLessThan(93);
        // The small Seven over a level is 4 high.
        expect(one.y - radius - 4).toBeGreaterThan(6.5);
        // Between the name (to 43) and the gear of Seven (from 58), the bar has nothing: a place can go lower there.
        const free = one.x - radius > 43 && one.x + radius < 58;
        // The gear of Seven ends at 77. At its right, "Start" begins at 49.
        const overStart = one.x - radius > 77;
        expect(one.y + radius).toBeLessThan(overStart ? 48 : free ? 46 : 42);
        for (const other of places.slice(index + 1)) {
          const room = radius + MAP_SIZES[other.size].diameter / 2;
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
    expect(MAP_SIZES.mini.diameter).toBeGreaterThan(MAP_SIZES.step.diameter);
    expect(MAP_SIZES.end.diameter).toBeGreaterThan(MAP_SIZES.mini.diameter);
  });

  it("shows the path between the open levels and into the fog, also of an old save game with gaps", () => {
    const levels = CAMPAIGN[1]!.levels;
    const open = levels.filter((level) =>
      ["fork-workshop", "nest-entrance", "tunnels", "nest-workshop"].includes(level.id),
    );
    expect(fogOf(levels, open)?.id).toBe("nuptial-flight");
    expect(shownSteps(levels, open)).toEqual([
      { id: "fork-workshop", index: 0, known: true },
      { id: "nest-entrance", index: 1, known: true },
      { id: "tunnels", index: 2, known: false },
    ]);
    expect(fogOf(levels, levels)).toBeUndefined();
    expect(shownSteps(levels, levels)).toHaveLength(levels.length - 1);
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
