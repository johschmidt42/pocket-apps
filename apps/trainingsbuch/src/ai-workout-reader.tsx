import { AiGate, aiMessage, AiReadForm, type AskAi } from "@pocket-apps/core/ai";
import { Button } from "@pocket-apps/ui/components/button";
import { DialogDescription, DialogHeader, DialogTitle } from "@pocket-apps/ui/components/dialog";
import { ArrowLeft } from "lucide-react";
import {
  aiWorkoutAnswerSchema,
  buildWorkoutInstructions,
  workoutFromAnswer,
  type AiWorkoutRead,
} from "./ai-workout.ts";
import { useDataFile } from "./schema.ts";

export type AiWorkoutReaderProps = {
  /** The names of all workouts. */
  takenNames: readonly string[];
  /** Only for tests: a fake for the requests to the AI. */
  ask?: AskAi | undefined;
  onRead: (read: AiWorkoutRead) => void;
  /** Back to the empty form. */
  onBack: () => void;
};

/** A whiteboard has one workout. A second photo helps when it does not fit on one. */
const MAX_PHOTOS = 2;

/**
 * "Mit KI ausfüllen" in the dialog "Eigenes Workout": the AI reads a workout from a text or a photo
 * of the whiteboard. The form of the dialog then shows it. The user checks it there and saves it.
 */
export function AiWorkoutReader({ takenNames, ask, onRead, onBack }: AiWorkoutReaderProps) {
  const { data } = useDataFile();

  return (
    <div className="flex flex-col gap-4">
      <DialogHeader>
        <DialogTitle>Workout mit KI ausfüllen</DialogTitle>
        <DialogDescription>
          Schreib das Workout auf, oder schick ein Foto vom Whiteboard. Du prüfst es im Formular,
          bevor die App es speichert.
        </DialogDescription>
      </DialogHeader>
      <AiGate ask={ask} feature="liest Workouts aus Text oder Foto">
        {(ai) => (
          <AiReadForm
            provider={ai.provider}
            textLabel="Das Workout"
            placeholder="z. B. 5 Runden: 400 m Laufen, 15 Overhead Squats 43/29 kg"
            photoText="Hier ist ein Foto des Workouts."
            maxPhotos={MAX_PHOTOS}
            data="dein Text, deine Fotos und kg oder lb"
            readingText="Die KI liest das Workout …"
            submitLabel="Workout lesen"
            read={async (message, signal) => {
              const result = await ai.ask({
                instructions: buildWorkoutInstructions(data.units),
                messages: [message],
                schema: aiWorkoutAnswerSchema,
                signal,
              });
              if (result.kind === "canceled") return null;
              if (result.kind !== "ok") return aiMessage(result);
              const answer = result.data;
              if (answer.status === "no_workout" || answer.workout === null) {
                return answer.message ?? "Die KI hat in deiner Eingabe kein Workout gefunden.";
              }
              onRead({
                ...workoutFromAnswer(answer.workout, takenNames),
                message: answer.message,
                usage: result.usage,
              });
              return null;
            }}
          />
        )}
      </AiGate>
      <Button type="button" variant="ghost" size="sm" className="self-start" onClick={onBack}>
        <ArrowLeft data-icon="inline-start" />
        Ohne KI ausfüllen
      </Button>
    </div>
  );
}
