import {
  AiGate,
  aiMessage,
  AiReadForm,
  type AiProvider,
  type AiUserMessage,
  type AskAi,
} from "@pocket-apps/core/ai";
import { Dialog, DialogContent } from "@pocket-apps/ui/components/dialog";
import { aiAnswerSchema, buildInstructions, draftFromAnswer } from "./recipe-ai.ts";
import type { OpenForm } from "./open-form.ts";

export type AiRecipeDialogProps = {
  open: boolean;
  /** The labels of all recipes: the AI prefers them. */
  knownLabels: readonly string[];
  /** Only for tests: a fake for the requests to the AI. */
  ask?: AskAi | undefined;
  /** Gets the form of the new recipe that the AI read, with the cost of the request. */
  onRead: (form: OpenForm) => void;
  onClose: () => void;
};

/** More photos make the request expensive, and a recipe fits on a few pages. */
const MAX_PHOTOS = 3;

/**
 * "Rezept mit KI ausfüllen": the user pastes a text, or adds photos or a PDF file of a recipe. The AI
 * reads it, and the app shows it in the form of a new recipe. The user checks it there before saving.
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
        // A click outside must not lose the text or the files by mistake. Escape and × close it.
        onInteractOutside={(event) => {
          event.preventDefault();
        }}
      >
        {/* A new form each time the dialog opens. */}
        {open && (
          <AiGate
            ask={ask}
            title="Rezept mit KI ausfüllen"
            description="Füg den Text eines Rezepts ein, oder wähle Fotos oder ein PDF davon. Du prüfst das Rezept, bevor die App es speichert."
            feature="liest Rezepte aus Text, Fotos oder einem PDF"
          >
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
  onRead: (form: OpenForm) => void;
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
    onRead({ draft, aiUsage: result.usage });
    return null;
  }

  return (
    <AiReadForm
      provider={provider}
      textLabel="Text des Rezepts"
      placeholder="z. B. aus einer Webseite kopiert"
      photoText="Hier sind Fotos des Rezepts."
      maxPhotos={MAX_PHOTOS}
      pdfText="Hier ist ein PDF mit dem Rezept."
      data="dein Text, deine Fotos, dein PDF und deine Labels"
      readingText="Die KI liest das Rezept …"
      submitLabel="Rezept lesen"
      read={read}
    />
  );
}
