import { Clock, ShoppingBasket, Users } from "lucide-react";
import { useId } from "react";
import { formatMinutes, formatServings } from "./recipes.ts";
import type { Recipe } from "./schema.ts";
import { countText } from "./text.ts";
import { LabelPill } from "./label-pill.tsx";

export type RecipeCardProps = {
  recipe: Recipe;
  onOpen: () => void;
};

/** A recipe in the list: title, time, servings, the number of ingredients and the labels. */
export function RecipeCard({ recipe, onOpen }: RecipeCardProps) {
  // The IDs connect the title and the facts with the button. They must be unique.
  const id = useId();
  const facts = [
    recipe.minutes === null ? null : { icon: Clock, text: formatMinutes(recipe.minutes) },
    recipe.servings === null ? null : { icon: Users, text: formatServings(recipe.servings) },
    recipe.ingredients.length === 0
      ? null
      : {
          icon: ShoppingBasket,
          text: countText(recipe.ingredients.length, "Zutat", "Zutaten"),
        },
  ].filter((fact) => fact !== null);
  // One text for screen readers: "45 Min., 4 Portionen, 3 Zutaten, Labels: vegan, Suppe".
  const description = [
    ...facts.map((fact) => fact.text),
    recipe.labels.length > 0 ? `Labels: ${recipe.labels.join(", ")}` : null,
  ]
    .filter((part) => part !== null)
    .join(", ");

  return (
    <button
      type="button"
      aria-labelledby={`${id}-title`}
      aria-describedby={description === "" ? undefined : `${id}-facts`}
      className="group flex h-full w-full flex-col gap-3 rounded-2xl border bg-card p-4 text-left transition hover:border-foreground/20 hover:shadow-lg focus-visible:ring-[3px] focus-visible:ring-ring/50 focus-visible:outline-none motion-safe:hover:-translate-y-0.5"
      onClick={onOpen}
    >
      <span
        id={`${id}-title`}
        className="font-serif text-xl leading-tight font-semibold wrap-anywhere"
      >
        {recipe.title}
      </span>
      <span id={`${id}-facts`} className="sr-only">
        {description}
      </span>
      {facts.length > 0 && (
        <span
          aria-hidden="true"
          className="flex flex-wrap gap-x-3 gap-y-1 text-sm text-muted-foreground"
        >
          {facts.map(({ icon: Icon, text }) => (
            <span key={text} className="flex items-center gap-1">
              <Icon className="size-3.5" />
              {text}
            </span>
          ))}
        </span>
      )}
      {recipe.labels.length > 0 && (
        <span aria-hidden="true" className="mt-auto flex flex-wrap gap-1.5">
          {recipe.labels.map((label) => (
            <LabelPill key={label} label={label} />
          ))}
        </span>
      )}
    </button>
  );
}
