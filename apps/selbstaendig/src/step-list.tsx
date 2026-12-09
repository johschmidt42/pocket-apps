import { Button } from "@pocket-apps/ui/components/button";
import { cn } from "@pocket-apps/ui/lib/utils";
import { Pencil } from "lucide-react";
import { STEP_LABELS, stepsNewestFirst } from "./applications.ts";
import { DocumentList } from "./document-list.tsx";
import { MetaLine } from "./meta-line.tsx";
import { ABOVE_ROW_CLASS, ROW_BUTTON_CLASS } from "./row-button.ts";
import type { Application } from "./schema.ts";
import { formatDay } from "./values.ts";

type StepListProps = {
  application: Application;
  /** True while the user changes the application. Then each step has the button to change it. */
  editing: boolean;
  onEditStep: (stepId: string) => void;
};

/**
 * The steps of an application as a time line, the newest first: what happened, the day, the note
 * and the documents that the other side got. The first step in the list is the status: its dot is
 * filled. Use it only inside `DataFileProvider`.
 */
export function StepList({ application, editing, onEditStep }: StepListProps) {
  return (
    <ol
      aria-label={`Verlauf: ${application.title}`}
      className="ml-1.5 flex flex-col gap-4 border-l pl-4"
    >
      {stepsNewestFirst(application).map((step, index) => {
        const name = `${STEP_LABELS[step.kind]} am ${formatDay(step.day)}`;
        return (
          <li
            key={step.id}
            // One dot of the time line for each step.
            className={cn(
              "relative flex flex-col gap-0.5 before:absolute before:top-1.5 before:-left-[21px] before:size-2.5 before:rounded-full before:border-2",
              index === 0
                ? "before:border-primary before:bg-primary"
                : "before:border-muted-foreground/60 before:bg-card",
            )}
          >
            <div className="flex items-start gap-2">
              <p className="flex min-w-0 flex-1 flex-wrap items-baseline gap-x-2">
                <span className="text-base font-medium">{STEP_LABELS[step.kind]}</span>
                <span className="text-[0.8125rem] text-muted-foreground tabular-nums">
                  {formatDay(step.day)}
                </span>
              </p>
              {editing && (
                <Button
                  size="icon-xs"
                  variant="outline"
                  className={cn("pointer-coarse:size-8", ROW_BUTTON_CLASS)}
                  aria-label={`Schritt ${name} bearbeiten`}
                  title="Schritt bearbeiten"
                  onClick={() => {
                    onEditStep(step.id);
                  }}
                >
                  <Pencil />
                </Button>
              )}
            </div>
            <MetaLine time="" note={step.note} />
            {/* No button to add a document here: the dialog of the step adds it. */}
            <div className={ABOVE_ROW_CLASS}>
              <DocumentList
                ownerId={step.id}
                ownerTitle={name}
                editing={editing}
                inset
                add="never"
              />
            </div>
          </li>
        );
      })}
    </ol>
  );
}
