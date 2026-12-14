import { Timer } from "lucide-react";
import { durationOf, formatRange } from "./durations.ts";
import type { Workout } from "./workouts.ts";

/** The text of the field: the fixed minutes of the workout, else its usual duration. */
function fieldOf(
  workout: Workout,
): { title: string; value: string; suggestedCap: number | null } | null {
  if (workout.timeCapMinutes !== null) {
    // An AMRAP is always as long as its minutes. Other workouts can end before the time cap.
    const isLength = workout.scoreType === "rounds-reps" || workout.scoreType === "reps";
    return {
      title: isLength ? "Dauer" : "Time Cap",
      value: `${String(workout.timeCapMinutes)} min`,
      suggestedCap: null,
    };
  }
  const duration = durationOf(workout);
  return duration && { title: "Dauer", value: formatRange(duration), suggestedCap: duration.cap };
}

/**
 * How long the workout takes: its time cap or its fixed length, else the usual duration with a
 * time cap as a suggestion. Nothing for an own workout without minutes.
 */
export function DurationInfo({ workout }: { workout: Workout }) {
  const field = fieldOf(workout);
  if (field === null) return null;
  return (
    <aside aria-label={field.title} className="flex flex-col gap-1">
      <p className="flex items-center gap-1.5 text-xs font-semibold tracking-widest text-muted-foreground uppercase">
        <Timer aria-hidden="true" className="size-3.5" />
        {field.title}
      </p>
      <p className="text-2xl font-bold tabular-nums">{field.value}</p>
      {field.suggestedCap !== null && (
        <p className="text-sm text-muted-foreground">
          Vorschlag für den Time Cap: {field.suggestedCap} min
        </p>
      )}
    </aside>
  );
}
