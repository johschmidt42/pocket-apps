import { describe, expect, it } from "vitest";
import { CATALOG } from "./catalog.ts";
import type { Result } from "./schema.ts";
import {
  chatContext,
  chatInstructions,
  firstMessage,
  MAX_RESULTS,
  starterQuestions,
} from "./workout-chat.ts";
import type { Workout } from "./workouts.ts";

function builtIn(id: string): Workout {
  const workout = CATALOG.find((item) => item.id === id);
  if (!workout) throw new Error(`No workout ${id}`);
  return workout;
}

function result(id: string, extra: Partial<Result> = {}): Result {
  return {
    id,
    workoutId: "fran",
    date: "2026-11-01",
    division: null,
    score: { kind: "time", seconds: 300 },
    loads: [],
    notes: "",
    aiChat: null,
    ...extra,
  };
}

const METRIC = { units: "metric", loadsFor: "men" } as const;
const PAGE = { url: "https://www.crossfit.com/benchmark/fran", site: "crossfit.com" };

describe("chatInstructions", () => {
  it("lets the AI read the page only when it can", () => {
    expect(chatInstructions(true)).toContain("web_fetch");
    expect(chatInstructions(false)).toContain("You cannot read web pages.");
    expect(chatInstructions(false)).not.toContain("web_fetch");
  });
});

describe("chatContext", () => {
  it("gives the workout, the duration, the page and the results with loads", () => {
    const text = chatContext({
      workout: builtIn("fran"),
      results: [result("r1", { division: "scaled", loads: [{ exercise: "thruster", kg: 30 }] })],
      display: METRIC,
      page: PAGE,
      today: "2026-12-16",
    });
    expect(text).toContain("Today is 2026-12-16.");
    expect(text).toContain("The user thinks in kg and does the loads for men.");
    expect(text).toContain("Exercises: Thruster, Pull-up");
    expect(text).toContain("Usual duration: ca. 5–10 min");
    expect(text).toContain("Official page: https://www.crossfit.com/benchmark/fran");
    expect(text).toContain("Results of the user, newest first (1 in all):");
    expect(text).toContain("2026-11-01 · 5:00 · Scaled · Thruster 30\u00a0kg");
  });

  it("shows the loads in lb for women, and only the newest results", () => {
    const many = Array.from({ length: MAX_RESULTS + 2 }, (_, index) => result(`r${String(index)}`));
    const text = chatContext({
      workout: builtIn("fran"),
      results: many,
      display: { units: "imperial", loadsFor: "women" },
      page: null,
      today: "2026-12-16",
    });
    expect(text).toContain("The user thinks in lb and does the loads for women.");
    expect(text).toContain("Thruster, 65 lb");
    expect(text).toContain(`(${String(MAX_RESULTS + 2)} in all)`);
    expect(text.match(/2026-11-01 · 5:00/g)).toHaveLength(MAX_RESULTS);
    expect(text).not.toContain("Official page");
  });

  it("keeps the lines of an own workout in kg and has its notes", () => {
    const own: Workout = {
      id: "own1",
      name: "Montag",
      category: "own",
      scoreType: "time",
      timeCapMinutes: null,
      lines: ["21 × Thruster, 43 kg"],
      notes: ["Locker"],
      exercises: ["thruster"],
    };
    const text = chatContext({
      workout: own,
      results: [],
      display: { units: "imperial", loadsFor: "men" },
      page: null,
      today: "2026-12-16",
    });
    expect(text).toContain("Workout: Montag (own workout of the user) · For Time");
    expect(text).toContain("21 × Thruster, 43 kg");
    expect(text).toContain("Locker");
    expect(text).toContain("The user has no result for this workout yet.");
    expect(text).not.toContain("Usual duration");
  });
});

describe("firstMessage", () => {
  it("puts the question after the context", () => {
    expect(firstMessage("Kontext", "Frage?")).toBe("Kontext\n\nQuestion of the user: Frage?");
  });
});

describe("starterQuestions", () => {
  it("asks for the goal by the score type, or for a way to improve", () => {
    expect(starterQuestions(builtIn("cindy"), false)).toContain(
      "Wie viele Runden sind gut für mich?",
    );
    expect(starterQuestions(builtIn("cindy"), true)).toContain("Wie kann ich mich verbessern?");
    const goal = (workout: Workout) => starterQuestions(workout, false)[2];
    const fran = builtIn("fran");
    expect(goal({ ...fran, scoreType: "reps" })).toBe(
      "Wie viele Wiederholungen sind gut für mich?",
    );
    expect(goal({ ...fran, scoreType: "load" })).toBe("Welches Gewicht ist gut für mich?");
    expect(goal({ ...fran, scoreType: "time-or-reps" })).toBe("Was ist eine gute Zeit für mich?");
  });

  it("asks a Hero workout who it honors", () => {
    expect(starterQuestions(builtIn("murph"), false)).toContain("Wem ist das Workout gewidmet?");
    expect(starterQuestions(builtIn("fran"), false)).not.toContain("Wem ist das Workout gewidmet?");
  });
});
