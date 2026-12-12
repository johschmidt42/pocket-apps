// The four groups of The Girls, after a common poster of the benchmark workouts: from body
// weight only to heavy barbell work. The poster has 21 Girls. The other Girls of the catalog
// follow the same rules and come after the poster Girls of their group.
import type { Workout } from "./workouts.ts";

/** One group of The Girls in the workout list. */
export type Subgroup = {
  key: string;
  title: string;
  /** A short German text: what the workouts of the group have in common. */
  description: string;
  workouts: Workout[];
};

/** The groups in their order, each with its workout IDs in their order. */
export const GIRLS_GROUPS = [
  {
    key: "body",
    title: "Just Yo' Body",
    description: "Nur Übungen mit dem eigenen Körper.",
    ids: [
      "barbara",
      "chelsea",
      "mary",
      "cindy",
      "annie",
      "nicole",
      "angie",
      // Not on the poster:
      "marguerita",
      "candy",
      "maggie",
    ],
  },
  {
    key: "props",
    title: "No Bars Here",
    description: "Ohne Langhantel: mit Kettlebell, Wall Ball, Box oder Kurzhantel.",
    ids: ["eva", "helen", "kelly", "karen", /* Not on the poster: */ "ellen"],
  },
  {
    key: "mix",
    title: "Mix It Up",
    description: "Langhantel und Turnübungen zusammen.",
    ids: [
      "amanda",
      "jackie",
      "diane",
      "fran",
      "elizabeth",
      "nancy",
      "lynne",
      // Not on the poster:
      "hope",
      "grettel",
      "ingrid",
      "barbara-ann",
      "lyla",
      "lane",
    ],
  },
  {
    key: "heavy",
    title: "Get Heavy",
    description: "Nur Übungen mit der Langhantel.",
    ids: ["isabel", "linda", "grace", /* Not on the poster: */ "gwen", "andi"],
  },
] as const;

/**
 * The Girls in their groups and in the order of the groups. A Girl that is in no group goes
 * into the group "Weitere" at the end. Empty groups are left out.
 */
export function girlsSubgroups(workouts: readonly Workout[]): Subgroup[] {
  const byId = new Map(workouts.map((workout) => [workout.id, workout]));
  const grouped = new Set<string>(GIRLS_GROUPS.flatMap((group) => group.ids));
  const groups: Subgroup[] = GIRLS_GROUPS.map((group) => ({
    key: group.key,
    title: group.title,
    description: group.description,
    workouts: group.ids.flatMap((id) => byId.get(id) ?? []),
  }));
  groups.push({
    key: "other",
    title: "Weitere",
    description: "Noch ohne Gruppe.",
    workouts: workouts.filter((workout) => !grouped.has(workout.id)),
  });
  return groups.filter((group) => group.workouts.length > 0);
}
