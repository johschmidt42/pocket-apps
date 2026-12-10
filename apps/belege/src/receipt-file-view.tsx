import { Alert, AlertDescription } from "@pocket-apps/ui/components/alert";
import { Button } from "@pocket-apps/ui/components/button";
import { ExternalLink, LoaderCircle } from "lucide-react";
import { useEffect, useState } from "react";
import { mediaType } from "./file-types.ts";
import { useDataFile, type ReceiptFile } from "./schema.ts";

type FileState =
  { kind: "loading" } | { kind: "ok"; url: string } | { kind: "missing" } | { kind: "failed" };

export type ReceiptFileViewProps = { file: ReceiptFile; title: string };

/**
 * The file of a receipt from the app folder: a photo, or a PDF file. A phone (Chrome on Android)
 * shows no PDF file in the page, so there the link "PDF öffnen" hands it to a PDF viewer.
 */
export function ReceiptFileView({ file, title }: ReceiptFileViewProps) {
  const { files } = useDataFile();
  const [state, setState] = useState<FileState>({ kind: "loading" });
  const type = mediaType(file);

  // The file is in the data folder (an external system).
  useEffect(() => {
    let active = true;
    let url: string | null = null;
    const read = files ? files.read(file.name) : Promise.resolve(null);
    read.then(
      (blob) => {
        if (!active) return;
        if (!blob) {
          setState({ kind: "missing" });
          return;
        }
        // A cloud storage gives the bytes without their type: the browser needs it to show them.
        url = URL.createObjectURL(new Blob([blob], { type }));
        setState({ kind: "ok", url });
      },
      () => {
        if (active) setState({ kind: "failed" });
      },
    );
    return () => {
      active = false;
      if (url !== null) URL.revokeObjectURL(url);
    };
  }, [files, file.name, type]);

  switch (state.kind) {
    case "loading":
      return (
        <p role="status" className="flex items-center gap-2 text-sm text-muted-foreground">
          <LoaderCircle aria-hidden="true" className="size-4 animate-spin" />
          Die Datei lädt …
        </p>
      );
    case "missing":
      return (
        <Alert variant="destructive">
          <AlertDescription>Die Datei „{file.name}“ ist nicht mehr im App-Ordner.</AlertDescription>
        </Alert>
      );
    case "failed":
      return (
        <Alert variant="destructive">
          <AlertDescription>Die Datei lädt nicht. Prüfe die Verbindung.</AlertDescription>
        </Alert>
      );
    case "ok":
      break;
  }
  const isPdf = type === "application/pdf";
  return (
    <div className="flex flex-col gap-2">
      {type.startsWith("image/") ? (
        <a href={state.url} target="_blank" rel="noreferrer" className="block cursor-pointer">
          <img
            src={state.url}
            alt={`Beleg: ${title}`}
            className="max-h-[70vh] w-full rounded-xl border bg-muted object-contain"
          />
        </a>
      ) : (
        isPdf && (
          <iframe
            src={state.url}
            title={`Beleg: ${title}`}
            className="hidden h-[75vh] w-full rounded-xl border pointer-fine:block"
          />
        )
      )}
      <Button asChild variant="outline" size="sm" className="self-start">
        <a href={state.url} target="_blank" rel="noreferrer">
          <ExternalLink data-icon="inline-start" />
          {isPdf ? "PDF öffnen" : "Datei öffnen"}
        </a>
      </Button>
    </div>
  );
}
