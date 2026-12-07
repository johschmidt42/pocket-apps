import { Button } from "@pocket-apps/ui/components/button";
import { Input } from "@pocket-apps/ui/components/input";
import { Label } from "@pocket-apps/ui/components/label";
import { Textarea } from "@pocket-apps/ui/components/textarea";
import { Check } from "lucide-react";
import { useState, type ReactNode } from "react";
import { LabelChooser } from "./label-chooser.tsx";
import { SmallNumber } from "./small-number.tsx";
import { StepsEditor } from "./steps-editor.tsx";
import type { RecipeDraft } from "./recipe-draft.ts";
import { UNITS } from "./schema.ts";

export type RecipeEditorProps = {
  /** "Neues Rezept" or "Rezept bearbeiten". */
  heading: string;
  /** The ID of the title input. The caller puts the focus there. */
  titleInputId: string;
  initial: RecipeDraft;
  /** The labels of all recipes. */
  knownLabels: readonly string[];
  onSave: (draft: RecipeDraft) => void;
  onCancel: () => void;
  /** Gets the whole form after each change, for example to keep it over a reload. */
  onChange: (draft: RecipeDraft) => void;
  /** Optional, below the heading: for example the notice of a recipe that the AI read. */
  notice?: ReactNode;
};

/**
 * The form of a recipe. It fills the page, not a dialog: on a phone, a dialog with long texts
 * is hard to use. Only the title is necessary.
 */
export function RecipeEditor({
  heading,
  titleInputId,
  initial,
  knownLabels,
  onSave,
  onCancel,
  onChange,
  notice = null,
}: RecipeEditorProps) {
  const [draft, setDraft] = useState(initial);

  function change(changes: Partial<RecipeDraft>) {
    const next = { ...draft, ...changes };
    setDraft(next);
    onChange(next);
  }

  return (
    <form
      aria-labelledby="editor-heading"
      className="flex flex-col gap-6"
      onSubmit={(event) => {
        event.preventDefault();
        onSave(draft);
      }}
    >
      <h2 id="editor-heading" className="font-serif text-2xl font-bold">
        {heading}
      </h2>
      {notice}

      <div className="flex flex-col gap-2">
        <Label htmlFor={titleInputId}>Name</Label>
        <Input
          id={titleInputId}
          className="h-11 text-lg font-semibold"
          value={draft.title}
          placeholder="z. B. Linsensuppe"
          onChange={(event) => {
            change({ title: event.target.value });
          }}
        />
      </div>

      <div className="flex flex-wrap gap-x-6 gap-y-4">
        <SmallNumber
          id="recipe-servings"
          label="Portionen"
          unit=""
          maxLength={2}
          value={draft.servings}
          onChange={(servings) => {
            change({ servings });
          }}
        />
        <SmallNumber
          id="recipe-minutes"
          label="Zeit"
          unit="Min."
          maxLength={4}
          value={draft.minutes}
          onChange={(minutes) => {
            change({ minutes });
          }}
        />
      </div>

      <LabelChooser
        labels={draft.labels}
        knownLabels={knownLabels}
        onChange={(labels) => {
          change({ labels });
        }}
      />

      <div className="flex flex-col gap-2">
        <Label htmlFor="recipe-ingredients">Zutaten</Label>
        <Textarea
          id="recipe-ingredients"
          aria-describedby="recipe-ingredients-hint"
          className="min-h-36"
          value={draft.ingredients}
          placeholder={"200 g Mehl\n2 Eier\n1 Prise Salz"}
          onChange={(event) => {
            change({ ingredients: event.target.value });
          }}
        />
        <p id="recipe-ingredients-hint" className="text-xs text-muted-foreground">
          Eine Zutat pro Zeile. Einheiten: {UNITS.join(", ")}.
        </p>
      </div>

      <StepsEditor
        steps={draft.steps}
        onChange={(steps) => {
          change({ steps });
        }}
      />

      <div className="flex flex-col gap-2">
        <Label htmlFor="recipe-editor-notes">Notizen</Label>
        <Textarea
          id="recipe-editor-notes"
          value={draft.notes}
          onChange={(event) => {
            change({ notes: event.target.value });
          }}
        />
      </div>

      <div className="flex flex-wrap gap-2">
        <Button type="submit" disabled={draft.title.trim() === ""}>
          <Check data-icon="inline-start" />
          Speichern
        </Button>
        <Button type="button" variant="outline" onClick={onCancel}>
          Abbrechen
        </Button>
      </div>
    </form>
  );
}
