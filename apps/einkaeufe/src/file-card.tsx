import { AiDataNotice, AiSetupNotice, type AiState, type AskAi } from "@pocket-apps/core/ai";
import { CameraButton } from "@pocket-apps/core/camera-button";
import { FileButton } from "@pocket-apps/core/file-button";
import { fileSize } from "@pocket-apps/core/receipt-file";
import { Alert, AlertDescription } from "@pocket-apps/ui/components/alert";
import { Button } from "@pocket-apps/ui/components/button";
import { Card, CardContent, CardHeader, CardTitle } from "@pocket-apps/ui/components/card";
import {
  Camera,
  CircleCheck,
  FileText,
  LoaderCircle,
  Paperclip,
  RotateCcw,
  Sparkles,
  X,
} from "lucide-react";
import type { ReactNode } from "react";

export type FileCardProps = {
  /** The picked file. */
  file: File | null;
  /** The name of the saved file, or `null`. */
  savedName: string | null;
  /** The name of a picked file that is gone after a reload, or `null`. */
  lostName: string | null;
  ai: AiState;
  /** `reading`: the AI reads the file. `read`: it did. */
  status: "idle" | "reading" | "read";
  disabled: boolean;
  onPick: (file: File) => void;
  onClear: () => void;
  /** The user goes on without the lost file. */
  onForget: () => void;
  onRead: (ask: AskAi, file: File) => void;
  onAbort: () => void;
  /** The user closed the setup of the AI. */
  onSetupClose: () => void;
};

/** The card of the form with the photo or the PDF file, and what the AI does with it. */
export function FileCard({
  file,
  savedName,
  lostName,
  ai,
  status,
  disabled,
  onPick,
  onClear,
  onForget,
  onRead,
  onAbort,
  onSetupClose,
}: FileCardProps) {
  return (
    <Card>
      <CardHeader>
        <CardTitle>
          <h3>Kassenbon</h3>
        </CardTitle>
      </CardHeader>
      <CardContent className="flex flex-col gap-3">
        {file ? (
          <div className="flex min-w-0 items-center gap-2 rounded-xl border p-2 text-sm">
            <FileText aria-hidden="true" className="size-4 shrink-0" />
            <span className="min-w-0 flex-1 truncate">{file.name}</span>
            <span className="shrink-0 text-muted-foreground">{fileSize(file.size)}</span>
            <Button
              type="button"
              variant="ghost"
              size="icon-sm"
              aria-label={`${file.name} abwählen`}
              disabled={disabled}
              onClick={onClear}
            >
              <X />
            </Button>
          </div>
        ) : lostName !== null ? (
          <Alert>
            <AlertDescription className="flex flex-col items-start gap-2">
              Die Datei „{lostName}“ ist nach dem Neuladen weg. Wähle sie noch einmal.
              <Button type="button" variant="outline" size="sm" onClick={onForget}>
                Ohne Datei weiter
              </Button>
            </AlertDescription>
          </Alert>
        ) : savedName !== null ? (
          <p className="flex min-w-0 items-center gap-2 text-sm">
            <Paperclip aria-hidden="true" className="size-4 shrink-0" />
            <span className="truncate">{savedName}</span>
          </p>
        ) : (
          <p className="text-sm text-muted-foreground">
            Ein Foto, ein Bildschirmfoto oder ein PDF. Die KI liest den Bon und trägt alles ein.
          </p>
        )}
        <div className="grid grid-cols-1 gap-2 sm:flex">
          <CameraButton variant="outline" inputLabel="Kamera" disabled={disabled} onFile={onPick}>
            <Camera data-icon="inline-start" />
            Foto aufnehmen
          </CameraButton>
          <FileButton
            variant={(file ?? savedName) ? "outline" : "default"}
            accept="image/*,application/pdf"
            inputLabel="Bon-Datei"
            disabled={disabled}
            onFile={onPick}
          >
            <Paperclip data-icon="inline-start" />
            {(file ?? savedName) ? "Andere Datei wählen" : "Datei wählen"}
          </FileButton>
        </div>
        {/* Only with a mouse: a phone has no drag and drop of files. */}
        <p className="hidden text-xs text-muted-foreground pointer-fine:block">
          Tipp: Zieh die Datei auf die Seite, oder füge sie mit Strg+V ein (Mac: ⌘V).
        </p>
        {aiPart()}
      </CardContent>
    </Card>
  );

  /** The notice and the button of the AI, or what the AI needs first. */
  function aiPart(): ReactNode {
    switch (ai.status) {
      case "loading":
        return null;
      case "not-set-up":
        return <AiSetupNotice feature="liest deine Kassenbons" onClose={onSetupClose} />;
      case "error":
        return (
          <Alert variant="destructive">
            <AlertDescription>{ai.message}</AlertDescription>
          </Alert>
        );
      case "ready":
        break;
    }
    const { ask } = ai;
    return (
      <div className="flex flex-col gap-3 border-t pt-3">
        <AiDataNotice provider={ai.provider} data="der Kassenbon" />
        {file && status === "reading" && (
          <div className="flex items-center justify-between gap-2">
            <p role="status" className="flex items-center gap-2 text-sm text-muted-foreground">
              <LoaderCircle aria-hidden="true" className="size-4 animate-spin" />
              Die KI liest den Kassenbon …
            </p>
            <Button type="button" variant="ghost" size="sm" onClick={onAbort}>
              Abbrechen
            </Button>
          </div>
        )}
        {file && status === "read" && (
          <div className="flex flex-wrap items-center justify-between gap-2">
            <p className="flex items-center gap-2 text-sm text-muted-foreground">
              <CircleCheck aria-hidden="true" className="size-4 text-chart-3" />
              Die KI hat den Kassenbon gelesen.
            </p>
            <Button
              type="button"
              variant="ghost"
              size="sm"
              disabled={disabled}
              onClick={() => {
                const question =
                  "Die KI liest den Kassenbon noch einmal. Deine Änderungen an den Positionen gehen verloren.";
                if (window.confirm(question)) onRead(ask, file);
              }}
            >
              <RotateCcw data-icon="inline-start" />
              Noch einmal lesen
            </Button>
          </div>
        )}
        {file && status === "idle" && (
          <Button
            type="button"
            className="self-start"
            disabled={disabled}
            onClick={() => {
              onRead(ask, file);
            }}
          >
            <Sparkles data-icon="inline-start" />
            Mit KI lesen
          </Button>
        )}
      </div>
    );
  }
}
