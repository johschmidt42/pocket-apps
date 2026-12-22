import { AiDataNotice, AiSetupNotice, type AiState, type AskAi } from "../ai/index.ts";
import { CameraButton } from "../camera-button.tsx";
import { FileButton } from "../file-button.tsx";
import { fileSize } from "./file-message.ts";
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

/** The German texts of the card: each app has its own word for a receipt. */
export type ReceiptFileTexts = {
  /** The heading, for example "Kassenbon". */
  title: string;
  /** What shows while there is no file. */
  empty: ReactNode;
  /** The label of the file input, for example "Bon-Datei". */
  inputLabel: string;
  /** The verb phrase after "Die KI …" in the setup notice: "liest deine Kassenbons". */
  feature: string;
  /** What goes to the AI, for `AiDataNotice`: "der Kassenbon". */
  data: string;
  reading: string;
  read: string;
  /** The question before the AI reads the file once more. */
  readAgainQuestion: string;
};

export type ReceiptFileCardProps = {
  texts: ReceiptFileTexts;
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
  /** The user goes on without the lost file: with the saved file, or with none. */
  onForget: () => void;
  onRead: (ask: AskAi, file: File) => void;
  onAbort: () => void;
  /** The user closed the setup of the AI. */
  onSetupClose: () => void;
};

/** The card of the form with the photo or the PDF file, and what the AI does with it. */
export function ReceiptFileCard({
  texts,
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
}: ReceiptFileCardProps) {
  return (
    <Card>
      <CardHeader>
        <CardTitle>
          <h3>{texts.title}</h3>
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
                {savedName === null ? "Ohne Datei weiter" : "Alte Datei behalten"}
              </Button>
            </AlertDescription>
          </Alert>
        ) : savedName !== null ? (
          <p className="flex min-w-0 items-center gap-2 text-sm">
            <Paperclip aria-hidden="true" className="size-4 shrink-0" />
            <span className="truncate">{savedName}</span>
          </p>
        ) : (
          <div className="text-sm text-muted-foreground">{texts.empty}</div>
        )}
        <div className="grid grid-cols-1 gap-2 sm:flex">
          <CameraButton variant="outline" inputLabel="Kamera" disabled={disabled} onFile={onPick}>
            <Camera data-icon="inline-start" />
            Foto aufnehmen
          </CameraButton>
          <FileButton
            variant={(file ?? savedName) ? "outline" : "default"}
            accept="image/*,application/pdf"
            inputLabel={texts.inputLabel}
            disabled={disabled}
            onFile={onPick}
          >
            <Paperclip data-icon="inline-start" />
            {(file ?? savedName) ? "Andere Datei wählen" : "Datei wählen"}
          </FileButton>
        </div>
        {file && aiPart(file)}
      </CardContent>
    </Card>
  );

  /** The notice and the button of the AI, or what the AI needs first. */
  function aiPart(picked: File): ReactNode {
    switch (ai.status) {
      case "loading":
        return null;
      case "not-set-up":
        return <AiSetupNotice feature={texts.feature} onClose={onSetupClose} />;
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
        <AiDataNotice provider={ai.provider} data={texts.data} />
        {status === "reading" && (
          <div className="flex items-center justify-between gap-2">
            <p role="status" className="flex items-center gap-2 text-sm text-muted-foreground">
              <LoaderCircle aria-hidden="true" className="size-4 animate-spin" />
              {texts.reading}
            </p>
            <Button type="button" variant="ghost" size="sm" onClick={onAbort}>
              Abbrechen
            </Button>
          </div>
        )}
        {status === "read" && (
          <div className="flex flex-wrap items-center justify-between gap-2">
            <p className="flex items-center gap-2 text-sm text-muted-foreground">
              <CircleCheck aria-hidden="true" className="size-4 text-chart-3" />
              {texts.read}
            </p>
            <Button
              type="button"
              variant="ghost"
              size="sm"
              disabled={disabled}
              onClick={() => {
                if (window.confirm(texts.readAgainQuestion)) onRead(ask, picked);
              }}
            >
              <RotateCcw data-icon="inline-start" />
              Noch einmal lesen
            </Button>
          </div>
        )}
        {status === "idle" && (
          <Button
            type="button"
            className="self-start"
            disabled={disabled}
            onClick={() => {
              onRead(ask, picked);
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
