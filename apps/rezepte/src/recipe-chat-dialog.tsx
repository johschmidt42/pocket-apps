import { AiChatDialog, type AskAi } from "@pocket-apps/core/ai";
import { RECIPE_ROLE, recipeContext, recipeQuestions } from "./recipe-chat.ts";
import type { Recipe } from "./schema.ts";

export type RecipeChatDialogProps = {
  open: boolean;
  /** The recipe of the chat. It stays after "close", so that the content stays while it fades out. */
  recipe: Recipe | null;
  /** Only for tests: a fake for the requests to the AI. */
  ask?: AskAi | undefined;
  onClose: () => void;
};

/**
 * "Frag die KI": a chat about one recipe, for example about a substitute or other servings.
 * The AI knows the recipe with the notes. The chat is not saved.
 */
export function RecipeChatDialog({ open, recipe, ask, onClose }: RecipeChatDialogProps) {
  if (!recipe) return null;
  return (
    <AiChatDialog
      open={open}
      onClose={onClose}
      ask={ask}
      title="Frag die KI"
      description={`${recipe.title}: Frag nach Ersatz für eine Zutat, anderen Portionen oder einem Schritt. Die KI kennt das Rezept.`}
      feature="beantwortet deine Fragen zum Rezept"
      instructions={RECIPE_ROLE}
      context={recipeContext(recipe)}
      suggestions={recipeQuestions(recipe)}
      placeholder="z. B. Geht das auch ohne Sahne?"
      data={`deine Fragen und das Rezept „${recipe.title}“ mit deinen Notizen`}
    />
  );
}
