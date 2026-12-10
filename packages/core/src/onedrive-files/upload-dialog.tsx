import { Button } from "@pocket-apps/ui/components/button";
import { Progress } from "@pocket-apps/ui/components/progress";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@pocket-apps/ui/components/dialog";
import { Upload, X } from "lucide-react";
import { useEffect, useRef, useState } from "react";
import { errorText } from "../error-text.ts";
import { OneDriveAccess } from "./access.tsx";
import type { PickedFile } from "./file-dialog.tsx";
import { useOneDriveFiles } from "./files-context.ts";

type OneDriveUploadDialogProps = {
  /** The file of the device to upload. `null`: the dialog is closed. */
  file: File | null;
  /** The folder in the app folder, for example "selbstaendig/Dokumente". */
  folder: string;
  /** The file is in OneDrive: its name, its web address and its folder. The dialog does not close itself. */
  onUploaded: (file: PickedFile) => void;
  onClose: () => void;
};

const LOGIN_REASON =
  "Zum Hochladen braucht die App deine Anmeldung bei OneDrive. Sie schreibt nur in ihren eigenen Ordner. Bei der ersten Anmeldung fragt Microsoft, ob du das erlaubst.";

/**
 * Uploads a file of the device into a folder of the app folder in OneDrive
 * ("Apps/Pocket Apps/…"), after a click on "Hochladen". The login runs in a window of its own if
 * there is none. It gives the name, the web address and the folder of the new file, as
 * `OneDriveFileDialog` does for a picked file. Tests give a fake OneDrive with
 * `OneDriveFilesContext`.
 */
export function OneDriveUploadDialog({
  file,
  folder,
  onUploaded,
  onClose,
}: OneDriveUploadDialogProps) {
  return (
    // The dialog has no trigger. Thus it calls onOpenChange only to close.
    <Dialog open={file !== null} onOpenChange={onClose}>
      <DialogContent className="max-h-[calc(100dvh-2rem)] overflow-y-auto">
        <DialogHeader>
          <DialogTitle>In OneDrive hochladen</DialogTitle>
          <DialogDescription>
            Die App legt die Datei in OneDrive in den Ordner „Apps/Pocket Apps/{folder}“. Du kannst
            sie dort später verschieben: Der Link bleibt gültig.
          </DialogDescription>
        </DialogHeader>
        {/* The file shows also during the login: the person sees what goes to OneDrive. */}
        {file !== null && (
          <p className="text-sm wrap-anywhere">
            <span className="font-medium">{file.name}</span>{" "}
            <span className="text-muted-foreground">({sizeText(file.size)})</span>
          </p>
        )}
        {file !== null && (
          <OneDriveAccess reason={LOGIN_REASON} login="upload">
            {(loginLost) => (
              <UploadStep
                // A new file starts a new upload.
                key={`${file.name}-${String(file.size)}-${String(file.lastModified)}`}
                file={file}
                folder={folder}
                onUploaded={onUploaded}
                loginLost={loginLost}
              />
            )}
          </OneDriveAccess>
        )}
      </DialogContent>
    </Dialog>
  );
}

/** What the upload does. `message` is a German error. */
/**
 * What the upload does. `sent`: how much of the file is sent, from 0 to 1. `message`: a German
 * error. `stopped`: the person stopped the last upload.
 */
type UploadState =
  | { kind: "ready"; stopped: boolean }
  | { kind: "running"; sent: number }
  | { kind: "done" }
  | { kind: "failed"; message: string };

type UploadStepProps = {
  file: File;
  folder: string;
  onUploaded: (file: PickedFile) => void;
  /** The upload failed because the login ended or needs a new permission. */
  loginLost: () => void;
};

/** The size of a file as German text, for example "1,2 MB" or "350 KB". */
function sizeText(bytes: number): string {
  if (bytes < 1024 * 1024) return `${String(Math.max(1, Math.round(bytes / 1024)))} KB`;
  return `${(bytes / (1024 * 1024)).toLocaleString("de-DE", { maximumFractionDigits: 1 })} MB`;
}

function UploadStep({ file, folder, onUploaded, loginLost }: UploadStepProps) {
  const files = useOneDriveFiles();
  const [upload, setUpload] = useState<UploadState>({ kind: "ready", stopped: false });
  /** Stops the running upload. */
  const stop = useRef<AbortController | null>(null);

  // A dialog that closes stops the upload: then OneDrive keeps no file.
  useEffect(
    () => () => {
      stop.current?.abort();
    },
    [],
  );

  async function start() {
    const controller = new AbortController();
    stop.current = controller;
    setUpload({ kind: "running", sent: 0 });
    try {
      const item = await files.upload(file, folder, {
        signal: controller.signal,
        onProgress: (sent) => {
          setUpload({ kind: "running", sent });
        },
      });
      // The app closes the dialog. Until then, a second click must not upload the file again.
      setUpload({ kind: "done" });
      onUploaded({ name: item.name, link: item.link, folder: item.folder });
    } catch (error) {
      if (controller.signal.aborted) {
        setUpload({ kind: "ready", stopped: true });
        return;
      }
      // A login that ended, or a login without the write permission: the login shows again.
      const hasAccess = await files.uploadLogin.hasAccess().catch(() => true);
      if (hasAccess) {
        setUpload({ kind: "failed", message: errorText(error) });
      } else {
        loginLost();
      }
    } finally {
      stop.current = null;
    }
  }

  if (upload.kind === "running") {
    const percent = Math.round(upload.sent * 100);
    return (
      <div className="flex flex-col gap-3">
        <Progress value={percent} aria-label="Fortschritt des Hochladens" />
        <p className="text-sm text-muted-foreground tabular-nums">
          {/* All bytes are sent: OneDrive still writes the file. */}
          {upload.sent < 1 ? `Lädt hoch … ${String(percent)} %` : "OneDrive speichert die Datei …"}
        </p>
        <Button
          variant="outline"
          className="self-end"
          onClick={() => {
            stop.current?.abort();
          }}
        >
          <X data-icon="inline-start" />
          Abbrechen
        </Button>
      </div>
    );
  }

  return (
    <div className="flex flex-col gap-4">
      {upload.kind === "failed" && (
        <p role="alert" className="text-sm text-destructive">
          {upload.message}
        </p>
      )}
      {upload.kind === "ready" && upload.stopped && (
        <p role="status" className="text-sm text-muted-foreground">
          Abgebrochen. Die Datei ist nicht in OneDrive.
        </p>
      )}
      <Button
        className="self-end"
        disabled={upload.kind === "done"}
        onClick={() => {
          void start();
        }}
      >
        <Upload data-icon="inline-start" />
        {upload.kind === "failed"
          ? "Erneut versuchen"
          : upload.kind === "done"
            ? "Hochgeladen"
            : "Hochladen"}
      </Button>
    </div>
  );
}
