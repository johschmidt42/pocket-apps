import { SortHint } from "@pocket-apps/ui/sort-hint";
import { LISTS, moveInList, stepInList, toggleInList, workoutsOf } from "./lists.ts";
import { useDataFile } from "./schema.ts";
import { SortedList } from "./sorted-list.tsx";
import { allWorkouts } from "./workouts.ts";

export type ListsViewProps = {
  onOpen: (workoutId: string) => void;
};

/** The tab "Listen": the workouts to do next and the favorites. Only inside `DataFileProvider`. */
export function ListsView({ onOpen }: ListsViewProps) {
  const { data, update } = useDataFile();
  const workouts = allWorkouts(data);
  return (
    <div className="flex flex-col gap-8">
      <SortHint />
      {LISTS.map((list) => (
        <SortedList
          key={list}
          list={list}
          workouts={workoutsOf(data, list, workouts)}
          results={data.results}
          onDrop={(draggedId, targetId, position) => {
            update((current) => moveInList(current, list, draggedId, targetId, position));
          }}
          onStep={(workoutId, direction) => {
            update((current) => stepInList(current, list, workoutId, direction));
          }}
          onRemove={(workoutId) => {
            update((current) => toggleInList(current, list, workoutId));
          }}
          onOpen={onOpen}
        />
      ))}
      <p className="text-sm text-muted-foreground">
        Trägst du ein Ergebnis ein, nimmt die App das Workout von „Als Nächstes“.
      </p>
    </div>
  );
}
