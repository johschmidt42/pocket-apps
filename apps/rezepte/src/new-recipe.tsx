import type { AskAi } from "@pocket-apps/core/ai";
import { Button } from "@pocket-apps/ui/components/button";
import { Sparkles } from "lucide-react";
import { useState } from "react";
import { flushSync } from "react-dom";
import { AiReadNotice } from "./ai-read-notice.tsx";
import { AiRecipeDialog } from "./ai-recipe-dialog.tsx";
import type { OpenForm } from "./open-form.ts";
import { emptyDraft, isEmptyDraft, type RecipeDraft } from "./recipe-draft.ts";
import { RecipeEditor } from "./recipe-editor.tsx";

export type NewRecipeProps = {
  /** The form as the browser history has it. `null`: the user changed nothing yet. */
  form: OpenForm | null;
  /** The ID of the title input. It gets the focus after the AI filled the form. */
  titleInputId: string;
  /** The labels of all recipes. */
  knownLabels: readonly string[];
  /** Only for tests: a fake for the requests to the AI. */
  ask?: AskAi | undefined;
  /** Gets the whole form after each change, also after the AI filled it. */
  onChange: (form: OpenForm) => void;
  onSave: (draft: RecipeDraft) => void;
  onCancel: () => void;
};

/** The page "Neues Rezept": the user types the recipe, or the AI fills the form. */
export function NewRecipe({
  form,
  titleInputId,
  knownLabels,
  ask,
  onChange,
  onSave,
  onCancel,
}: NewRecipeProps) {
  const [aiOpen, setAiOpen] = useState(false);
  const aiUsage = form?.aiUsage ?? null;

  function openAi() {
    if (
      form !== null &&
      !isEmptyDraft(form.draft) &&
      !window.confirm("Die KI ersetzt alles, was du schon eingegeben hast. Trotzdem weiter?")
    ) {
      return;
    }
    setAiOpen(true);
  }

  return (
    <>
      <RecipeEditor
        // The form takes its texts only at its start: what the AI read needs a new form.
        key={aiUsage ? "ai" : "new"}
        heading="Neues Rezept"
        titleInputId={titleInputId}
        initial={form?.draft ?? emptyDraft()}
        knownLabels={knownLabels}
        notice={
          aiUsage ? (
            <AiReadNotice usage={aiUsage} />
          ) : (
            <div className="flex flex-wrap items-center gap-x-3 gap-y-2">
              <Button type="button" variant="outline" onClick={openAi}>
                <Sparkles data-icon="inline-start" />
                Mit KI ausfüllen
              </Button>
              <p className="text-sm text-muted-foreground">Aus Text, Foto oder PDF</p>
            </div>
          )
        }
        onSave={onSave}
        onCancel={onCancel}
        onChange={(draft) => {
          onChange({ draft, aiUsage });
        }}
      />
      {/* Not inside the editor: a submit in the dialog would also submit the form around it. */}
      <AiRecipeDialog
        open={aiOpen}
        knownLabels={knownLabels}
        ask={ask}
        onRead={(read) => {
          flushSync(() => {
            setAiOpen(false);
            onChange(read);
          });
          // As for an empty form: the cursor is in the name.
          document.getElementById(titleInputId)?.focus();
        }}
        onClose={() => {
          setAiOpen(false);
        }}
      />
    </>
  );
}
