import { AiUsageSummary } from "@pocket-apps/core/ai";
import { Alert, AlertDescription, AlertTitle } from "@pocket-apps/ui/components/alert";
import { Sparkles } from "lucide-react";
import type { AiWorkoutRead } from "./ai-workout.ts";

/** Above the form of a workout that the AI read: its note, check it, and the cost. */
export function AiWorkoutNotice({ read }: { read: AiWorkoutRead }) {
  return (
    <Alert>
      <Sparkles aria-hidden="true" />
      <AlertTitle>Von der KI gelesen</AlertTitle>
      <AlertDescription className="flex flex-col gap-2 text-pretty [&_p:not(:last-child)]:mb-0">
        {read.message !== null && <p>{read.message}</p>}
        {read.takenName !== null && (
          <p>
            Ein Workout „{read.takenName}“ gibt es schon. Gib einen anderen Namen ein, oder lass das
            Feld leer.
          </p>
        )}
        <p>Prüfe alles, vor allem Gewichte und Wiederholungen. Dann speichere.</p>
        <AiUsageSummary usage={read.usage} label="Diese Anfrage" />
      </AlertDescription>
    </Alert>
  );
}
