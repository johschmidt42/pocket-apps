import { describe, expect, it } from "vitest";
import { toV5 } from "./to-v5.ts";

/** Data of schema version 4: a result with weights and a result without. */
const V4_DATA = {
  workouts: [],
  results: [
    {
      id: "r1",
      workoutId: "fran",
      date: "2026-12-01",
      division: "rx",
      score: { kind: "time", seconds: 402 },
      loads: [{ exercise: "thruster", kg: 43 }],
      notes: "",
    },
    {
      id: "r2",
      workoutId: "cindy",
      date: "2026-12-02",
      division: null,
      score: { kind: "rounds-reps", rounds: 20, reps: 3 },
      loads: [],
      notes: "Band",
    },
  ],
  units: "metric",
  loadsFor: "men",
};

describe("toV5", () => {
  it("gives each result no chat and keeps the rest", () => {
    expect(toV5(V4_DATA)).toEqual({
      ...V4_DATA,
      results: [
        { ...V4_DATA.results[0], aiChat: null },
        { ...V4_DATA.results[1], aiChat: null },
      ],
    });
  });

  it("refuses data of another shape", () => {
    expect(() => toV5({ workouts: [] })).toThrow();
  });
});
