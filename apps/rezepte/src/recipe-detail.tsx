import { AiButton } from "@pocket-apps/core/ai";
import { useCheckMarks } from "@pocket-apps/core/check-marks";
import { Button } from "@pocket-apps/ui/components/button";
import { Label } from "@pocket-apps/ui/components/label";
import { Textarea } from "@pocket-apps/ui/components/textarea";
import { cn } from "@pocket-apps/ui/lib/utils";
import {
  ArrowLeft,
  Clock,
  MessageCircleQuestion,
  Pencil,
  RotateCcw,
  Trash2,
  Users,
} from "lucide-react";
import { CheckItem } from "./check-item.tsx";
import { formatQuantity } from "./ingredients.ts";
import { LabelPill } from "./label-pill.tsx";
import { checkProgress, formatMinutes, formatServings } from "./recipes.ts";
import type { Recipe } from "./schema.ts";

export type RecipeDetailProps = {
  recipe: Recipe;
  /** The ID of the title. It gets the focus after a save. */
  headingId: string;
  onBack: () => void;
  onEdit: () => void;
  onRemove: () => void;
  /** Opens "Frag die KI" for this recipe. */
  onAskAi: () => void;
  /** The notes change with each key. The store saves them. */
  onNotes: (notes: string) => void;
};

/**
 * One recipe: ingredients, steps and the notes. The user can check off ingredients and steps
 * while cooking (only in this browser), and write the notes here.
 */
export function RecipeDetail({
  recipe,
  headingId,
  onBack,
  onEdit,
  onRemove,
  onAskAi,
  onNotes,
}: RecipeDetailProps) {
  // The checks are only in this browser, not in the data file: they help while cooking.
  const checks = useCheckMarks(`rezepte/${recipe.id}`);
  const progress = checkProgress(recipe, checks.checked);

  function checkProps(itemId: string) {
    return {
      id: `check-${itemId}`,
      checked: checks.checked.includes(itemId),
      onCheckedChange: (checked: boolean) => {
        checks.setChecked(itemId, checked);
      },
    };
  }

  return (
    <div className="flex flex-col gap-6">
      <div className="flex items-center justify-between gap-2">
        <Button variant="ghost" size="sm" onClick={onBack}>
          <ArrowLeft data-icon="inline-start" />
          Alle Rezepte
        </Button>
        <div className="flex gap-1">
          <Button variant="outline" size="sm" onClick={onEdit}>
            <Pencil data-icon="inline-start" />
            Bearbeiten
          </Button>
          <Button
            size="icon-sm"
            variant="ghost"
            aria-label={`${recipe.title} löschen`}
            onClick={onRemove}
          >
            <Trash2 />
          </Button>
        </div>
      </div>

      <header className="flex flex-col gap-3 border-b pb-6">
        <h2
          id={headingId}
          tabIndex={-1}
          className="font-serif text-3xl leading-tight font-bold wrap-anywhere outline-none sm:text-4xl"
        >
          {recipe.title}
        </h2>
        {(recipe.minutes !== null || recipe.servings !== null) && (
          <p className="flex flex-wrap gap-x-4 gap-y-1 text-muted-foreground">
            {recipe.minutes !== null && (
              <span className="flex items-center gap-1.5">
                <Clock aria-hidden="true" className="size-4" />
                {formatMinutes(recipe.minutes)}
              </span>
            )}
            {recipe.servings !== null && (
              <span className="flex items-center gap-1.5">
                <Users aria-hidden="true" className="size-4" />
                {formatServings(recipe.servings)}
              </span>
            )}
          </p>
        )}
        {recipe.labels.length > 0 && (
          <ul aria-label="Labels" className="flex flex-wrap gap-1.5">
            {recipe.labels.map((label) => (
              <li key={label} className="max-w-full">
                <LabelPill label={label} />
              </li>
            ))}
          </ul>
        )}
        <AiButton variant="outline" size="sm" className="self-start" onClick={onAskAi}>
          <MessageCircleQuestion data-icon="inline-start" />
          Frag die KI
        </AiButton>
      </header>

      {/* The row is always there with the same height: a check must not move the page. */}
      {progress.total > 0 && (
        <div className="-my-2 flex h-10 items-center justify-between gap-2 rounded-xl bg-muted/50 py-1 pr-1 pl-3 text-sm text-muted-foreground">
          {progress.done === 0 ? (
            // One line only: a second line would change the height. A long text ends in "…".
            <span className="min-w-0 truncate">Zum Abhaken eine Zeile antippen.</span>
          ) : (
            <>
              <span className="min-w-0 truncate tabular-nums">
                {progress.done} von {progress.total} abgehakt
              </span>
              <Button variant="ghost" size="sm" onClick={checks.clear}>
                <RotateCcw data-icon="inline-start" />
                Zurücksetzen
              </Button>
            </>
          )}
        </div>
      )}

      <div className="grid grid-cols-1 gap-8 md:grid-cols-[2fr_3fr]">
        <section aria-labelledby="ingredients-heading" className="flex flex-col gap-3">
          <h3 id="ingredients-heading" className={SECTION_HEADING}>
            Zutaten
          </h3>
          {recipe.ingredients.length === 0 ? (
            <p className="text-sm text-muted-foreground">Keine Zutaten.</p>
          ) : (
            <ul className="flex flex-col divide-y">
              {recipe.ingredients.map((ingredient) => (
                <li key={ingredient.id}>
                  <CheckItem {...checkProps(ingredient.id)}>
                    <span className="w-24 shrink-0 text-right font-semibold tabular-nums">
                      {formatQuantity(ingredient)}
                    </span>{" "}
                    <span className="min-w-0 wrap-anywhere">{ingredient.name}</span>
                  </CheckItem>
                </li>
              ))}
            </ul>
          )}
        </section>

        <section aria-labelledby="steps-heading" className="flex flex-col gap-3">
          <h3 id="steps-heading" className={SECTION_HEADING}>
            Zubereitung
          </h3>
          {recipe.steps.length === 0 ? (
            <p className="text-sm text-muted-foreground">Keine Schritte.</p>
          ) : (
            <ol className="flex flex-col gap-2">
              {recipe.steps.map((step, index) => (
                <li key={step.id}>
                  <CheckItem {...checkProps(step.id)}>
                    <span
                      aria-hidden="true"
                      className={cn(
                        "flex size-7 shrink-0 items-center justify-center rounded-full bg-primary text-sm font-bold text-primary-foreground tabular-nums",
                        // A checked step has a gray number, as its text is gray.
                        checks.checked.includes(step.id) && "bg-muted text-muted-foreground",
                      )}
                    >
                      {index + 1}
                    </span>
                    <span className="min-w-0 pt-0.5 wrap-anywhere">{step.text}</span>
                  </CheckItem>
                </li>
              ))}
            </ol>
          )}
        </section>
      </div>

      <section className="flex flex-col gap-3 rounded-2xl bg-muted/50 p-4">
        <h3>
          <Label htmlFor="recipe-notes" className={SECTION_HEADING}>
            Notizen
          </Label>
        </h3>
        <Textarea
          id="recipe-notes"
          value={recipe.notes}
          placeholder="Was machst du beim nächsten Mal anders?"
          className="min-h-24 bg-background"
          onChange={(event) => {
            onNotes(event.target.value);
          }}
        />
      </section>
    </div>
  );
}

const SECTION_HEADING = "text-xs font-semibold tracking-widest text-muted-foreground uppercase";
