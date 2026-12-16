import { AiChatDialog, type AskAi } from "@pocket-apps/core/ai";
import { isoDay } from "./dates.ts";
import { workoutLink } from "./links.ts";
import type { Result } from "./schema.ts";
import type { TextDisplay } from "./units.ts";
import { chatContext, PAGE_READ_FOR, starterQuestions, WORKOUT_ROLE } from "./workout-chat.ts";
import type { Workout } from "./workouts.ts";

export type WorkoutChatDialogProps = {
  open: boolean;
  /** The workout of the chat. It stays after "close", so that the content stays while it fades out. */
  workout: Workout | null;
  /** The results of this workout, newest first. */
  results: readonly Result[];
  display: TextDisplay;
  /** Only for tests: a fake for the requests to the AI. */
  ask?: AskAi | undefined;
  onClose: () => void;
};

/**
 * "Frag die KI": a chat about one workout, for example about a strategy or scaling. The AI
 * knows the workout and the results of the user. The chat is not saved.
 */
export function WorkoutChatDialog({
  open,
  workout,
  results,
  display,
  ask,
  onClose,
}: WorkoutChatDialogProps) {
  if (!workout) return null;
  const link = workoutLink(workout);
  return (
    <AiChatDialog
      open={open}
      onClose={onClose}
      ask={ask}
      title="Frag die KI"
      description={`${workout.name}: Frag nach Strategie, Skalierung oder deinem Ziel. Die KI kennt das Workout und deine Ergebnisse.`}
      feature="beantwortet deine Fragen zum Workout"
      instructions={WORKOUT_ROLE}
      context={chatContext({ workout, results, display, today: isoDay(new Date()) })}
      suggestions={starterQuestions(workout, results.length > 0)}
      placeholder="z. B. Wie teile ich die Pull-ups auf?"
      data={`deine Fragen, das Workout „${workout.name}“, deine Ergebnisse dabei mit Notizen, das Datum von heute, kg oder lb, Männer oder Frauen`}
      // Only the pages of crossfit.com have the text without JavaScript. See "A link to the page
      // of each workout" in docs/decisions.md.
      page={link?.site === "crossfit.com" ? { ...link, readFor: PAGE_READ_FOR } : null}
    />
  );
}
