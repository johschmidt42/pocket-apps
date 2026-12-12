import { Button } from "@pocket-apps/ui/components/button";
import { DragHandle } from "@pocket-apps/ui/drag-handle";
import { useDragSort, type Direction, type DropPosition } from "@pocket-apps/ui/drag-sort";
import { Trophy, X } from "lucide-react";
import { flushSync } from "react-dom";
import { LIST_LABELS, type List } from "./lists.ts";
import type { Result } from "./schema.ts";
import { bestResult, formatScore } from "./score.ts";
import { CATEGORY_COLORS, CATEGORY_LABELS, formatLabel, type Workout } from "./workouts.ts";

/** Texts for an empty list. */
const EMPTY_TEXTS: Record<List, string> = {
  upNext: "Noch nichts geplant. Öffne ein Workout und tippe auf „Als Nächstes“.",
  favorites: "Noch keine Favoriten. Öffne ein Workout und tippe auf „Favorit“.",
};

export type SortedListProps = {
  list: List;
  /** The workouts of the list, in its order. */
  workouts: readonly Workout[];
  results: readonly Result[];
  onDrop: (draggedId: string, targetId: string, position: DropPosition) => void;
  onStep: (workoutId: string, direction: Direction) => void;
  onRemove: (workoutId: string) => void;
  onOpen: (workoutId: string) => void;
};

/**
 * One list of the user ("Als Nächstes" or "Favoriten"), with a grip at each row to change the
 * order and a button to take a workout off the list. Render `<SortHint />` once on the page.
 */
export function SortedList({
  list,
  workouts,
  results,
  onDrop,
  onStep,
  onRemove,
  onOpen,
}: SortedListProps) {
  // The same workout can be in both lists. A prefix makes the IDs of the rows unique on the page.
  const prefix = `${list}-`;
  const rowId = (workoutId: string) => `${prefix}${workoutId}`;
  const workoutIdOf = (id: string) => id.slice(prefix.length);
  const sort = useDragSort({
    onDrop: (draggedId, targetId, position) => {
      onDrop(workoutIdOf(draggedId), workoutIdOf(targetId), position);
    },
    onStep: (id, direction) => {
      onStep(workoutIdOf(id), direction);
    },
  });
  const label = LIST_LABELS[list];
  const headingId = `${list}-heading`;

  function remove(index: number, workoutId: string) {
    const neighbor = workouts[index + 1] ?? workouts[index - 1];
    flushSync(() => {
      onRemove(workoutId);
    });
    // The focus must not get lost: it goes to the next row, or to the heading.
    document.getElementById(neighbor ? `remove-${rowId(neighbor.id)}` : headingId)?.focus();
  }

  return (
    <section aria-labelledby={headingId} className="flex flex-col gap-3">
      <div className="flex items-baseline justify-between gap-2">
        <h3
          id={headingId}
          tabIndex={-1}
          className="text-sm font-bold tracking-widest text-muted-foreground uppercase outline-none"
        >
          {label}
        </h3>
        <span className="text-sm text-muted-foreground tabular-nums">
          {workouts.length === 1 ? "1 Workout" : `${String(workouts.length)} Workouts`}
        </span>
      </div>
      {workouts.length === 0 ? (
        <p className="rounded-2xl border border-dashed p-4 text-sm text-muted-foreground">
          {EMPTY_TEXTS[list]}
        </p>
      ) : (
        <ol aria-label={label} className="flex flex-col gap-2" {...sort.listProps()}>
          {workouts.map((workout, index) => {
            const id = rowId(workout.id);
            const best = bestResult(results.filter((result) => result.workoutId === workout.id));
            const colors = CATEGORY_COLORS[workout.category];
            return (
              <li key={workout.id} {...sort.rowProps(id)} className={sort.rowClass(id)}>
                <div className="flex items-center gap-1 overflow-hidden rounded-xl border bg-card pr-1">
                  <span aria-hidden="true" className={`w-1.5 self-stretch ${colors.bg}`} />
                  <DragHandle name={workout.name} {...sort.handleProps(id)} />
                  {list === "upNext" && (
                    <span
                      aria-hidden="true"
                      className="w-5 shrink-0 text-center text-sm font-bold text-muted-foreground tabular-nums"
                    >
                      {index + 1}
                    </span>
                  )}
                  <button
                    type="button"
                    aria-labelledby={`${id}-name`}
                    aria-describedby={`${id}-info`}
                    className="flex min-w-0 flex-1 flex-col items-start gap-0.5 rounded-md px-1 py-3 text-left focus-visible:ring-[3px] focus-visible:ring-ring/50 focus-visible:outline-none"
                    onClick={() => {
                      onOpen(workout.id);
                    }}
                  >
                    <span
                      id={`${id}-info`}
                      className="text-xs font-semibold tracking-wider text-muted-foreground uppercase"
                    >
                      {CATEGORY_LABELS[workout.category]} · {formatLabel(workout)}
                    </span>
                    <span
                      id={`${id}-name`}
                      className="text-lg leading-tight font-black tracking-tight break-words uppercase"
                    >
                      {workout.name}
                    </span>
                    {best && (
                      <span className="flex items-center gap-1 text-sm">
                        <Trophy aria-hidden="true" className={`size-3.5 ${colors.text}`} />
                        <span className="sr-only">Bestwert:</span>
                        <span className="font-bold tabular-nums">{formatScore(best.score)}</span>
                      </span>
                    )}
                  </button>
                  <Button
                    id={`remove-${id}`}
                    size="icon-sm"
                    variant="ghost"
                    aria-label={`${workout.name} aus „${label}“ entfernen`}
                    onClick={() => {
                      remove(index, workout.id);
                    }}
                  >
                    <X />
                  </Button>
                </div>
              </li>
            );
          })}
        </ol>
      )}
    </section>
  );
}
