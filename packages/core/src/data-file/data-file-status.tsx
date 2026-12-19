import { Alert, AlertDescription } from "@pocket-apps/ui/components/alert";
import { Button } from "@pocket-apps/ui/components/button";
import { ArrowLeftRight } from "lucide-react";
import { useState } from "react";
import { showsAppOnly } from "../app-shell/install.ts";
import type { StorageKind } from "./folder.ts";
import { RawDataButton } from "./raw-data-button.tsx";
import type { RawFile } from "./raw-data-dialog.tsx";
import type { SaveStatus } from "./reducer.ts";
import { STORAGE_TEXTS } from "./storage-kinds.ts";

const STATUS_TEXT: Record<SaveStatus, string> = {
  saved: "Gespeichert",
  pending: "Speichert …",
  saving: "Speichert …",
  failed: "Speichern fehlgeschlagen",
  conflict: "Nicht gespeichert: Konflikt",
};

export type DataFileStatusProps = {
  folderName: string;
  /** The kind of the storage. The status line shows its icon. */
  folderKind: StorageKind;
  fileName: string;
  save: SaveStatus;
  error: string | null;
  /** With the save "conflict": a newer version of the app wrote the file. */
  newerFile: boolean;
  onRetry: () => void;
  onReload: () => void;
  onKeepMine: () => void;
  onChangeFolder: () => void;
  /** Reads the data file for the raw view. */
  readRaw: () => Promise<RawFile>;
};

/** The error of the last failed save, or null when a save worked since then. A conflict has its own message. */
function failureAfter(last: string | null, save: SaveStatus, error: string | null): string | null {
  if (save === "failed") return error;
  return save === "saved" || save === "conflict" ? null : last;
}

/**
 * The line under the header: where the data is (with the icon of the storage), whether it is
 * saved, and what to do on a problem. A click on the name shows the raw data of the file. On a
 * phone, the line shows only the name of the storage, not the file. A window with only the app (`showsAppOnly()`) shows
 * the line only on a problem. Else the state is there for screen readers.
 */
export function DataFileStatus(props: DataFileStatusProps) {
  const place = `${props.folderName} / ${props.fileName}`;
  const storage = STORAGE_TEXTS[props.folderKind];
  const Icon = storage.icon;
  // The app tries a failed save again and again. The message stays until a save works: else it comes and goes every few
  // seconds, and the app below it jumps. React allows this change of the state during the render.
  const [lastFailure, setLastFailure] = useState<string | null>(null);
  const failure = failureAfter(lastFailure, props.save, props.error);
  if (failure !== lastFailure) setLastFailure(failure);
  if (showsAppOnly() && failure === null && props.save !== "conflict") {
    return (
      <p role="status" className="sr-only">
        {STATUS_TEXT[props.save]}
      </p>
    );
  }
  return (
    <div className="border-b">
      <div className="mx-auto flex max-w-3xl flex-col gap-2 px-2 py-1.5">
        <div className="flex items-center justify-between gap-2">
          {/* On a phone, the status is a second line under the name. */}
          <p className="flex min-w-0 flex-col text-sm text-muted-foreground sm:flex-row sm:items-center sm:gap-x-1.5">
            <span className="flex min-w-0 items-center gap-1.5">
              <span title={storage.title} className="flex">
                <Icon role="img" aria-label={storage.title} className="size-4 shrink-0" />
              </span>
              <RawDataButton
                size="sm"
                variant="link"
                className="h-6 min-w-0 px-0 font-medium text-foreground sm:h-8 pointer-coarse:h-8"
                label={`${place}: Rohdaten ansehen`}
                hint="Rohdaten ansehen"
                fileName={props.fileName}
                folderName={props.folderName}
                unsaved={props.save !== "saved"}
                readRaw={props.readRaw}
              >
                <span className="truncate">
                  {props.folderName}
                  <span className="hidden sm:inline"> / {props.fileName}</span>
                </span>
              </RawDataButton>
            </span>
            <span aria-hidden="true" className="hidden sm:inline">
              ·
            </span>
            <span role="status" className="pl-5.5 text-xs sm:pl-0 sm:text-sm">
              {STATUS_TEXT[props.save]}
            </span>
          </p>
          {/* The button works only when all changes are saved. Then the change cannot lose data. */}
          <Button
            size="sm"
            variant="outline"
            className="shrink-0"
            aria-label="Speicherort wechseln"
            disabled={props.save !== "saved"}
            onClick={props.onChangeFolder}
          >
            <ArrowLeftRight data-icon="inline-start" />
            <span className="sm:hidden">Wechseln</span>
            <span className="hidden sm:inline">Speicherort wechseln</span>
          </Button>
        </div>
        {failure !== null && (
          <Alert variant="destructive">
            <AlertDescription className="flex flex-col items-start gap-2">
              <span>Speichern fehlgeschlagen: {failure}</span>
              <span>Die App versucht es gleich noch einmal.</span>
              <Button size="sm" variant="outline" onClick={props.onRetry}>
                Jetzt erneut versuchen
              </Button>
            </AlertDescription>
          </Alert>
        )}
        {props.save === "conflict" && (
          <Alert variant="destructive">
            <AlertDescription className="flex flex-col items-start gap-2">
              <span>
                {props.newerFile
                  ? "Ein anderes Gerät hat die Datei mit einer neueren Version der App gespeichert. Diese Version kann sie nicht ändern. Lade neu und trage deine letzte Änderung noch einmal ein."
                  : "Jemand hat die Datei woanders geändert, zum Beispiel auf einem anderen Rechner. Die App hat deine Änderungen hier noch nicht gespeichert."}
              </span>
              <span className="flex flex-wrap gap-2">
                <Button size="sm" variant="outline" onClick={props.onReload}>
                  Neu laden (meine Änderungen verwerfen)
                </Button>
                {!props.newerFile && (
                  <Button size="sm" onClick={props.onKeepMine}>
                    Meine Version speichern
                  </Button>
                )}
              </span>
            </AlertDescription>
          </Alert>
        )}
      </div>
    </div>
  );
}
