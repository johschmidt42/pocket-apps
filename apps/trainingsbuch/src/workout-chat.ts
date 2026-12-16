// The logic of "Frag die KI": the shape of the answer, the instructions for the AI, the context
// of the workout and the first questions. The dialog is in workout-chat-dialog.tsx.
import { z } from "zod";
import { durationOf, formatRange } from "./durations.ts";
import { EXERCISE_NAMES } from "./exercises.ts";
import type { WorkoutLink } from "./links.ts";
import { formatLoads } from "./loads.ts";
import type { Result } from "./schema.ts";
import { DIVISION_LABELS, formatScore } from "./score.ts";
import { showLine, type TextDisplay } from "./units.ts";
import { formatLabel, type Workout } from "./workouts.ts";

export const chatAnswerSchema = z.object({
  answer: z.string().describe("The answer for the user, in German, as plain text."),
  followUps: z
    .array(z.string())
    .describe(
      "Two or three short questions in German that the user may want to ask next, as the user would write them. Can be empty.",
    ),
  pageNotes: z
    .string()
    .nullable()
    .describe(
      "Only if you read the page in this answer: the facts of the page that can help later, in English, at most 100 words. Else null.",
    ),
});

export type ChatAnswer = z.infer<typeof chatAnswerSchema>;

/** Only the newest results go to the AI: they show the level of the user. */
export const MAX_RESULTS = 10;

/**
 * The instructions for the AI. They stay the same in all rounds of a chat (cache of the provider).
 * `canReadPage`: the AI can read the page of the workout (only Claude, only crossfit.com).
 */
export function chatInstructions(canReadPage: boolean): string {
  return [
    "You are a friendly, experienced CrossFit coach in the training log app of the user.",
    "The user asks about one workout. The first message has the workout, the results of the",
    "user for it and the question.",
    "",
    "Rules:",
    "- Answer in German, with du. Be short: at most about 120 words, unless the user asks for",
    '  more. Plain text without Markdown: no **, no #. For a list, start each line with "– ".',
    "- Answer for this user: use their results and their loads. Give concrete numbers, for",
    "  example sets, splits, a target time or a load in the unit of the user.",
    "- For loads, use the values for the sex that the first message gives.",
    ...(canReadPage
      ? [
          "- You can read the official page of the workout with web_fetch. Read it only when the",
          "  question needs facts from it, for example the story of the hero, the official",
          "  scaling or the intended stimulus. For pacing and technique, your knowledge is",
          "  enough. If an earlier answer has pageNotes, use them and do not read the page again.",
          "  If the page cannot be read, answer from your knowledge and say so in one sentence.",
        ]
      : ["- You cannot read web pages. Answer from your knowledge."]),
    "- Say clearly when you are not sure. Never invent facts about a hero or official numbers.",
    "- If the user has pain or an injury, do not diagnose. Tell the user to see a doctor or a",
    "  physiotherapist, and suggest only a safe, easy option.",
    "- If a question is not about training, answer in one sentence and lead back to the workout.",
    "- followUps: questions that fit the next step. Not a question that you already answered.",
  ].join("\n");
}

export type ChatContextInput = {
  workout: Workout;
  /** The results of this workout, newest first. */
  results: readonly Result[];
  display: TextDisplay;
  /** The page that the AI can read, or `null`. */
  page: WorkoutLink | null;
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
export function chatContext({ workout, results, display, page, today }: ChatContextInput): string {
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
    ...(page ? [`Official page: ${page.url}`] : []),
    "",
    newest.length === 0
      ? "The user has no result for this workout yet."
      : `Results of the user, newest first (${String(results.length)} in all):`,
    ...newest.map(resultLine),
  ].join("\n");
}

/** The first message to the AI: the context and the question. Later messages are only the question. */
export function firstMessage(context: string, question: string): string {
  return `${context}\n\nQuestion of the user: ${question}`;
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
