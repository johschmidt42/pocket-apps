import { describe, expect, it } from "vitest";
import { inListsOf, moveInList, stepInList, toggleInList, workoutsOf } from "./lists.ts";
import type { Logbook } from "./schema.ts";
import { CATALOG } from "./catalog.ts";

const DATA: Logbook = {
  workouts: [],
  results: [],
  units: "metric",
  loadsFor: "men",
  favorites: ["fran", "cindy"],
  upNext: ["murph", "grace", "helen"],
};

describe("lists", () => {
  it("adds a workout at the end and removes it again", () => {
    const added = toggleInList(DATA, "favorites", "grace");
    expect(added.favorites).toEqual(["fran", "cindy", "grace"]);
    expect(added.upNext).toEqual(DATA.upNext);
    expect(inListsOf(added, "grace")).toEqual({ upNext: true, favorites: true });
    const removed = toggleInList(added, "favorites", "fran");
    expect(removed.favorites).toEqual(["cindy", "grace"]);
    expect(inListsOf(removed, "fran")).toEqual({ upNext: false, favorites: false });
  });

  it("moves a workout by drag and drop and by one step", () => {
    expect(moveInList(DATA, "upNext", "helen", "murph", "before").upNext).toEqual([
      "helen",
      "murph",
      "grace",
    ]);
    expect(moveInList(DATA, "upNext", "murph", "grace", "after").upNext).toEqual([
      "grace",
      "murph",
      "helen",
    ]);
    expect(stepInList(DATA, "favorites", "cindy", -1).favorites).toEqual(["cindy", "fran"]);
    expect(stepInList(DATA, "favorites", "cindy", 1).favorites).toEqual(["fran", "cindy"]);
  });

  it("gives the workouts of a list in its order and leaves out unknown IDs", () => {
    const data = { ...DATA, favorites: ["cindy", "gone", "fran"] };
    expect(workoutsOf(data, "favorites", CATALOG).map((workout) => workout.id)).toEqual([
      "cindy",
      "fran",
    ]);
  });
});
