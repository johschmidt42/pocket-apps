import {
  AiGate,
  aiMessage,
  AiReadForm,
  type AiProvider,
  type AiUsage,
  type AiUserMessage,
  type AskAi,
} from "@pocket-apps/core/ai";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@pocket-apps/ui/components/dialog";
import { aiAnswerSchema, buildInstructions, draftFromAnswer } from "./recipe-ai.ts";
import type { RecipeDraft } from "./recipe-draft.ts";
import { newId } from "./recipes.ts";

/** What the AI read: the form of the new recipe, and the cost of the request. */
export type AiRead = { id: string; draft: RecipeDraft; usage: AiUsage };

export type AiRecipeDialogProps = {
  open: boolean;
  /** The labels of all recipes: the AI prefers them. */
  knownLabels: readonly string[];
  /** Only for tests: a fake for the requests to the AI. */
  ask?: AskAi | undefined;
  onRead: (read: AiRead) => void;
  onClose: () => void;
};

/** More photos make the request expensive, and a recipe fits on a few pages. */
const MAX_PHOTOS = 3;

/**
 * "Rezept mit KI lesen": the user pastes a text or adds photos of a recipe. The AI reads it, and
 * the app shows it in the form of a new recipe. The user checks it there before saving.
 */
export function AiRecipeDialog({ open, knownLabels, ask, onRead, onClose }: AiRecipeDialogProps) {
  return (
    <Dialog
      open={open}
      onOpenChange={(next) => {
        if (!next) onClose();
      }}
    >
      <DialogContent
        className="max-h-[calc(100dvh-2rem)] overflow-y-auto"
        // A click outside must not lose the text or the photos by mistake. Escape and × close it.
        onInteractOutside={(event) => {
          event.preventDefault();
        }}
      >
        <DialogHeader>
          <DialogTitle>Rezept mit KI lesen</DialogTitle>
          <DialogDescription>
            Füg den Text eines Rezepts ein, oder wähle Fotos davon. Du prüfst das Rezept, bevor die
            App es speichert.
          </DialogDescription>
        </DialogHeader>
        {/* A new form each time the dialog opens. */}
        {open && (
          <AiGate ask={ask} feature="liest Rezepte aus Text oder Fotos">
            {(ai) => (
              <ReadForm
                knownLabels={knownLabels}
                ask={ai.ask}
                provider={ai.provider}
                onRead={onRead}
              />
            )}
          </AiGate>
        )}
      </DialogContent>
    </Dialog>
  );
}

function ReadForm({
  knownLabels,
  ask,
  provider,
  onRead,
}: {
  knownLabels: readonly string[];
  ask: AskAi;
  provider: AiProvider;
  onRead: (read: AiRead) => void;
}) {
  async function read(message: AiUserMessage, signal: AbortSignal): Promise<string | null> {
    const result = await ask({
      instructions: buildInstructions(knownLabels),
      messages: [message],
      schema: aiAnswerSchema,
      signal,
    });
    if (result.kind === "canceled") return null;
    if (result.kind !== "ok") return aiMessage(result);
    const answer = result.data;
    if (answer.status === "no_recipe" || answer.recipe === null) {
      return answer.message ?? "Die KI hat in deiner Eingabe kein Rezept gefunden.";
    }
    const draft = draftFromAnswer(answer.recipe, knownLabels);
    if (draft.title === "") return "Die KI hat keinen Namen für das Rezept gefunden.";
    onRead({ id: newId(), draft, usage: result.usage });
    return null;
  }

  return (
    <AiReadForm
      provider={provider}
      textLabel="Text des Rezepts"
      placeholder="z. B. aus einer Webseite kopiert"
      photoText="Hier sind Fotos des Rezepts."
      maxPhotos={MAX_PHOTOS}
      data="dein Text, deine Fotos und deine Labels"
      readingText="Die KI liest das Rezept …"
      submitLabel="Rezept lesen"
      read={read}
    />
  );
}
