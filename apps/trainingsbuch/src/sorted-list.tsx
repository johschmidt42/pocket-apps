import { Button } from "@pocket-apps/ui/components/button";
import { DragHandle } from "@pocket-apps/ui/drag-handle";
import { useDragSort, type Direction, type DropPosition } from "@pocket-apps/ui/drag-sort";
import { X } from "lucide-react";
import { flushSync } from "react-dom";
import { LIST_LABELS, inListsOf, type List } from "./lists.ts";
import type { Logbook, Result } from "./schema.ts";
import type { TextDisplay } from "./units.ts";
import { WorkoutCard } from "./workout-card.tsx";
import type { Workout } from "./workouts.ts";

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
  /** The workout IDs of both lists: the cards show the marks of both. */
  lists: Pick<Logbook, List>;
  display: TextDisplay;
  onDrop: (draggedId: string, targetId: string, position: DropPosition) => void;
  onStep: (workoutId: string, direction: Direction) => void;
  onRemove: (workoutId: string) => void;
  onOpen: (workoutId: string) => void;
};

/**
 * One list of the user ("Als Nächstes" or "Favoriten") as workout cards in one column. At the
 * left of each card: a grip to change the order and a button to take the workout off the list.
 * Render `<SortHint />` once on the page.
 */
export function SortedList({
  list,
  workouts,
  results,
  lists,
  display,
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
    <section aria-labelledby={headingId} className="flex flex-col gap-4">
      <h2 id={headingId} tabIndex={-1} className="sr-only">
        {label}
      </h2>
      <p className="text-sm text-muted-foreground tabular-nums">
        {workouts.length === 1 ? "1 Workout" : `${String(workouts.length)} Workouts`}
        {list === "upNext" && " · Ein neues Ergebnis nimmt das Workout von der Liste."}
      </p>
      {workouts.length === 0 ? (
        <p className="rounded-2xl border border-dashed p-4 text-sm text-muted-foreground">
          {EMPTY_TEXTS[list]}
        </p>
      ) : (
        <ol aria-label={label} className="flex flex-col gap-3" {...sort.listProps()}>
          {workouts.map((workout, index) => {
            const id = rowId(workout.id);
            return (
              <li key={workout.id} {...sort.rowProps(id)} className={sort.rowClass(id)}>
                <div className="flex items-stretch gap-1">
                  <div className="flex w-8 shrink-0 flex-col items-center gap-1 py-2">
                    {list === "upNext" && (
                      <span
                        aria-hidden="true"
                        className="text-sm font-bold text-muted-foreground tabular-nums"
                      >
                        {index + 1}
                      </span>
                    )}
                    <DragHandle name={workout.name} {...sort.handleProps(id)} />
                    <Button
                      id={`remove-${id}`}
                      size="icon-sm"
                      variant="ghost"
                      className="mt-auto text-muted-foreground"
                      aria-label={`${workout.name} aus „${label}“ entfernen`}
                      onClick={() => {
                        remove(index, workout.id);
                      }}
                    >
                      <X />
                    </Button>
                  </div>
                  <div className="min-w-0 flex-1">
                    <WorkoutCard
                      workout={workout}
                      results={results.filter((result) => result.workoutId === workout.id)}
                      inLists={inListsOf(lists, workout.id)}
                      display={display}
                      onOpen={() => {
                        onOpen(workout.id);
                      }}
                    />
                  </div>
                </div>
              </li>
            );
          })}
        </ol>
      )}
    </section>
  );
}
