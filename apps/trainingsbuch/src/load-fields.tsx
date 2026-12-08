import { Button } from "@pocket-apps/ui/components/button";
import { Input } from "@pocket-apps/ui/components/input";
import { Label } from "@pocket-apps/ui/components/label";
import { NativeSelect, NativeSelectOption } from "@pocket-apps/ui/components/native-select";
import { Plus, X } from "lucide-react";
import { EXERCISE_NAMES, type ExerciseId } from "./exercises.ts";
import {
  exerciseChoice,
  LOAD_PROBLEM_TEXTS,
  loadProblem,
  newLoadDraft,
  NO_EXERCISE,
  type LoadDraft,
} from "./loads.ts";

export type LoadFieldsProps = {
  /** The exercises of the workout: the choices for each weight. */
  exercises: readonly ExerciseId[];
  drafts: readonly LoadDraft[];
  showErrors: boolean;
  onChange: (drafts: LoadDraft[]) => void;
};

/** The weights of a result: per row a weight in kg and the exercise of the workout. */
export function LoadFields({ exercises, drafts, showErrors, onChange }: LoadFieldsProps) {
  const problems = drafts.map(loadProblem);
  const firstProblem = problems.find((problem) => problem !== null) ?? null;

  function change(id: string, patch: Partial<LoadDraft>) {
    onChange(drafts.map((draft) => (draft.id === id ? { ...draft, ...patch } : draft)));
  }

  return (
    <fieldset className="flex flex-col gap-2">
      <legend className="mb-2 text-sm font-medium">Gewichte (optional)</legend>
      {drafts.map((draft, index) => {
        const problem = showErrors ? problems[index] : null;
        // A weight of an exercise that the workout no longer has stays a choice.
        const choices =
          draft.exercise === "" ||
          draft.exercise === NO_EXERCISE ||
          exercises.includes(draft.exercise)
            ? exercises
            : [...exercises, draft.exercise];
        const rowNumber = String(index + 1);
        return (
          // On a phone, the exercise has its own line below the weight: its names are long.
          <div
            key={draft.id}
            className="grid grid-cols-[minmax(0,1fr)_auto] items-end gap-2 rounded-xl border p-2 sm:grid-cols-[6rem_minmax(0,1fr)_auto] sm:border-0 sm:p-0"
          >
            <div className="col-start-1 row-start-1 flex flex-col gap-1">
              <Label htmlFor={`load-${draft.id}-kg`} className="text-xs text-muted-foreground">
                Gewicht in kg<span className="sr-only"> {rowNumber}</span>
              </Label>
              <Input
                id={`load-${draft.id}-kg`}
                inputMode="decimal"
                value={draft.kg}
                placeholder="z. B. 42,5"
                aria-invalid={problem === "kg"}
                onChange={(event) => {
                  change(draft.id, { kg: event.target.value });
                }}
              />
            </div>
            <div className="col-span-2 col-start-1 row-start-2 flex min-w-0 flex-col gap-1 sm:col-span-1 sm:col-start-2 sm:row-start-1">
              <Label
                htmlFor={`load-${draft.id}-exercise`}
                className="text-xs text-muted-foreground"
              >
                Übung<span className="sr-only"> {rowNumber}</span>
              </Label>
              <NativeSelect
                id={`load-${draft.id}-exercise`}
                className="w-full"
                value={draft.exercise}
                aria-invalid={problem === "exercise"}
                onChange={(event) => {
                  change(draft.id, { exercise: exerciseChoice(event.target.value) });
                }}
              >
                <NativeSelectOption value="" disabled>
                  Übung wählen …
                </NativeSelectOption>
                {choices.map((exercise) => (
                  <NativeSelectOption key={exercise} value={exercise}>
                    {EXERCISE_NAMES[exercise]}
                  </NativeSelectOption>
                ))}
                <NativeSelectOption value={NO_EXERCISE}>
                  Ohne Übung (z. B. Weste)
                </NativeSelectOption>
              </NativeSelect>
            </div>
            <Button
              type="button"
              size="icon"
              variant="ghost"
              className="col-start-2 row-start-1 sm:col-start-3"
              aria-label={`Gewicht ${rowNumber} entfernen`}
              onClick={() => {
                onChange(drafts.filter((item) => item.id !== draft.id));
              }}
            >
              <X />
            </Button>
          </div>
        );
      })}
      <Button
        type="button"
        variant="outline"
        size="sm"
        className="self-start"
        onClick={() => {
          onChange([...drafts, newLoadDraft(exercises, drafts)]);
        }}
      >
        <Plus data-icon="inline-start" />
        Gewicht hinzufügen
      </Button>
      {showErrors && firstProblem !== null && (
        <p className="text-sm text-destructive">{LOAD_PROBLEM_TEXTS[firstProblem]}</p>
      )}
    </fieldset>
  );
}
