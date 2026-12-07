import { z } from "zod";
import { describe, expect, it } from "vitest";
import type { AiWorkout } from "./ai-entry.ts";
import {
  aiWorkoutAnswerSchema,
  buildWorkoutInstructions,
  workoutFromAnswer,
} from "./ai-workout.ts";

type AiPart = AiWorkout["parts"][number];

function part(patch: Partial<AiPart> & Pick<AiPart, "exercise">): AiPart {
  return {
    amount: null,
    unit: "reps",
    kg: null,
    kgWomen: null,
    boxInches: null,
    boxInchesWomen: null,
    ...patch,
  };
}

const CHIPPER: AiWorkout = {
  name: "  Freitag Chipper ",
  scoreType: "time-or-reps",
  timeCapMinutes: 20,
  rounds: 3,
  parts: [
    part({ exercise: "run", amount: 400, unit: "m" }),
    part({ exercise: "overhead-squat", amount: 15, kg: 43, kgWomen: 29 }),
    part({ exercise: "box-jump", amount: 12, boxInches: 24, boxInchesWomen: 20 }),
  ],
  notes: " 1 Minute Pause zwischen den Runden ",
};

describe("instructions to read a workout", () => {
  it("says how a load without a unit is meant", () => {
    expect(buildWorkoutInstructions("metric")).toContain("A load without a unit is in kg.");
    expect(buildWorkoutInstructions("imperial")).toContain("A load without a unit is in lb.");
    expect(buildWorkoutInstructions("metric")).toContain("without a result");
  });

  it("describes the answer for the provider", () => {
    const json = JSON.stringify(z.toJSONSchema(aiWorkoutAnswerSchema));
    expect(json).toContain("no_workout");
    expect(json).toContain("overhead-squat");
  });
});

describe("workout from the answer of the AI", () => {
  it("fills the form with the workout", () => {
    const { workout, takenName } = workoutFromAnswer(CHIPPER, ["Fran"]);

    expect(takenName).toBeNull();
    expect(workout).toMatchObject({
      name: "Freitag Chipper",
      scoreType: "time-or-reps",
      timeCapMinutes: 20,
      rounds: 3,
      notes: "1 Minute Pause zwischen den Runden",
    });
    expect(workout.parts).toMatchObject([
      { exercise: "run", amount: 400, unit: "m", kg: null, boxInches: null },
      { exercise: "overhead-squat", amount: 15, unit: "reps", kg: 43, kgWomen: 29 },
      { exercise: "box-jump", amount: 12, boxInches: 24, boxInchesWomen: 20 },
    ]);
    // Each part has its own ID: the rows of the form need it.
    expect(new Set(workout.parts.map((item) => item.id)).size).toBe(3);
  });

  it("leaves the name empty if another workout has it", () => {
    const { workout, takenName } = workoutFromAnswer({ ...CHIPPER, name: "fran" }, ["Fran"]);

    expect(workout.name).toBe("");
    expect(takenName).toBe("fran");
  });

  it("drops the values that do not fit, so that the form asks for them", () => {
    const { workout } = workoutFromAnswer(
      {
        ...CHIPPER,
        scoreType: "rounds-reps",
        timeCapMinutes: 0,
        rounds: 4,
        parts: [
          // Burpees have no meters, no weight and no box.
          part({ exercise: "burpee", amount: 200, unit: "m", kg: 20, boxInches: 24 }),
          part({ exercise: "thruster", amount: -5, kg: 0, kgWomen: 30 }),
          part({ exercise: "deadlift", amount: 5, kg: 100, kgWomen: 100 }),
          part({ exercise: "box-jump", amount: 10, boxInches: 1.5, boxInchesWomen: 20 }),
          part({ exercise: "box-step-over", amount: 10, boxInches: 24, boxInchesWomen: 24 }),
        ],
      },
      [],
    );

    // An AMRAP has no rounds. A length of 0 minutes is no length.
    expect(workout).toMatchObject({ timeCapMinutes: null, rounds: null });
    expect(workout.parts).toMatchObject([
      { amount: null, unit: "reps", kg: null, kgWomen: null, boxInches: null },
      { amount: null, kg: null, kgWomen: null },
      { amount: 5, kg: 100, kgWomen: null },
      { boxInches: null, boxInchesWomen: null },
      { boxInches: 24, boxInchesWomen: null },
    ]);
  });

  it("drops a time cap and one round where the score type has none", () => {
    const { workout } = workoutFromAnswer(
      { ...CHIPPER, scoreType: "time", timeCapMinutes: 15, rounds: 1 },
      [],
    );

    expect(workout).toMatchObject({ timeCapMinutes: null, rounds: null });
  });
});
