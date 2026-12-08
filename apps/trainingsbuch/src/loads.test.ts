import { describe, expect, it } from "vitest";
import {
  exerciseChoice,
  formatLoads,
  initialLoadDrafts,
  loadProblem,
  nextExercise,
  NO_EXERCISE,
  readLoads,
  type LoadDraft,
} from "./loads.ts";

function draft(kg: string, exercise: LoadDraft["exercise"]): LoadDraft {
  return { id: kg, kg, exercise };
}

describe("loads", () => {
  it("chooses the exercise of a new row only when one exercise with a weight is open", () => {
    expect(nextExercise(["thruster", "pull-up"], [])).toBe("thruster");
    expect(nextExercise(["thruster", "pull-up"], [draft("43", "thruster")])).toBe("");
    expect(nextExercise(["thruster", "wall-ball"], [])).toBe("");
    expect(nextExercise(["thruster", "wall-ball"], [draft("43", "thruster")])).toBe("wall-ball");
    expect(nextExercise(["pull-up"], [])).toBe("");
    // A workout without exercises has only "Ohne Übung".
    expect(nextExercise([], [])).toBe(NO_EXERCISE);
  });

  it("starts with the weights of the result, or with one empty row for a weight", () => {
    expect(
      initialLoadDrafts(
        [
          { exercise: "thruster", kg: 42.5 },
          { exercise: null, kg: 9 },
        ],
        ["pull-up", "push-up"],
      ),
    ).toEqual([
      { id: expect.any(String) as string, kg: "42,5", exercise: "thruster" },
      { id: expect.any(String) as string, kg: "9", exercise: NO_EXERCISE },
    ]);
    expect(initialLoadDrafts([], ["thruster", "pull-up"])).toEqual([
      { id: expect.any(String) as string, kg: "", exercise: "thruster" },
    ]);
    expect(initialLoadDrafts([], ["pull-up", "push-up"])).toEqual([]);
  });

  it("gives a weight without exercise the only exercise with a weight", () => {
    const old = [{ exercise: null, kg: 9 }];
    const exerciseOf = (exercises: Parameters<typeof initialLoadDrafts>[1]) =>
      initialLoadDrafts(old, exercises)[0]?.exercise;
    expect(exerciseOf(["wall-ball"])).toBe("wall-ball");
    // With more than one, the user chooses. Without one, it stays "Ohne Übung" (a vest).
    expect(exerciseOf(["thruster", "wall-ball"])).toBe("");
    expect(exerciseOf(["pull-up", "push-up"])).toBe(NO_EXERCISE);
  });

  it("reads the choice of the select box", () => {
    expect(exerciseChoice("thruster")).toBe("thruster");
    expect(exerciseChoice(NO_EXERCISE)).toBe(NO_EXERCISE);
    expect(exerciseChoice("")).toBe("");
  });

  it("reads the rows and ignores rows without a weight", () => {
    expect(loadProblem(draft(" ", ""))).toBeNull();
    expect(loadProblem(draft("0", "thruster"))).toBe("kg");
    expect(loadProblem(draft("43", ""))).toBe("exercise");
    expect(readLoads([draft("43", "thruster"), draft("", ""), draft("9,5", NO_EXERCISE)])).toEqual({
      kind: "ok",
      loads: [
        { exercise: "thruster", kg: 43 },
        { exercise: null, kg: 9.5 },
      ],
    });
    expect(readLoads([draft("schwer", "thruster")])).toEqual({
      kind: "error",
      message: "Bitte ein Gewicht in kg eingeben, z. B. 42,5.",
    });
    expect(readLoads([draft("43", "")])).toEqual({
      kind: "error",
      message: "Bitte zu jedem Gewicht eine Übung wählen.",
    });
  });

  it("shows the weights as text", () => {
    expect(
      formatLoads([
        { exercise: "thruster", kg: 42.5 },
        { exercise: "wall-ball", kg: 9 },
      ]),
    ).toBe("Thruster 42,5\u00a0kg, Wall Ball 9\u00a0kg");
    expect(formatLoads([{ exercise: null, kg: 9 }])).toBe("mit 9\u00a0kg");
    expect(formatLoads([])).toBe("");
  });
});
