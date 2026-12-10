// The logic of "Mit KI eintragen": the shape of the AI answer, the instructions for the AI and
// the check of a draft. The dialog is in ai-entry-dialog.tsx.
import { z } from "zod";
import { newId } from "@pocket-apps/core/new-id";
import { EXERCISE_IDS, hasBox, isWeighted, UNITS, unitsOf } from "./exercises.ts";
import {
  DIVISIONS,
  SCORE_TYPES,
  type Logbook,
  type OwnWorkout,
  type Result,
  type Score,
  type ScoreType,
  type UnitSystem,
} from "./schema.ts";
import { allWorkouts, fromOwn, type Workout } from "./workouts.ts";

// The schema has no limits such as `.min()` or `.positive()`: not all providers accept them in
// the JSON schema of the answer. `checkDraft()` checks the values.
const count = z.number().int().nullable();

/** A new own workout in an answer of the AI. "Workout mit KI ausfüllen" uses it too. */
export const aiWorkoutSchema = z.object({
  name: z.string().describe("A short name, not the name of a workout in the list."),
  scoreType: z.enum(SCORE_TYPES),
  timeCapMinutes: count.describe(
    "Required for time-or-reps. The length of an AMRAP or a max-reps workout. Else null.",
  ),
  rounds: count.describe("How often the parts repeat. null: once, or an AMRAP."),
  parts: z.array(
    z.object({
      exercise: z.enum(EXERCISE_IDS),
      amount: z.number().nullable().describe("Reps, meters, calories or seconds. null: max."),
      unit: z.enum(UNITS),
      kg: z
        .number()
        .nullable()
        .describe("The load in kg for men, or for all. Only for an exercise with a weight."),
      kgWomen: z
        .number()
        .nullable()
        .describe("The load in kg for women, only if the input gives another one. Else null."),
      boxInches: count.describe(
        "Only for an exercise with a box: the box height in inches for men, or for all, for example 24 or 30. Else null.",
      ),
      boxInchesWomen: count.describe(
        "The box height in inches for women, only if the input gives another one, for example 20. Else null.",
      ),
    }),
  ),
  notes: z.string().describe("Other details of the workout, in German. Can be empty."),
});

const draftSchema = z.object({
  workoutId: z
    .string()
    .nullable()
    .describe("The id of the workout in the list. null for a new workout."),
  newWorkout: aiWorkoutSchema
    .nullable()
    .describe("Only if the workout is not in the list. Else null."),
  date: z.string().describe("The day of the workout: YYYY-MM-DD."),
  division: z.enum(DIVISIONS).nullable().describe("null if the workout has no prescribed load."),
  score: z.object({
    seconds: count.describe("The time in seconds, for time and for time-or-reps."),
    capped: z.boolean().describe("time-or-reps only: true if the user did not finish in the cap."),
    rounds: count.describe("rounds-reps only: the full rounds."),
    reps: count.describe("reps, rounds-reps (the extra reps) and capped time-or-reps."),
    kg: z.number().nullable().describe("load only: the heaviest weight in kg."),
  }),
  loads: z
    .array(
      z.object({
        exercise: z
          .enum(EXERCISE_IDS)
          .nullable()
          .describe("An exercise of the workout. null: for the whole workout, e.g. a weight vest."),
        kg: z.number(),
      }),
    )
    .describe(
      "The weights that the user moved, one per exercise, if the score is not a weight. Else empty.",
    ),
  notes: z.string().describe("Details of the result in German, for example sets or scaling."),
});

/** The answer of the AI in each round: a question to the user, or a draft of the entry. */
export const aiAnswerSchema = z.object({
  status: z.enum(["question", "draft"]),
  message: z
    .string()
    .describe("German text to the user: the question, or a short summary of the draft."),
  draft: draftSchema.nullable().describe("null for a question."),
});

export type AiAnswer = z.infer<typeof aiAnswerSchema>;
export type AiDraft = z.infer<typeof draftSchema>;
export type AiWorkout = z.infer<typeof aiWorkoutSchema>;

/** A checked draft: the workout, a new own workout (or `null`) and the result. */
export type AiEntry = { workout: Workout; newWorkout: OwnWorkout | null; result: Result };

export type DraftCheck = { kind: "ok"; entry: AiEntry } | { kind: "problem"; problem: string };

const SCORING: Record<ScoreType, string> = {
  time: "for time",
  "time-or-reps": "for time with time cap",
  "rounds-reps": "AMRAP (rounds + reps)",
  reps: "max reps",
  load: "max load",
};

function scoring(workout: Workout): string {
  const minutes = workout.timeCapMinutes === null ? "" : ` ${String(workout.timeCapMinutes)} min`;
  return `${SCORING[workout.scoreType]}${minutes}`;
}

/** One workout in the list for the AI: "fran · Fran · for time · thruster, pull-up". */
export function workoutLine(workout: Workout): string {
  return [workout.id, workout.name, scoring(workout), workout.exercises.join(", ")].join(" · ");
}

function weekday(iso: string): string {
  const [year = 0, month = 1, day = 1] = iso.split("-").map(Number);
  return new Date(year, month - 1, day).toLocaleDateString("en-US", { weekday: "long" });
}

export type InstructionsInput = {
  /** The day of today: YYYY-MM-DD. */
  today: string;
  units: UnitSystem;
  workouts: readonly Workout[];
  /** The workout that the user opened, or `null` (start from the list). */
  focus: Workout | null;
};

/**
 * The instructions for the AI. The app makes them once when the dialog opens. They stay the same
 * in all rounds, so that the provider can keep them in its cache.
 */
export function buildInstructions({ today, units, workouts, focus }: InstructionsInput): string {
  const workoutPart = focus
    ? [
        `The user did this workout. Use workoutId "${focus.id}" and newWorkout null:`,
        `${focus.name} · ${scoring(focus)} · ${focus.exercises.join(", ")}`,
        ...focus.lines,
        ...(focus.notes ?? []),
      ]
    : [
        "Known workouts (id · name · scoring · exercises):",
        ...workouts.map(workoutLine),
        "",
        "If the workout is not in the list, say in the message that you do not know it and that",
        "you create it as a new own workout. Then give newWorkout and set workoutId to null.",
        "Use the title from the input as its name, for example the title on the whiteboard.",
        "Only without a title, make a short name from the format and the exercises.",
      ];
  return [
    "You record one workout result in the training log of the user.",
    `Today is ${weekday(today)}, ${today}.`,
    units === "metric"
      ? "The user thinks in kg."
      : "The user thinks in lb. Convert lb to kg in all kg fields (1 lb = 0.4536 kg).",
    "",
    ...workoutPart,
    "",
    "Rules:",
    "- Record exactly one result. If the input shows more than one workout, take the main",
    "  workout and say in the message which one you took.",
    "- Rx means: as written, with the loads for men (the first value of a pair such as",
    '  "43/29 kg"). Scaled means: with changes, for example a lighter load.',
    "- When the user gives the loads, decide Rx or Scaled yourself: compare them with the",
    "  prescribed loads for men. Do not ask the user then. If you do not see the prescribed",
    "  loads of the workout, set division to null: then the app sends them to you.",
    "- Ask when a value is missing that the result needs: the score, or Rx or Scaled for a",
    "  workout with a prescribed load when the user gives no loads. Ask only one short",
    "  question at a time.",
    "- Never invent a value. If the user does not say the day, use today.",
    "- Use only exercises from the schema. If an exercise does not fit, ask the user which",
    "  exercise is right.",
    "- Box heights are in inches (Zoll), never in cm. Take the box height of a new workout",
    "  from the input. If the input does not give it, ask the user (Rx for men: 24 or 30 in).",
    '- A pair such as "52.5/35 kg" or "24/20 in" is for men/women: the first value goes into',
    "  kg or boxInches, the second into kgWomen or boxInchesWomen.",
    "- Give each weight that the user moved with its exercise from the workout, for example",
    "  thruster 43 kg and pull-up 10 kg. If the workout has only one exercise with a weight, the",
    "  weight is for this exercise. If it has more than one, ask for which exercise. Use null",
    "  only for a weight of the whole workout, for example a weight vest.",
    "- Put details of the result into the notes, for example sets, scaling or how it felt.",
    "- Write all text for the user in German: short, friendly, with du.",
    "- When the user corrects a value, give the full draft again.",
  ].join("\n");
}

/** The message to the AI when its draft has a problem. The user does not see it. */
export function fixRequest(problem: string): string {
  return `The app cannot use your draft: ${problem} Give a corrected answer.`;
}

const ISO_DAY = /^\d{4}-\d{2}-\d{2}$/;

function isValidDay(text: string): boolean {
  if (!ISO_DAY.test(text)) return false;
  const [year = 0, month = 1, day = 1] = text.split("-").map(Number);
  const date = new Date(Date.UTC(year, month - 1, day));
  return date.getUTCMonth() === month - 1 && date.getUTCDate() === day;
}

function isCount(value: number | null): value is number {
  return value !== null && Number.isInteger(value) && value >= 0;
}

function isPositive(value: number | null): value is number {
  return value !== null && value > 0;
}

function scoreOf(workout: Workout, score: AiDraft["score"]): Score | string {
  const time = (): Score | string =>
    isCount(score.seconds) && score.seconds > 0
      ? { kind: "time", seconds: score.seconds }
      : `${workout.name} is scored by time. Give the time in seconds.`;
  const reps = (): Score | string =>
    isCount(score.reps)
      ? { kind: "reps", reps: score.reps }
      : `${workout.name} needs the reps as a whole number.`;
  switch (workout.scoreType) {
    case "time":
      return time();
    case "time-or-reps":
      return score.capped ? reps() : time();
    case "reps":
      return reps();
    case "rounds-reps":
      return isCount(score.rounds) && (score.reps === null || isCount(score.reps))
        ? { kind: "rounds-reps", rounds: score.rounds, reps: score.reps ?? 0 }
        : `${workout.name} is scored by rounds and reps. Give the full rounds and the extra reps.`;
    case "load":
      return isPositive(score.kg)
        ? { kind: "load", kg: score.kg }
        : `${workout.name} is scored by the heaviest load. Give it in kg.`;
  }
}

function checkNewWorkout(draft: AiWorkout, takenNames: readonly string[]): OwnWorkout | string {
  const name = draft.name.trim();
  if (name === "") return "The new workout needs a name.";
  if (isTakenName(name, takenNames)) {
    return `The name "${name}" is taken. Choose another name.`;
  }
  if (draft.parts.length === 0) return "The new workout needs at least one exercise.";
  for (const part of draft.parts) {
    if (!unitsOf(part.exercise).includes(part.unit)) {
      return `${part.exercise} takes only these units: ${unitsOf(part.exercise).join(", ")}.`;
    }
    if (part.amount !== null && !isPositive(part.amount)) {
      return `The amount of ${part.exercise} must be more than 0, or null.`;
    }
    if (part.kg !== null && isWeighted(part.exercise) && !isPositive(part.kg)) {
      return `The load of ${part.exercise} must be more than 0 kg, or null.`;
    }
    if (
      part.kgWomen !== null &&
      isWeighted(part.exercise) &&
      !(isPositive(part.kgWomen) && part.kg !== null)
    ) {
      return `kgWomen of ${part.exercise} must be more than 0 kg and needs kg, or it is null.`;
    }
    if (hasBox(part.exercise) && !isPositiveCount(part.boxInches)) {
      return `${part.exercise} needs boxInches: the box height in inches, for example 24 or 30. Ask the user if the input does not say it.`;
    }
  }
  if (draft.scoreType === "time-or-reps" && !isPositiveCount(draft.timeCapMinutes)) {
    return "A workout for time with time cap needs timeCapMinutes as a whole number.";
  }
  return ownFromAi(draft, name);
}

/** True if a workout in the list has this name. Upper and lower case do not count. */
export function isTakenName(name: string, takenNames: readonly string[]): boolean {
  return takenNames.some((taken) => taken.toLowerCase() === name.toLowerCase());
}

function isPositiveCount(value: number | null): value is number {
  return isCount(value) && value > 0;
}

/**
 * The own workout from a workout of the AI. It keeps only the values that fit the schema. A value
 * that does not fit becomes `null`: for example a load for an exercise without a weight, or an
 * amount in a unit that the exercise does not have. The form asks only for a missing box height
 * and a missing time cap. An empty amount or load is valid, so the user must check them.
 */
export function ownFromAi(draft: AiWorkout, name: string): OwnWorkout {
  // Only these score types have a time cap or a length (see schema.ts).
  const usesCap = draft.scoreType !== "time" && draft.scoreType !== "load";
  return {
    id: newId(),
    name,
    scoreType: draft.scoreType,
    timeCapMinutes: usesCap && isPositiveCount(draft.timeCapMinutes) ? draft.timeCapMinutes : null,
    rounds:
      draft.scoreType !== "rounds-reps" && isCount(draft.rounds) && draft.rounds > 1
        ? draft.rounds
        : null,
    parts: draft.parts.map((part) => {
      const units = unitsOf(part.exercise);
      const unitFits = units.includes(part.unit);
      // An exercise without a weight has no kg, also if the AI gives one. The same for a box.
      const kg = isWeighted(part.exercise) && isPositive(part.kg) ? part.kg : null;
      const boxInches =
        hasBox(part.exercise) && isPositiveCount(part.boxInches) ? part.boxInches : null;
      return {
        id: newId(),
        exercise: part.exercise,
        // An amount in a wrong unit would mean something else: the user gives it in the form.
        amount: unitFits && isPositive(part.amount) ? part.amount : null,
        unit: unitFits ? part.unit : (units[0] ?? "reps"),
        kg,
        kgWomen:
          kg !== null && isPositive(part.kgWomen) && part.kgWomen !== kg ? part.kgWomen : null,
        boxInches,
        boxInchesWomen:
          boxInches !== null &&
          isPositiveCount(part.boxInchesWomen) &&
          part.boxInchesWomen !== boxInches
            ? part.boxInchesWomen
            : null,
      };
    }),
    notes: draft.notes.trim(),
  };
}

export type DraftContext = {
  data: Logbook;
  /** The workout that the user opened, or `null`. */
  focus: Workout | null;
  /** The day of today: YYYY-MM-DD. */
  today: string;
};

/**
 * Checks a draft of the AI and makes the entry. The AI can make mistakes: a wrong ID, a score
 * that does not fit the workout or a day in the future. Then the problem goes back to the AI
 * (in English, like the instructions).
 */
export function checkDraft(draft: AiDraft, { data, focus, today }: DraftContext): DraftCheck {
  const workouts = allWorkouts(data);
  let workout: Workout;
  let newWorkout: OwnWorkout | null = null;
  // With an open workout, the result is always for this workout.
  const known = focus ?? workouts.find((item) => item.id === draft.workoutId);
  if (known) {
    workout = known;
  } else if (draft.workoutId !== null) {
    return {
      kind: "problem",
      problem: `There is no workout with the id "${draft.workoutId}". Use an id from the list, or set workoutId to null and give newWorkout.`,
    };
  } else if (draft.newWorkout === null) {
    return { kind: "problem", problem: "Give a workoutId from the list or a newWorkout." };
  } else {
    const checked = checkNewWorkout(
      draft.newWorkout,
      workouts.map((item) => item.name),
    );
    if (typeof checked === "string") return { kind: "problem", problem: checked };
    newWorkout = checked;
    workout = fromOwn(checked);
  }

  if (!isValidDay(draft.date)) {
    return { kind: "problem", problem: `"${draft.date}" is not a day in the form YYYY-MM-DD.` };
  }
  if (draft.date > today) {
    return { kind: "problem", problem: `The day ${draft.date} is in the future.` };
  }
  const score = scoreOf(workout, draft.score);
  if (typeof score === "string") return { kind: "problem", problem: score };
  if (
    score.kind === "time" &&
    workout.scoreType === "time-or-reps" &&
    workout.timeCapMinutes !== null &&
    score.seconds > workout.timeCapMinutes * 60
  ) {
    return {
      kind: "problem",
      problem: `The time is longer than the time cap of ${String(workout.timeCapMinutes)} minutes. If the user did not finish, set capped to true and give the reps.`,
    };
  }
  // A built-in workout with a weight has a prescribed load. Without a mark, a scaled result could
  // count as the best result (no mark counts as Rx).
  if (
    draft.division === null &&
    workout.category !== "own" &&
    workout.exercises.some((exercise) => isWeighted(exercise))
  ) {
    return {
      kind: "problem",
      problem: `${workout.name} has a prescribed load: ${workout.lines.join(" / ")}. If the user gave the loads, compare them with the loads for men and set division. If not, ask the user if the result was Rx or Scaled.`,
    };
  }
  for (const load of draft.loads) {
    if (!isPositive(load.kg)) {
      return { kind: "problem", problem: "Each kg in loads must be more than 0." };
    }
    if (load.exercise !== null && !workout.exercises.includes(load.exercise)) {
      return {
        kind: "problem",
        problem: `${load.exercise} is not an exercise of ${workout.name}. Use one of these: ${workout.exercises.join(", ")}. Or use null for the whole workout.`,
      };
    }
  }

  return {
    kind: "ok",
    entry: {
      workout,
      newWorkout,
      result: {
        id: newId(),
        workoutId: workout.id,
        date: draft.date,
        division: draft.division,
        score,
        loads: workout.scoreType === "load" ? [] : draft.loads,
        notes: draft.notes.trim(),
        // The dialog adds the chat when the user saves the entry.
        aiChat: null,
      },
    },
  };
}
