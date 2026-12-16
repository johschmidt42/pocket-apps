import { describe, expect, it } from "vitest";
import { CATALOG } from "./catalog.ts";
import { workoutLink } from "./links.ts";
import type { Workout } from "./workouts.ts";

function builtIn(id: string): Workout {
  const workout = CATALOG.find((item) => item.id === id);
  if (!workout) throw new Error(`No workout ${id}`);
  return workout;
}

describe("workoutLink", () => {
  it("gives the page on crossfit.com for The Girls and the Hero workouts", () => {
    expect(workoutLink(builtIn("fran"))).toEqual({
      url: "https://www.crossfit.com/benchmark/fran",
      site: "crossfit.com",
    });
    expect(workoutLink(builtIn("barbara-ann"))?.url).toBe(
      "https://www.crossfit.com/benchmark/barbara-ann",
    );
    expect(workoutLink(builtIn("murph"))?.url).toBe("https://www.crossfit.com/benchmark/murph");
  });

  it("uses the name of the page where it is not the ID", () => {
    expect(workoutLink(builtIn("dt"))?.url).toBe("https://www.crossfit.com/benchmark/dt-new");
    expect(workoutLink(builtIn("paul-pena"))?.url).toBe(
      "https://www.crossfit.com/benchmark/scooter",
    );
  });

  it("gives no link for a workout without a page", () => {
    expect(workoutLink(builtIn("scooter"))).toBeNull();
  });

  it("gives the page on games.crossfit.com for the Open, also for a part such as 15.1a", () => {
    expect(workoutLink(builtIn("open-24-1"))).toEqual({
      url: "https://games.crossfit.com/workouts/open/2024/1",
      site: "games.crossfit.com",
    });
    expect(workoutLink(builtIn("open-15-1a"))?.url).toBe(
      "https://games.crossfit.com/workouts/open/2015/1",
    );
    expect(workoutLink(builtIn("open-23-2b"))?.url).toBe(
      "https://games.crossfit.com/workouts/open/2023/2",
    );
  });

  it("gives a link for each built-in workout except Scooter", () => {
    const without = CATALOG.filter((workout) => workoutLink(workout) === null);
    expect(without.map((workout) => workout.id)).toEqual(["scooter"]);
  });

  it("gives no link for an own workout or an Open ID of an unknown form", () => {
    const own: Workout = { ...builtIn("fran"), id: "abc", category: "own" };
    expect(workoutLink(own)).toBeNull();
    expect(workoutLink({ ...builtIn("open-24-1"), id: "open-x" })).toBeNull();
  });
});
