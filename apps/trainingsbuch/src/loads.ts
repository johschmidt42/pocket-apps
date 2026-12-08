// The weights of a result: one weight per exercise of the workout, for example 43 kg at the
// thrusters and 24 kg at the kettlebell swings.
import { newId } from "@pocket-apps/core/new-id";
import { isOneOf } from "@pocket-apps/core/one-of";
import { EXERCISE_IDS, EXERCISE_NAMES, isWeighted, type ExerciseId } from "./exercises.ts";
import type { Load } from "./schema.ts";
import { decimalInput, formatDecimal } from "./decimal.ts";
import { parseKg } from "./score.ts";

/** The choice "Ohne Übung": a weight for the whole workout, for example a weight vest. */
export const NO_EXERCISE = "none";

/**
 * One row of weights in the result form, as text. `exercise` is an exercise, `NO_EXERCISE`, or
 * `""` if the user did not choose yet.
 */
export type LoadDraft = { id: string; kg: string; exercise: ExerciseId | typeof NO_EXERCISE | "" };

/** The choice of the select box of a row from its value. */
export function exerciseChoice(value: string): LoadDraft["exercise"] {
  if (value === NO_EXERCISE) return NO_EXERCISE;
  return isOneOf(EXERCISE_IDS, value) ? value : "";
}

/**
 * The exercise of a weight without exercise from before schema version 4. Then the result had
 * only one weight. With one exercise with a weight, it is this exercise. With more than one, the
 * user chooses. Without an exercise with a weight, it stays "Ohne Übung", for example a vest.
 */
function exerciseOfOldLoad(exercises: readonly ExerciseId[]): LoadDraft["exercise"] {
  const weighted = exercises.filter((exercise) => isWeighted(exercise));
  const [only] = weighted;
  if (only === undefined) return NO_EXERCISE;
  return weighted.length === 1 ? only : "";
}

/**
 * The exercise of a new row: the only exercise with a weight that no other row has yet. With
 * more than one, the user chooses. A workout without exercises has only "Ohne Übung".
 */
export function nextExercise(
  exercises: readonly ExerciseId[],
  drafts: readonly LoadDraft[],
): LoadDraft["exercise"] {
  if (exercises.length === 0) return NO_EXERCISE;
  const open = exercises.filter(
    (exercise) => isWeighted(exercise) && !drafts.some((draft) => draft.exercise === exercise),
  );
  const [only] = open;
  return only !== undefined && open.length === 1 ? only : "";
}

/** A new empty row. */
export function newLoadDraft(
  exercises: readonly ExerciseId[],
  drafts: readonly LoadDraft[],
): LoadDraft {
  return { id: newId(), kg: "", exercise: nextExercise(exercises, drafts) };
}

/**
 * The rows of the form at the start: the weights of the result. Without weights, one empty row
 * if the workout has an exercise with a weight, else no row. A weight without exercise gets the
 * exercise of `exerciseOfOldLoad()`: the form cannot know if it is from before schema version 4.
 */
export function initialLoadDrafts(
  loads: readonly Load[],
  exercises: readonly ExerciseId[],
): LoadDraft[] {
  if (loads.length > 0) {
    return loads.map((load) => ({
      id: newId(),
      kg: decimalInput(load.kg),
      exercise: load.exercise ?? exerciseOfOldLoad(exercises),
    }));
  }
  return exercises.some((exercise) => isWeighted(exercise)) ? [newLoadDraft(exercises, [])] : [];
}

/** What is wrong with a row. A row without a weight is not wrong: the form ignores it. */
export type LoadProblem = "kg" | "exercise" | null;

export const LOAD_PROBLEM_TEXTS: Record<Exclude<LoadProblem, null>, string> = {
  kg: "Bitte ein Gewicht in kg eingeben, z. B. 42,5.",
  exercise: "Bitte zu jedem Gewicht eine Übung wählen.",
};

export function loadProblem(draft: LoadDraft): LoadProblem {
  if (draft.kg.trim() === "") return null;
  if (parseKg(draft.kg) === null) return "kg";
  if (draft.exercise === "") return "exercise";
  return null;
}

export type LoadsCheck = { kind: "ok"; loads: Load[] } | { kind: "error"; message: string };

/** The weights from the rows. Rows without a weight drop out. */
export function readLoads(drafts: readonly LoadDraft[]): LoadsCheck {
  const loads: Load[] = [];
  for (const draft of drafts) {
    const problem = loadProblem(draft);
    if (problem !== null) return { kind: "error", message: LOAD_PROBLEM_TEXTS[problem] };
    const kg = parseKg(draft.kg);
    if (kg === null || draft.exercise === "") continue;
    loads.push({ exercise: draft.exercise === NO_EXERCISE ? null : draft.exercise, kg });
  }
  return { kind: "ok", loads };
}

/**
 * The weights as German text: "Thruster 43 kg, Wall Ball 9 kg", or "mit 9 kg" without exercise.
 * A no-break space keeps the number and "kg" on one line.
 */
export function formatLoads(loads: readonly Load[]): string {
  return loads
    .map((load) => {
      const kg = `${formatDecimal(load.kg)}\u00a0kg`;
      return load.exercise === null ? `mit ${kg}` : `${EXERCISE_NAMES[load.exercise]} ${kg}`;
    })
    .join(", ");
}
