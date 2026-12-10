import { describe, expect, it } from "vitest";
import { toV6 } from "./to-v6.ts";

/** Data of schema version 5: a result from a chat with a photo, and a result without a chat. */
const V5_DATA = {
  workouts: [],
  results: [
    {
      id: "r1",
      workoutId: "fran",
      date: "2026-12-10",
      division: "rx",
      score: { kind: "time", seconds: 402 },
      loads: [],
      notes: "",
      aiChat: [
        { id: "t1", role: "user", text: "Hier ist ein Foto.", photo: "IMG_2041.jpg" },
        { id: "t2", role: "assistant", text: "Fran in 6:42, Rx.", photo: null },
      ],
    },
    {
      id: "r2",
      workoutId: "cindy",
      date: "2026-12-02",
      division: null,
      score: { kind: "rounds-reps", rounds: 20, reps: 3 },
      loads: [],
      notes: "Band",
      aiChat: null,
    },
  ],
  units: "metric",
  loadsFor: "men",
};

describe("toV6", () => {
  it("turns the name of a photo into a photo without a file and keeps the rest", () => {
    expect(toV6(V5_DATA)).toEqual({
      ...V5_DATA,
      results: [
        {
          ...V5_DATA.results[0],
          aiChat: [
            {
              id: "t1",
              role: "user",
              text: "Hier ist ein Foto.",
              photo: { name: "IMG_2041.jpg", file: null },
            },
            { id: "t2", role: "assistant", text: "Fran in 6:42, Rx.", photo: null },
          ],
        },
        V5_DATA.results[1],
      ],
    });
  });

  it("refuses data of another shape", () => {
    expect(() => toV6({ workouts: [], results: [{ aiChat: [{ photo: 3 }] }] })).toThrow();
  });
});
