import { describe, expect, it } from "vitest";
import { CATALOG } from "./catalog.ts";
import { durationOf, formatRange } from "./durations.ts";
import type { Workout } from "./workouts.ts";

function builtIn(id: string): Workout {
  const workout = CATALOG.find((item) => item.id === id);
  if (!workout) throw new Error(`no workout ${id}`);
  return workout;
}

describe("usual durations", () => {
  it("has a duration for each workout without a time cap or a fixed length, but not for Feeks", () => {
    const ids = (list: readonly Workout[]) => list.map((item) => item.id);
    expect(ids(CATALOG.filter((item) => durationOf(item) !== null))).toEqual(
      ids(CATALOG.filter((item) => item.timeCapMinutes === null && item.id !== "feeks")),
    );
  });

  it("has a sensible range, and a time cap that is not shorter than the range", () => {
    const wrong = CATALOG.filter((item) => {
      const duration = durationOf(item);
      if (duration === null) return false;
      const { from, to, cap } = duration;
      const whole = [from, to, cap ?? 1].every((value) => Number.isInteger(value) && value > 0);
      return !whole || from > to || (cap !== null && cap < to);
    });
    expect(wrong.map((item) => item.id)).toEqual([]);
  });

  it("gives the range and the suggested time cap", () => {
    expect(durationOf(builtIn("fran"))).toEqual({ from: 5, to: 10, cap: 12 });
    // Cindy is always 20 minutes long.
    expect(durationOf(builtIn("cindy"))).toBeNull();
  });

  it("knows no duration of an own workout, also if its ID is the ID of a built-in workout", () => {
    expect(durationOf({ ...builtIn("fran"), category: "own" })).toBeNull();
  });

  it("writes a range, or one number for a fixed duration", () => {
    expect(formatRange({ from: 4, to: 7 })).toBe("ca. 4–7 min");
    expect(formatRange({ from: 17, to: 17 })).toBe("ca. 17 min");
  });
});
