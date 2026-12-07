import { Button } from "@pocket-apps/ui/components/button";
import { Label } from "@pocket-apps/ui/components/label";
import { Textarea } from "@pocket-apps/ui/components/textarea";
import { DragHandle } from "@pocket-apps/ui/drag-handle";
import { moveById, moveTo, useDragSort } from "@pocket-apps/ui/drag-sort";
import { cn } from "@pocket-apps/ui/lib/utils";
import { SortHint } from "@pocket-apps/ui/sort-hint";
import { Plus, X } from "lucide-react";
import { flushSync } from "react-dom";
import { addStep, removeStep, setStepText, type StepChange } from "./draft-steps.ts";
import type { Step } from "./schema.ts";

export type StepsEditorProps = {
  steps: readonly Step[];
  onChange: (steps: Step[]) => void;
};

function inputId(stepId: string): string {
  return `step-${stepId}`;
}

/**
 * The steps in the form: one field per step, with its number in front, as on the recipe page.
 * Enter adds the next step. Backspace in an empty step removes it. The grip at the left moves a
 * step: drag it with the mouse or a finger, or use the arrow keys on it.
 */
export function StepsEditor({ steps, onChange }: StepsEditorProps) {
  // Drag and drop with the grip at the left of each step, or the arrow keys on the grip.
  const sort = useDragSort({
    onDrop: (draggedId, targetId, position) => {
      onChange(moveTo(steps, draggedId, targetId, position));
    },
    onStep: (id, direction) => {
      onChange(moveById(steps, id, direction));
    },
  });

  /** Changes the steps, then puts the focus into a step: its field must exist first. */
  function apply(change: StepChange) {
    flushSync(() => {
      onChange(change.steps);
    });
    document.getElementById(inputId(change.focusId))?.focus();
  }

  return (
    <div role="group" aria-labelledby="steps-title" className="flex flex-col gap-2">
      <span id="steps-title" className="text-sm leading-none font-medium">
        Zubereitung
      </span>
      <SortHint />
      <ol className="flex flex-col gap-2" {...sort.listProps()}>
        {steps.map((step, index) => {
          const name = `Schritt ${String(index + 1)}`;
          return (
            <li
              key={step.id}
              {...sort.rowProps(step.id)}
              className={cn("flex items-start gap-2", sort.rowClass(step.id))}
            >
              {/* With one step, there is nothing to sort. */}
              {steps.length > 1 && (
                <span className="mt-2 flex">
                  <DragHandle small name={name} {...sort.handleProps(step.id)} />
                </span>
              )}
              <span
                aria-hidden="true"
                className="mt-2 flex size-7 shrink-0 items-center justify-center rounded-full bg-primary text-sm font-bold text-primary-foreground tabular-nums"
              >
                {index + 1}
              </span>
              <Label htmlFor={inputId(step.id)} className="sr-only">
                {name}
              </Label>
              <Textarea
                id={inputId(step.id)}
                rows={1}
                className="min-h-11 py-2.5"
                value={step.text}
                placeholder={index === 0 ? "z. B. Zwiebeln würfeln." : "Nächster Schritt"}
                onChange={(event) => {
                  apply(setStepText(steps, step.id, event.target.value));
                }}
                onKeyDown={(event) => {
                  if (event.nativeEvent.isComposing) return;
                  if (event.key === "Enter" && !event.shiftKey) {
                    event.preventDefault();
                    apply(addStep(steps, step.id));
                  } else if (event.key === "Backspace" && step.text === "" && steps.length > 1) {
                    event.preventDefault();
                    apply(removeStep(steps, step.id));
                  }
                }}
              />
              <Button
                type="button"
                variant="ghost"
                size="icon-sm"
                className="mt-1.5"
                aria-label={`${name} löschen`}
                onClick={() => {
                  apply(removeStep(steps, step.id));
                }}
              >
                <X />
              </Button>
            </li>
          );
        })}
      </ol>
      <Button
        type="button"
        variant="outline"
        size="sm"
        className="self-start pointer-coarse:h-9"
        onClick={() => {
          apply(addStep(steps, null));
        }}
      >
        <Plus data-icon="inline-start" />
        Schritt hinzufügen
      </Button>
    </div>
  );
}
