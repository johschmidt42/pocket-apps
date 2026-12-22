import { Alert, AlertDescription } from "@pocket-apps/ui/components/alert";
import { Button } from "@pocket-apps/ui/components/button";
import { Card } from "@pocket-apps/ui/components/card";
import { ExternalLink, FileText, ImageIcon, LoaderCircle } from "lucide-react";
import type { ReactNode } from "react";
import type { ExtraFiles } from "../data-file/index.ts";
import { mediaType } from "./file-types.ts";
import { useFolderFile } from "./folder-file.ts";

/** The file of a receipt in the data file: an extra file in the app folder. */
export type StoredReceiptFile = {
  /** The name of the extra file, for example "2026-12-09-edeka.pdf". */
  name: string;
  /** The name of the file on the device, for example "Rechnung 4711.pdf". */
  originalName: string;
  /** The media type, for example "application/pdf". A cloud storage gives files without it. */
  type: string;
};

export type ReceiptFileViewProps = {
  /** The extra files of the app, from `useDataFile()`. */
  files: ExtraFiles | null;
  file: StoredReceiptFile;
  /** The name of the receipt, for the screen reader. */
  title: string;
};

/**
 * The file of a receipt from the app folder, in a card with its name: a photo, or a PDF file. A
 * phone (Chrome on Android) shows no PDF file in the page, so there "Öffnen" hands it to a viewer.
 */
export function ReceiptFileView({ files, file, title }: ReceiptFileViewProps) {
  const type = mediaType(file);
  const state = useFolderFile(files, file.name, type);

  const isPdf = type === "application/pdf";
  const Icon = type.startsWith("image/") ? ImageIcon : FileText;

  function body(): ReactNode {
    switch (state.kind) {
      case "loading":
        return (
          <p role="status" className="flex items-center gap-2 p-4 text-sm text-muted-foreground">
            <LoaderCircle aria-hidden="true" className="size-4 animate-spin" />
            Die Datei lädt …
          </p>
        );
      case "missing":
        return (
          <Alert variant="destructive" className="m-4 w-auto">
            <AlertDescription>
              Die Datei „{file.name}“ ist nicht mehr im App-Ordner.
            </AlertDescription>
          </Alert>
        );
      case "failed":
        return (
          <Alert variant="destructive" className="m-4 w-auto">
            <AlertDescription>Die Datei lädt nicht. Prüfe die Verbindung.</AlertDescription>
          </Alert>
        );
      case "ok":
        break;
    }
    if (type.startsWith("image/")) {
      return (
        <a
          href={state.url}
          target="_blank"
          rel="noreferrer"
          className="block cursor-pointer bg-muted"
        >
          <img
            src={state.url}
            alt={`Beleg: ${title}`}
            className="mx-auto max-h-[75vh] w-full object-contain"
          />
        </a>
      );
    }
    if (isPdf) {
      return (
        <>
          {/* Without the toolbar of the PDF viewer: "Öffnen" shows the full viewer. */}
          <iframe
            src={`${state.url}#toolbar=0&navpanes=0&view=FitH`}
            title={`Beleg: ${title}`}
            className="hidden h-[75vh] w-full bg-muted pointer-fine:block"
          />
          {/* A phone shows no PDF file in the page. */}
          <p className="hidden flex-col items-center gap-2 bg-muted px-4 py-10 text-center text-sm text-muted-foreground pointer-coarse:flex">
            <FileText aria-hidden="true" className="size-10" />
            Tippe auf „Öffnen“, um das PDF anzusehen.
          </p>
        </>
      );
    }
    return null;
  }

  return (
    <Card className="gap-0 py-0">
      <div className="flex min-w-0 items-center gap-3 border-b px-4 py-3">
        <Icon aria-hidden="true" className="size-4 shrink-0 text-muted-foreground" />
        <span className="min-w-0 flex-1 truncate text-sm font-medium">
          {file.originalName || file.name}
        </span>
        {state.kind === "ok" && (
          <Button asChild variant="outline" size="sm">
            <a href={state.url} target="_blank" rel="noreferrer">
              <ExternalLink data-icon="inline-start" />
              Öffnen
            </a>
          </Button>
        )}
      </div>
      {body()}
    </Card>
  );
}
