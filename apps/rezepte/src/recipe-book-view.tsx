import { useSubPage } from "@pocket-apps/core/sub-page";
import { useState } from "react";
import { flushSync } from "react-dom";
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

/** The whole app: the list, one open recipe, and the form of a new or a changed recipe. */
export function RecipeBookView() {
  const { data, update } = useDataFile();
  // A recipe and the form of a new recipe are sub-pages: the back button shows the list again.
  const { page, open, back } = useSubPage();
  const [search, setSearch] = useState("");
  const [filter, setFilter] = useState<string[]>([]);
  // The recipe with an open form. It is not a sub-page: "back" closes the recipe and the form.
  const [editingId, setEditingId] = useState<string | null>(null);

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
          key={NEW_PAGE}
          heading="Neues Rezept"
          titleInputId={TITLE_INPUT_ID}
          initial={emptyDraft()}
          knownLabels={knownLabels}
          onSave={saveNew}
          onCancel={back}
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
          open(NEW_PAGE);
          focusElement(TITLE_INPUT_ID);
        }}
      />
    );
  }

  return <main className="mx-auto flex max-w-3xl flex-col gap-4 p-4">{content()}</main>;
}
