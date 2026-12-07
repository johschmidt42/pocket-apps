// The logic of "Mit KI ausfüllen" in the dialog "Eigenes Workout": the shape of the AI answer, the
// instructions for the AI and the workout that fills the form. The user saves the workout without a
// result. The dialog is in ai-workout-reader.tsx.
import { z } from "zod";
import type { AiUsage } from "@pocket-apps/core/ai";
import { aiWorkoutSchema, isTakenName, ownFromAi, type AiWorkout } from "./ai-entry.ts";
import type { OwnWorkout, UnitSystem } from "./schema.ts";

export const aiWorkoutAnswerSchema = z.object({
  status: z.enum(["workout", "no_workout"]),
  message: z
    .string()
    .nullable()
    .describe(
      "A short German note to the user. For no_workout: why. For workout: only if needed, for example which of several workouts you took, or an exercise that you left out. Else null.",
    ),
  workout: aiWorkoutSchema.nullable().describe("Only for workout. Else null."),
});

export type AiWorkoutAnswer = z.infer<typeof aiWorkoutAnswerSchema>;

/** The instructions for the AI. `units`: how the user thinks of a load without a unit. */
export function buildWorkoutInstructions(units: UnitSystem): string {
  return [
    "You read one workout from the text and the photos of the user, for example from the whiteboard of a CrossFit box.",
    "The user saves it as an own workout in a training log, without a result.",
    "",
    "Rules:",
    "- Take only what the input says. Never invent an exercise, an amount, a load or a time cap.",
    "- If the input shows more than one workout, take the main workout (not the warm-up or the",
    "  skill part), and say in the message which one you took.",
    "- Name: the title from the input, for example the title on the whiteboard. Only without a",
    "  title, make a short name from the format and the exercises.",
    "- Scoring: for time is time. For time with a time cap is time-or-reps with timeCapMinutes.",
    "  An AMRAP is rounds-reps with its length in timeCapMinutes. Max reps is reps. The heaviest",
    "  load (for example a 1RM) is load.",
    '- rounds: how often the parts repeat, for example 5 for "5 rounds for time".',
    "- Use only exercises from the schema. Take the nearest one. If no exercise fits, leave it out",
    "  and say it in the message.",
    "- Give all loads in kg. " +
      (units === "metric" ? "A load without a unit is in kg." : "A load without a unit is in lb.") +
      " Convert lb to the usual metric load: 95/65 lb = 43/29 kg, 135/95 lb = 61/43 kg,",
    "  a 50/35 lb dumbbell = 22.5/15 kg. Else 1 lb = 0.4536 kg, rounded to 0.5 kg.",
    '- A pair such as "43/29 kg" or "24/20 in" is for men/women: the first value goes into kg or',
    "  boxInches, the second into kgWomen or boxInchesWomen.",
    "- Box heights are in inches (Zoll), never in cm. If the input does not give one, use null.",
    "- Put other details of the workout into the notes, in German, for example rest or scaling.",
    '- If the input has no workout, give status "no_workout" and a short German message.',
  ].join("\n");
}

/** What the AI read: the form starts with `workout`. */
export type WorkoutRead = {
  workout: OwnWorkout;
  /** The name from the AI, if another workout has it already. Then the name field is empty. */
  takenName: string | null;
};

/**
 * The workout of the form from the answer of the AI. A name that another workout has already
 * would give two workouts with the same name: the name field stays empty, and the form tells it.
 */
export function workoutFromAnswer(workout: AiWorkout, takenNames: readonly string[]): WorkoutRead {
  const name = workout.name.trim();
  const taken = isTakenName(name, takenNames);
  return {
    workout: ownFromAi(workout, taken ? "" : name),
    takenName: taken ? name : null,
  };
}

/** What the AI read, its note to the user and the cost of the request. */
export type AiWorkoutRead = WorkoutRead & { message: string | null; usage: AiUsage };
