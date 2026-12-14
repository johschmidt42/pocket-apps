import { Alert, AlertDescription } from "@pocket-apps/ui/components/alert";
import { Button } from "@pocket-apps/ui/components/button";
import { Label } from "@pocket-apps/ui/components/label";
import { Textarea } from "@pocket-apps/ui/components/textarea";
import { Camera, FileText, ImageIcon, LoaderCircle, Sparkles, X } from "lucide-react";
import { useEffect, useId, useRef, useState } from "react";
import { CameraButton } from "../camera-button.tsx";
import { FileButton } from "../file-button.tsx";
import { AiDataNotice } from "./ai-data-notice.tsx";
import type { AiMessage } from "./ask.ts";
import { imageForAi, imageMessage, type AiImage } from "./images.ts";
import { pdfForAi, pdfMessage, type AiPdf } from "./pdfs.ts";
import type { AiProvider } from "./settings.ts";
import { newId } from "../new-id.ts";

/** The message of the user: the text, the photos and the PDF file. */
export type AiUserMessage = Extract<AiMessage, { role: "user" }>;

export type AiReadFormProps = {
  provider: AiProvider;
  /** The label of the text field, for example "Text des Rezepts". */
  textLabel: string;
  /** The example in the empty text field, for example "z. B. aus einer Webseite kopiert". */
  placeholder: string;
  /**
   * The text of the message when the user gives only photos, for example "Hier sind Fotos des
   * Rezepts." The API needs a text with each message.
   */
  photoText: string;
  /** The user can add at most this many photos. */
  maxPhotos: number;
  /**
   * The text of the message when the user gives only a PDF file, for example "Hier ist ein PDF mit
   * dem Rezept." With this text, the form also takes one PDF file. Without it, only photos.
   */
  pdfText?: string | undefined;
  /** What the request sends, for `AiDataNotice`, for example "dein Text und deine Fotos". */
  data: string;
  /** The status while the request runs, for example "Die KI liest das Rezept …". */
  readingText: string;
  /** The text of the button that starts the request, for example "Rezept lesen". */
  submitLabel: string;
  /**
   * Sends the request. Gives a German error message, or `null` when the request is done or
   * canceled. When it is done, the app usually closes the form and shows what the AI read.
   */
  read: (message: AiUserMessage, signal: AbortSignal) => Promise<string | null>;
};

type Photo = { id: string; name: string; image: AiImage };

type Pdf = { name: string; pdf: AiPdf };

type Phase = { kind: "idle" } | { kind: "reading" } | { kind: "error"; message: string };

/**
 * One request to the AI from a text, photos and (with `pdfText`) a PDF file, without a chat: for
 * example "Rezept mit KI lesen". The form has the text field, the buttons for the files, the notice
 * of the data, and a spinner with "Abbrechen" while the request runs. After an error, the text and
 * the files stay.
 * Use it inside `AiGate`: it gives the provider.
 */
export function AiReadForm({
  provider,
  textLabel,
  placeholder,
  photoText,
  maxPhotos,
  pdfText,
  data,
  readingText,
  submitLabel,
  read,
}: AiReadFormProps) {
  const textId = useId();
  const [text, setText] = useState("");
  const [photos, setPhotos] = useState<Photo[]>([]);
  const [pdf, setPdf] = useState<Pdf | null>(null);
  const [phase, setPhase] = useState<Phase>({ kind: "idle" });
  const [inputError, setInputError] = useState<string | null>(null);
  const request = useRef<AbortController | null>(null);

  // Cancel a running request when the form closes.
  useEffect(() => {
    return () => {
      request.current?.abort();
    };
  }, []);

  async function send() {
    const trimmed = text.trim();
    const filesText = [pdf && pdfText, photos.length > 0 && photoText].filter(Boolean).join(" ");
    setPhase({ kind: "reading" });
    const controller = new AbortController();
    request.current = controller;
    const error = await read(
      {
        role: "user",
        text: trimmed === "" ? filesText : trimmed,
        ...(photos.length > 0 && { images: photos.map((photo) => photo.image) }),
        ...(pdf && { pdfs: [pdf.pdf] }),
      },
      controller.signal,
    );
    setPhase(error === null ? { kind: "idle" } : { kind: "error", message: error });
  }

  async function addPhoto(file: File) {
    const check = await imageForAi(file);
    if (check.kind !== "ok") {
      setInputError(imageMessage(check));
      return;
    }
    setInputError(null);
    setPhotos((current) =>
      [...current, { id: newId(), name: file.name, image: check.image }].slice(0, maxPhotos),
    );
  }

  async function addPdf(file: File) {
    const check = await pdfForAi(file);
    if (check.kind !== "ok") {
      setInputError(pdfMessage(check));
      return;
    }
    setInputError(null);
    setPdf({ name: file.name, pdf: check.pdf });
  }

  const takesPdf = pdfText !== undefined;
  const reading = phase.kind === "reading";
  const full = photos.length >= maxPhotos;

  return (
    <form
      // `min-w-0`: a dialog is a grid. Without it, a long file name makes the dialog too wide.
      className="flex min-w-0 flex-col gap-4"
      noValidate
      onSubmit={(event) => {
        event.preventDefault();
        if (text.trim() === "" && photos.length === 0 && pdf === null) {
          setInputError(
            takesPdf
              ? "Gib einen Text ein, oder wähle ein Foto oder ein PDF."
              : "Gib einen Text ein, oder wähle ein Foto.",
          );
          return;
        }
        setInputError(null);
        void send();
      }}
    >
      <div className="flex flex-col gap-2">
        <Label htmlFor={textId}>{textLabel}</Label>
        <Textarea
          id={textId}
          className="max-h-60 min-h-28"
          value={text}
          placeholder={placeholder}
          disabled={reading}
          onChange={(event) => {
            setText(event.target.value);
          }}
        />
      </div>

      <div className="flex flex-col gap-2">
        <div className="flex flex-wrap items-center gap-2">
          {/* Only on phones and tablets: there, a photo is one tap away. */}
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
          {takesPdf && (
            <FileButton
              variant="outline"
              size="sm"
              accept="application/pdf"
              inputLabel="PDF-Datei"
              disabled={reading || pdf !== null}
              onFile={(file) => void addPdf(file)}
            >
              <FileText data-icon="inline-start" />
              PDF wählen
            </FileButton>
          )}
          <span className="text-xs text-muted-foreground">
            Bis zu {maxPhotos} Fotos{takesPdf && " und 1 PDF"}
          </span>
        </div>
        {(photos.length > 0 || pdf) && (
          <ul
            aria-label={takesPdf ? "Gewählte Dateien" : "Gewählte Fotos"}
            className="flex flex-col gap-1"
          >
            {pdf && (
              <li className="flex min-w-0 items-center gap-1 text-sm">
                <FileText aria-hidden="true" className="size-4 shrink-0" />
                <span className="truncate">{pdf.name}</span>
                <Button
                  type="button"
                  variant="ghost"
                  size="icon-sm"
                  aria-label={`${pdf.name} entfernen`}
                  disabled={reading}
                  onClick={() => {
                    setPdf(null);
                  }}
                >
                  <X />
                </Button>
              </li>
            )}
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
        <AiDataNotice provider={provider} data={data} />
        {reading ? (
          <div className="flex items-center justify-between gap-2">
            <p role="status" className="flex items-center gap-2 text-sm text-muted-foreground">
              <LoaderCircle aria-hidden="true" className="size-4 animate-spin" />
              {readingText}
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
            {submitLabel}
          </Button>
        )}
      </div>
    </form>
  );
}
