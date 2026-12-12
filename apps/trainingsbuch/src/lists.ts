// The two lists of the user: the favorites and the workouts to do next. Each list holds
// workout IDs in the order of the user.
import { moveById, moveTo, type Direction, type DropPosition } from "@pocket-apps/ui/drag-sort";
import type { Logbook } from "./schema.ts";
import type { Workout } from "./workouts.ts";

export const LISTS = ["upNext", "favorites"] as const;
export type List = (typeof LISTS)[number];

export const LIST_LABELS: Record<List, string> = {
  upNext: "Als Nächstes",
  favorites: "Favoriten",
};

/** For each list: is the workout in it? */
export function inListsOf(lists: Pick<Logbook, List>, workoutId: string): Record<List, boolean> {
  return {
    upNext: lists.upNext.includes(workoutId),
    favorites: lists.favorites.includes(workoutId),
  };
}

/** Adds the workout at the end of the list, or removes it if it is in the list. */
export function toggleInList(data: Logbook, list: List, workoutId: string): Logbook {
  const ids = data[list];
  return {
    ...data,
    [list]: ids.includes(workoutId) ? ids.filter((id) => id !== workoutId) : [...ids, workoutId],
  };
}

/** The drag helpers move items with an `id`. */
function asItems(ids: readonly string[]): { id: string }[] {
  return ids.map((id) => ({ id }));
}

/** Moves a workout of the list before or after another workout of the list. */
export function moveInList(
  data: Logbook,
  list: List,
  draggedId: string,
  targetId: string,
  position: DropPosition,
): Logbook {
  const moved = moveTo(asItems(data[list]), draggedId, targetId, position);
  return { ...data, [list]: moved.map((item) => item.id) };
}

/** Moves a workout of the list one step up (-1) or down (1). */
export function stepInList(
  data: Logbook,
  list: List,
  workoutId: string,
  direction: Direction,
): Logbook {
  const moved = moveById(asItems(data[list]), workoutId, direction);
  return { ...data, [list]: moved.map((item) => item.id) };
}

/** The workouts of a list, in its order. An ID without a workout is left out. */
export function workoutsOf(data: Logbook, list: List, workouts: readonly Workout[]): Workout[] {
  const byId = new Map(workouts.map((workout) => [workout.id, workout]));
  return data[list].flatMap((id) => byId.get(id) ?? []);
}
