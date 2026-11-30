import { describe, expect, it } from "vitest";
import { ANIMATED_COUNT, animatedGroups } from "./animated-exercises.ts";
import { EXERCISE_IDS } from "./exercises.ts";
import { allVariantsOf } from "./figures/exercise-motions.ts";

const names = (search: string) =>
  animatedGroups(search).flatMap((group) => group.exercises.map((exercise) => exercise.name));

describe("animatedGroups", () => {
  it("lists each exercise with an animation once", () => {
    const ids = animatedGroups("").flatMap((group) => group.exercises.map((item) => item.id));
    const animated = EXERCISE_IDS.filter((id) => allVariantsOf(id) !== null);
    expect([...ids].sort()).toEqual([...animated].sort());
    expect(ANIMATED_COUNT).toBe(animated.length);
  });

  it("gives each form of an exercise its own key", () => {
    const repeated = animatedGroups("")
      .flatMap((group) => group.exercises)
      .filter(({ variants }) => new Set(variants.map((v) => v.key)).size !== variants.length)
      .map(({ name }) => name);
    expect(repeated).toEqual([]);
  });

  it("leaves out the exercises without an animation", () => {
    expect(names("turkish")).toEqual([]);
  });

  it("sorts the exercises of a group by name", () => {
    const cardio = animatedGroups("").find((group) => group.key === "cardio");
    expect(cardio?.exercises.map((exercise) => exercise.name)).toEqual([
      "Air Bike",
      "Bike",
      "Row",
      "Run",
      "Shuttle Run",
      "Ski",
    ]);
  });

  it("finds an exercise by a part of its name, in any case", () => {
    expect(names("  THRUSTER ")).toEqual([
      "Squat Clean Thruster",
      "Thruster",
      "Dumbbell Thruster",
      "Kettlebell Thruster",
    ]);
  });

  it("finds an exercise by the name of a form", () => {
    expect(names("butterfly")).toEqual(["Chest-to-bar Pull-up", "Pull-up"]);
  });

  it("leaves out the groups without a match", () => {
    expect(animatedGroups("ski").map((group) => group.key)).toEqual(["cardio"]);
    expect(animatedGroups("xyz")).toEqual([]);
  });
});
