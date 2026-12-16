// The logic of "Frag die KI": the role of the AI, the context of the workout and the first
// questions. The dialog is in workout-chat-dialog.tsx, the chat is `AiChatDialog` of core.
import { durationOf, formatRange } from "./durations.ts";
import { EXERCISE_NAMES } from "./exercises.ts";
import { formatLoads } from "./loads.ts";
import type { Result } from "./schema.ts";
import { DIVISION_LABELS, formatScore } from "./score.ts";
import { showLine, type TextDisplay } from "./units.ts";
import { formatLabel, type Workout } from "./workouts.ts";

/** Only the newest results go to the AI: they show the level of the user. */
export const MAX_RESULTS = 10;

/** Who the AI is in "Frag die KI", and the rules of the topic. The chat adds the rules of the answer. */
export const WORKOUT_ROLE = [
  "You are a friendly, experienced CrossFit coach in the training log app of the user.",
  "The user asks about one workout. The first message has the workout, the results of the",
  "user for it and the question.",
  "",
  "Rules of the topic:",
  "- Answer for this user: use their results and their loads. Give concrete numbers, for",
  "  example sets, splits, a target time or a load in the unit of the user.",
  "- For loads, use the values for the sex that the first message gives.",
  "- For pacing and technique, your knowledge is enough.",
  "- Never invent facts about a hero or official numbers.",
  "- If the user has pain or an injury, do not diagnose. Tell the user to see a doctor or a",
  "  physiotherapist, and suggest only a safe, easy option.",
].join("\n");

/** Why the AI reads the page of a workout (`AiChatPage.readFor`). */
export const PAGE_READ_FOR =
  "for example the story of the hero, the official scaling or the intended stimulus";

export type ChatContextInput = {
  workout: Workout;
  /** The results of this workout, newest first. */
  results: readonly Result[];
  display: TextDisplay;
  /** The day of today: YYYY-MM-DD. */
  today: string;
};

function resultLine(result: Result): string {
  return [
    result.date,
    formatScore(result.score),
    result.division === null ? null : DIVISION_LABELS[result.division],
    result.loads.length > 0 ? formatLoads(result.loads) : null,
    result.notes.trim() === "" ? null : `notes: ${result.notes.trim()}`,
  ]
    .filter((part) => part !== null)
    .join(" · ");
}

/** The workout and the results of the user, at the start of the first message. */
export function chatContext({ workout, results, display, today }: ChatContextInput): string {
  const duration = durationOf(workout);
  const newest = results.slice(0, MAX_RESULTS);
  // The lines of an own workout are in kg (as on the detail page).
  const lineDisplay: TextDisplay =
    workout.category === "own" ? { ...display, units: "metric" } : display;
  return [
    `Today is ${today}.`,
    `The user thinks in ${display.units === "metric" ? "kg" : "lb"} and does the loads for ${display.loadsFor}.`,
    "",
    `Workout: ${workout.name} (${workout.category === "own" ? "own workout of the user" : workout.category}) · ${formatLabel(workout)}`,
    ...workout.lines.map((line) => showLine(line, lineDisplay)),
    ...(workout.notes ?? []),
    `Exercises: ${workout.exercises.map((id) => EXERCISE_NAMES[id]).join(", ")}`,
    ...(duration ? [`Usual duration: ${formatRange(duration)}`] : []),
    "",
    newest.length === 0
      ? "The user has no result for this workout yet."
      : `Results of the user, newest first (${String(results.length)} in all):`,
    ...newest.map(resultLine),
  ].join("\n");
}

const GOAL_QUESTIONS: Record<Workout["scoreType"], string> = {
  time: "Was ist eine gute Zeit für mich?",
  "time-or-reps": "Was ist eine gute Zeit für mich?",
  "rounds-reps": "Wie viele Runden sind gut für mich?",
  reps: "Wie viele Wiederholungen sind gut für mich?",
  load: "Welches Gewicht ist gut für mich?",
};

/** Questions that the user can tap before the first message. */
export function starterQuestions(workout: Workout, hasResults: boolean): string[] {
  return [
    "Wie gehe ich das Workout am besten an?",
    "Wie kann ich es skalieren?",
    hasResults ? "Wie kann ich mich verbessern?" : GOAL_QUESTIONS[workout.scoreType],
    ...(workout.category === "hero" ? ["Wem ist das Workout gewidmet?"] : []),
  ];
}
