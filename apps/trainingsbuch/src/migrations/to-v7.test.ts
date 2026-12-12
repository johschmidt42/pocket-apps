import { describe, expect, it } from "vitest";
import { toV7 } from "./to-v7.ts";

/** Data of schema version 6: an own workout and a result. */
const V6_DATA = {
  workouts: [
    {
      id: "w1",
      name: "Montag",
      scoreType: "time",
      timeCapMinutes: null,
      rounds: null,
      parts: [],
      notes: "",
    },
  ],
  results: [
    {
      id: "r1",
      workoutId: "fran",
      date: "2026-12-10",
      division: "rx",
      score: { kind: "time", seconds: 402 },
      loads: [],
      notes: "",
      aiChat: null,
    },
  ],
  units: "imperial",
  loadsFor: "women",
};

describe("toV7", () => {
  it("adds empty lists of favorites and of the next workouts and keeps the rest", () => {
    expect(toV7(V6_DATA)).toEqual({ ...V6_DATA, favorites: [], upNext: [] });
  });

  it("rejects data without results", () => {
    expect(() => toV7({ workouts: [] })).toThrow();
  });
});
