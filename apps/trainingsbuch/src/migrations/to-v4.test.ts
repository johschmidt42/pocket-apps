import { describe, expect, it } from "vitest";
import { toV4 } from "./to-v4.ts";

/** Data of schema version 3: a result with a weight and a result without a weight. */
const V3_DATA = {
  workouts: [],
  results: [
    {
      id: "r1",
      workoutId: "karen",
      date: "2026-11-19",
      division: "rx",
      score: { kind: "time", seconds: 540 },
      loadKg: 9,
      notes: "",
    },
    {
      id: "r2",
      workoutId: "cindy",
      date: "2026-11-20",
      division: null,
      score: { kind: "rounds-reps", rounds: 20, reps: 3 },
      loadKg: null,
      notes: "Band",
    },
  ],
  units: "metric",
  loadsFor: "men",
};

describe("toV4", () => {
  it("puts the one weight into the list of weights, without an exercise, and keeps the rest", () => {
    expect(toV4(V3_DATA)).toEqual({
      ...V3_DATA,
      results: [
        {
          id: "r1",
          workoutId: "karen",
          date: "2026-11-19",
          division: "rx",
          score: { kind: "time", seconds: 540 },
          loads: [{ exercise: null, kg: 9 }],
          notes: "",
        },
        {
          id: "r2",
          workoutId: "cindy",
          date: "2026-11-20",
          division: null,
          score: { kind: "rounds-reps", rounds: 20, reps: 3 },
          loads: [],
          notes: "Band",
        },
      ],
    });
  });

  it("refuses data of another shape", () => {
    expect(() => toV4({ workouts: [] })).toThrow();
  });
});
