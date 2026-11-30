// The list of all exercises with an animation, in the groups of the exercise filter.
import { EXERCISE_GROUPS } from "./exercise-filter.ts";
import { EXERCISE_NAMES, type ExerciseId } from "./exercises.ts";
import { allVariantsOf, type ExerciseVariants } from "./figures/exercise-motions.ts";

/** One exercise in the list: its name and all its forms. */
export type AnimatedExercise = { id: ExerciseId; name: string; variants: ExerciseVariants };

export type AnimatedGroup = { key: string; title: string; exercises: AnimatedExercise[] };

/** How many exercises the groups hold. */
export const countOf = (groups: readonly AnimatedGroup[]) =>
  groups.reduce((sum, group) => sum + group.exercises.length, 0);

/** All exercises with an animation, by group. */
const ALL_GROUPS: readonly AnimatedGroup[] = EXERCISE_GROUPS.map((group) => ({
  key: group.key,
  title: group.title,
  exercises: group.exercises
    .flatMap((id) => {
      const variants = allVariantsOf(id);
      return variants ? [{ id, name: EXERCISE_NAMES[id], variants }] : [];
    })
    .sort((a, b) => a.name.localeCompare(b.name, "de")),
}));

/** How many exercises have an animation. */
export const ANIMATED_COUNT = countOf(ALL_GROUPS);

const lower = (text: string) => text.toLocaleLowerCase("de");

/** True if the search text is in the name or in the name of a form ("Butterfly"). */
function matches(exercise: AnimatedExercise, text: string): boolean {
  return [exercise.name, ...exercise.variants.map((variant) => variant.label ?? "")].some((name) =>
    lower(name).includes(text),
  );
}

/**
 * The groups with the exercises that match the search text, sorted by name. It leaves out the
 * groups without a match.
 */
export function animatedGroups(search: string): AnimatedGroup[] {
  const text = lower(search.trim());
  return ALL_GROUPS.map((group) => ({
    ...group,
    exercises: group.exercises.filter((exercise) => matches(exercise, text)),
  })).filter((group) => group.exercises.length > 0);
}
