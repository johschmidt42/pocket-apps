import { Button } from "@pocket-apps/ui/components/button";
import { Input } from "@pocket-apps/ui/components/input";
import { Label } from "@pocket-apps/ui/components/label";
import { ChefHat, Plus, Search, Sparkles } from "lucide-react";
import { LabelToggle } from "./label-toggle.tsx";
import { RecipeCard } from "./recipe-card.tsx";
import { filterRecipes, hasLabel, removeLabel, sortByTitle } from "./recipes.ts";
import type { Recipe } from "./schema.ts";
import { countText } from "./text.ts";

export type RecipeListProps = {
  recipes: readonly Recipe[];
  /** All labels of all recipes, from A to Z. */
  knownLabels: readonly string[];
  search: string;
  onSearch: (search: string) => void;
  /** The chosen labels. A recipe shows only if it has all of them. */
  filter: readonly string[];
  onFilter: (filter: string[]) => void;
  onOpen: (id: string) => void;
  onNew: () => void;
  /** Opens "Rezept mit KI lesen". */
  onAi: () => void;
};

/** All recipes from A to Z, with a search field and a filter by labels. */
export function RecipeList({
  recipes,
  knownLabels,
  search,
  onSearch,
  filter,
  onFilter,
  onOpen,
  onNew,
  onAi,
}: RecipeListProps) {
  const found = sortByTitle(filterRecipes(recipes, search, filter));
  const filtered = search.trim() !== "" || filter.length > 0;

  return (
    <>
      <h2 className="sr-only">Alle Rezepte</h2>
      <div className="flex gap-2">
        <div className="relative min-w-0 flex-1">
          <Label htmlFor="recipe-search" className="sr-only">
            Suchen
          </Label>
          <Search
            aria-hidden="true"
            className="pointer-events-none absolute top-1/2 left-3 size-4 -translate-y-1/2 text-muted-foreground"
          />
          <Input
            id="recipe-search"
            type="search"
            className="pl-9"
            value={search}
            placeholder="Rezept, Zutat"
            onChange={(event) => {
              onSearch(event.target.value);
            }}
          />
        </div>
        <Button variant="outline" aria-label="Rezept mit KI lesen" onClick={onAi}>
          <Sparkles data-icon="inline-start" />
          KI
        </Button>
        <Button aria-label="Neues Rezept" onClick={onNew}>
          <Plus data-icon="inline-start" />
          <span aria-hidden="true" className="sm:hidden">
            Neu
          </span>
          <span aria-hidden="true" className="hidden sm:inline">
            Neues Rezept
          </span>
        </Button>
      </div>

      {knownLabels.length > 0 && (
        <div role="group" aria-label="Nach Labels filtern" className="flex flex-wrap gap-1.5">
          {knownLabels.map((label) => (
            <LabelToggle
              key={label}
              label={label}
              pressed={hasLabel(filter, label)}
              onPressedChange={(pressed) => {
                onFilter(pressed ? [...filter, label] : removeLabel(filter, label));
              }}
            />
          ))}
        </div>
      )}

      {recipes.length === 0 ? (
        <div className="flex flex-col items-center gap-3 rounded-3xl border border-dashed px-6 py-12 text-center">
          <ChefHat aria-hidden="true" className="size-10 text-muted-foreground" />
          <p className="font-serif text-xl font-semibold">Noch keine Rezepte</p>
          <p className="max-w-xs text-sm text-muted-foreground">
            Lege dein erstes Rezept an. Nur der Name ist Pflicht.
          </p>
          <div className="flex flex-wrap justify-center gap-2">
            <Button onClick={onNew}>
              <Plus data-icon="inline-start" />
              Erstes Rezept anlegen
            </Button>
            <Button variant="outline" onClick={onAi}>
              <Sparkles data-icon="inline-start" />
              Mit KI lesen
            </Button>
          </div>
        </div>
      ) : (
        <>
          <p className="text-sm text-muted-foreground tabular-nums">
            {found.length === recipes.length
              ? countText(recipes.length, "Rezept", "Rezepte")
              : `${String(found.length)} von ${countText(recipes.length, "Rezept", "Rezepten")}`}
          </p>
          {found.length === 0 ? (
            <div className="flex flex-col items-start gap-2">
              <p className="text-sm text-muted-foreground">Kein Rezept passt zu deiner Suche.</p>
              <Button
                variant="outline"
                size="sm"
                onClick={() => {
                  onSearch("");
                  onFilter([]);
                }}
              >
                Filter zurücksetzen
              </Button>
            </div>
          ) : (
            <ul
              aria-label={filtered ? "Gefundene Rezepte" : "Rezepte"}
              className="grid grid-cols-1 gap-3 sm:grid-cols-2"
            >
              {found.map((recipe) => (
                <li key={recipe.id}>
                  <RecipeCard
                    recipe={recipe}
                    onOpen={() => {
                      onOpen(recipe.id);
                    }}
                  />
                </li>
              ))}
            </ul>
          )}
        </>
      )}
    </>
  );
}
