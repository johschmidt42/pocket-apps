import {
  AiDataNotice,
  AiGate,
  aiMessage,
  imageForAi,
  imageMessage,
  type AiImage,
  type AiProvider,
  type AiUsage,
  type AskAi,
} from "@pocket-apps/core/ai";
import { CameraButton } from "@pocket-apps/core/camera-button";
import { FileButton } from "@pocket-apps/core/file-button";
import { Alert, AlertDescription } from "@pocket-apps/ui/components/alert";
import { Button } from "@pocket-apps/ui/components/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@pocket-apps/ui/components/dialog";
import { Label } from "@pocket-apps/ui/components/label";
import { Textarea } from "@pocket-apps/ui/components/textarea";
import { Camera, ImageIcon, LoaderCircle, Sparkles, X } from "lucide-react";
import { useEffect, useRef, useState } from "react";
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

type Photo = { id: string; name: string; image: AiImage };

type Phase = { kind: "idle" } | { kind: "reading" } | { kind: "error"; message: string };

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
  const [text, setText] = useState("");
  const [photos, setPhotos] = useState<Photo[]>([]);
  const [phase, setPhase] = useState<Phase>({ kind: "idle" });
  const [inputError, setInputError] = useState<string | null>(null);
  const request = useRef<AbortController | null>(null);

  // Cancel a running request when the dialog closes.
  useEffect(() => {
    return () => {
      request.current?.abort();
    };
  }, []);

  async function read() {
    const trimmed = text.trim();
    setPhase({ kind: "reading" });
    const controller = new AbortController();
    request.current = controller;
    const result = await ask({
      instructions: buildInstructions(knownLabels),
      messages: [
        {
          role: "user",
          // The API needs a text with each message, also with photos.
          text: trimmed === "" ? "Hier sind Fotos des Rezepts." : trimmed,
          ...(photos.length > 0 && { images: photos.map((photo) => photo.image) }),
        },
      ],
      schema: aiAnswerSchema,
      signal: controller.signal,
    });
    if (result.kind === "canceled") {
      setPhase({ kind: "idle" });
      return;
    }
    if (result.kind !== "ok") {
      setPhase({ kind: "error", message: aiMessage(result) });
      return;
    }
    const answer = result.data;
    if (answer.status === "no_recipe" || answer.recipe === null) {
      setPhase({
        kind: "error",
        message: answer.message ?? "Die KI hat in deiner Eingabe kein Rezept gefunden.",
      });
      return;
    }
    const draft = draftFromAnswer(answer.recipe, knownLabels);
    if (draft.title === "") {
      setPhase({ kind: "error", message: "Die KI hat keinen Namen für das Rezept gefunden." });
      return;
    }
    onRead({ id: newId(), draft, usage: result.usage });
  }

  async function addPhoto(file: File) {
    const check = await imageForAi(file);
    if (check.kind !== "ok") {
      setInputError(imageMessage(check));
      return;
    }
    setInputError(null);
    setPhotos((current) =>
      [...current, { id: newId(), name: file.name, image: check.image }].slice(0, MAX_PHOTOS),
    );
  }

  const reading = phase.kind === "reading";
  const full = photos.length >= MAX_PHOTOS;

  return (
    <form
      className="flex flex-col gap-4"
      noValidate
      onSubmit={(event) => {
        event.preventDefault();
        if (text.trim() === "" && photos.length === 0) {
          setInputError("Füg einen Text ein, oder wähle ein Foto.");
          return;
        }
        setInputError(null);
        void read();
      }}
    >
      <div className="flex flex-col gap-2">
        <Label htmlFor="ai-recipe-text">Text des Rezepts</Label>
        <Textarea
          id="ai-recipe-text"
          className="max-h-60 min-h-28"
          value={text}
          placeholder="z. B. aus einer Webseite kopiert"
          disabled={reading}
          onChange={(event) => {
            setText(event.target.value);
          }}
        />
      </div>

      <div className="flex flex-col gap-2">
        <div className="flex flex-wrap items-center gap-2">
          {/* Only on phones and tablets: there, a photo of a cookbook is one tap away. */}
          <CameraButton
            variant="outline"
            size="sm"
            inputLabel="Kamera"
            disabled={reading || full}
            onFile={(file) => void addPhoto(file)}
          >
            <Camera data-icon="inline-start" />
            Foto aufnehmen
          </CameraButton>
          <FileButton
            variant="outline"
            size="sm"
            accept="image/*"
            inputLabel="Foto-Datei"
            disabled={reading || full}
            onFile={(file) => void addPhoto(file)}
          >
            <ImageIcon data-icon="inline-start" />
            Foto wählen
          </FileButton>
          <span className="text-xs text-muted-foreground">Bis zu {MAX_PHOTOS} Fotos</span>
        </div>
        {photos.length > 0 && (
          <ul aria-label="Gewählte Fotos" className="flex flex-col gap-1">
            {photos.map((photo) => (
              <li key={photo.id} className="flex min-w-0 items-center gap-1 text-sm">
                <ImageIcon aria-hidden="true" className="size-4 shrink-0" />
                <span className="truncate">{photo.name}</span>
                <Button
                  type="button"
                  variant="ghost"
                  size="icon-sm"
                  aria-label={`${photo.name} entfernen`}
                  disabled={reading}
                  onClick={() => {
                    setPhotos((current) => current.filter((item) => item.id !== photo.id));
                  }}
                >
                  <X />
                </Button>
              </li>
            ))}
          </ul>
        )}
        {inputError && (
          <p role="alert" className="text-sm text-destructive">
            {inputError}
          </p>
        )}
      </div>

      {phase.kind === "error" && (
        <Alert variant="destructive">
          <AlertDescription>{phase.message}</AlertDescription>
        </Alert>
      )}

      <div className="flex flex-col gap-3 border-t pt-3">
        <AiDataNotice provider={provider} data="dein Text, deine Fotos und deine Labels" />
        {reading ? (
          <div className="flex items-center justify-between gap-2">
            <p role="status" className="flex items-center gap-2 text-sm text-muted-foreground">
              <LoaderCircle aria-hidden="true" className="size-4 animate-spin" />
              Die KI liest das Rezept …
            </p>
            <Button
              type="button"
              variant="ghost"
              size="sm"
              onClick={() => {
                request.current?.abort();
              }}
            >
              Abbrechen
            </Button>
          </div>
        ) : (
          <Button type="submit" className="self-end">
            <Sparkles data-icon="inline-start" />
            Rezept lesen
          </Button>
        )}
      </div>
    </form>
  );
}
