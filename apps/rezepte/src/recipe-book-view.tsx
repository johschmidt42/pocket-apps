import type { AskAi } from "@pocket-apps/core/ai";
import { useSubPage } from "@pocket-apps/core/sub-page";
import { useState } from "react";
import { flushSync } from "react-dom";
import { AiReadNotice } from "./ai-read-notice.tsx";
import { AiRecipeDialog, type AiRead } from "./ai-recipe-dialog.tsx";
import { emptyDraft, fromDraft, toDraft, type RecipeDraft } from "./recipe-draft.ts";
import { RecipeDetail } from "./recipe-detail.tsx";
import { RecipeEditor } from "./recipe-editor.tsx";
import { RecipeList } from "./recipe-list.tsx";
import { allLabels, hasLabel, newId, removeRecipe, saveRecipe, setNotes } from "./recipes.ts";
import { useDataFile, type Recipe } from "./schema.ts";

/** The sub-page of a new recipe: `rezepte.html#neu`. A recipe ID has only hex digits. */
const NEW_PAGE = "neu";
/** The title input of the form. It gets the focus when the form opens. */
const TITLE_INPUT_ID = "recipe-title";
/** The heading of the open recipe. It gets the focus after a save. */
const DETAIL_HEADING_ID = "recipe-heading";

function focusElement(id: string): void {
  document.getElementById(id)?.focus();
}

export type RecipeBookViewProps = {
  /** Only for tests: a fake for the requests to the AI. */
  ask?: AskAi | undefined;
};

/**
 * The whole app: the list, one open recipe, the form of a new or a changed recipe, and the dialog
 * "Rezept mit KI lesen".
 */
export function RecipeBookView({ ask }: RecipeBookViewProps) {
  const { data, update } = useDataFile();
  // A recipe and the form of a new recipe are sub-pages: the back button shows the list again.
  const { page, open, back } = useSubPage();
  const [search, setSearch] = useState("");
  const [filter, setFilter] = useState<string[]>([]);
  // The recipe with an open form. It is not a sub-page: "back" closes the recipe and the form.
  const [editingId, setEditingId] = useState<string | null>(null);
  const [aiOpen, setAiOpen] = useState(false);
  // The recipe that the AI read: the form of the new recipe starts with it.
  const [aiRead, setAiRead] = useState<AiRead | null>(null);

  const knownLabels = allLabels(data.recipes);
  // A label of the filter that no recipe has any more (after a change) filters nothing.
  const activeFilter = filter.filter((label) => hasLabel(knownLabels, label));
  const recipe = data.recipes.find((item) => item.id === page) ?? null;

  function openRecipe(id: string) {
    setEditingId(null);
    open(id);
  }

  function saveNew(draft: RecipeDraft) {
    const id = newId();
    const created = fromDraft(draft, id, null);
    if (!created) return;
    update((book) => saveRecipe(book, created));
    setAiRead(null);
    // The new recipe replaces the sub-page of the form. "Back" then shows the list.
    openRecipe(id);
    focusElement(DETAIL_HEADING_ID);
  }

  function saveEdit(earlier: Recipe, draft: RecipeDraft) {
    const changed = fromDraft(draft, earlier.id, earlier);
    if (!changed) return;
    flushSync(() => {
      update((book) => saveRecipe(book, changed));
      setEditingId(null);
    });
    focusElement(DETAIL_HEADING_ID);
  }

  function cancelEdit() {
    flushSync(() => {
      setEditingId(null);
    });
    focusElement(DETAIL_HEADING_ID);
  }

  function content() {
    if (page === NEW_PAGE) {
      return (
        <RecipeEditor
          // A new form for each read of the AI.
          key={aiRead ? `${NEW_PAGE}-${aiRead.id}` : NEW_PAGE}
          heading="Neues Rezept"
          titleInputId={TITLE_INPUT_ID}
          initial={aiRead?.draft ?? emptyDraft()}
          knownLabels={knownLabels}
          notice={aiRead && <AiReadNotice usage={aiRead.usage} />}
          onSave={saveNew}
          onCancel={() => {
            setAiRead(null);
            back();
          }}
        />
      );
    }
    if (recipe === null) return list();
    if (editingId === recipe.id) {
      return (
        <RecipeEditor
          key={recipe.id}
          heading="Rezept bearbeiten"
          titleInputId={TITLE_INPUT_ID}
          initial={toDraft(recipe)}
          knownLabels={knownLabels}
          onSave={(draft) => {
            saveEdit(recipe, draft);
          }}
          onCancel={cancelEdit}
        />
      );
    }
    return (
      <RecipeDetail
        recipe={recipe}
        headingId={DETAIL_HEADING_ID}
        onBack={back}
        onEdit={() => {
          flushSync(() => {
            setEditingId(recipe.id);
          });
          focusElement(TITLE_INPUT_ID);
        }}
        onRemove={() => {
          if (!window.confirm(`Rezept „${recipe.title}“ löschen?`)) return;
          update((book) => removeRecipe(book, recipe.id));
          back();
        }}
        onNotes={(notes) => {
          update((book) => setNotes(book, recipe.id, notes));
        }}
      />
    );
  }

  function list() {
    return (
      <RecipeList
        recipes={data.recipes}
        knownLabels={knownLabels}
        search={search}
        onSearch={setSearch}
        filter={activeFilter}
        onFilter={setFilter}
        onOpen={openRecipe}
        onNew={() => {
          setAiRead(null);
          open(NEW_PAGE);
          focusElement(TITLE_INPUT_ID);
        }}
        onAi={() => {
          setAiOpen(true);
        }}
      />
    );
  }

  return (
    <main className="mx-auto flex max-w-3xl flex-col gap-4 p-4">
      {content()}
      <AiRecipeDialog
        open={aiOpen}
        knownLabels={knownLabels}
        ask={ask}
        onRead={(read) => {
          setAiOpen(false);
          setAiRead(read);
          open(NEW_PAGE);
          // As for a new recipe without the AI: the cursor is in the name.
          focusElement(TITLE_INPUT_ID);
        }}
        onClose={() => {
          setAiOpen(false);
        }}
      />
    </main>
  );
}
