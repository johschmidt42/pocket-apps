import { Input } from "@pocket-apps/ui/components/input";
import { Label } from "@pocket-apps/ui/components/label";
import { Search } from "lucide-react";
import {
  ANIMATED_COUNT,
  animatedGroups,
  countOf,
  type AnimatedExercise,
} from "./animated-exercises.ts";
import { ExerciseAnimationCard } from "./figures/exercise-animation-card.tsx";
import { isWide } from "./figures/exercise.ts";

/** A card with a wide figure, or with more than three forms, takes two columns. */
const isWideCard = ({ variants }: AnimatedExercise) =>
  variants.length > 3 || variants.some((variant) => isWide(variant.exercise));

/** All exercises with an animation, by group, with a search field. */
export function ExerciseLibrary({
  search,
  onSearch,
}: {
  search: string;
  onSearch: (search: string) => void;
}) {
  const groups = animatedGroups(search);
  const count = countOf(groups);

  return (
    <div className="flex flex-col gap-4">
      <div className="relative">
        <Label htmlFor="library-search" className="sr-only">
          Übung suchen
        </Label>
        <Search
          aria-hidden="true"
          className="pointer-events-none absolute top-1/2 left-3 size-4 -translate-y-1/2 text-muted-foreground"
        />
        <Input
          id="library-search"
          type="search"
          className="pl-9"
          value={search}
          placeholder="Übung suchen, z. B. Thruster"
          onChange={(event) => {
            onSearch(event.target.value);
          }}
        />
      </div>
      <p role="status" className="text-sm text-muted-foreground tabular-nums">
        {count === ANIMATED_COUNT
          ? `${String(count)} Übungen mit Animation`
          : `${String(count)} von ${String(ANIMATED_COUNT)} Übungen`}
      </p>
      {groups.length === 0 && (
        <p className="text-sm text-muted-foreground">Keine Übung passt zu „{search.trim()}“.</p>
      )}
      {groups.map((group) => (
        <section
          key={group.key}
          aria-labelledby={`library-group-${group.key}`}
          className="flex flex-col gap-2"
        >
          <h3
            id={`library-group-${group.key}`}
            className="text-xs font-semibold tracking-widest text-muted-foreground uppercase"
          >
            {group.title}
          </h3>
          <ul className="grid grid-flow-dense grid-cols-2 gap-3 sm:grid-cols-3">
            {group.exercises.map((exercise) => (
              <li key={exercise.id} className={isWideCard(exercise) ? "col-span-2" : undefined}>
                <ExerciseAnimationCard name={exercise.name} variants={exercise.variants} />
              </li>
            ))}
          </ul>
        </section>
      ))}
    </div>
  );
}
