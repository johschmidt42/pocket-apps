import { Button } from "@pocket-apps/ui/components/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@pocket-apps/ui/components/dialog";
import { FileWarning, FileSearch } from "lucide-react";
import { useState } from "react";
import { CheckDocumentsDialog } from "./check-documents-dialog.tsx";
import {
  checkedDayText,
  missingDocuments,
  placeText,
  type CardDocument,
} from "./document-check.ts";
import { MissingDocumentRow } from "./missing-document-row.tsx";
import { useDataFile } from "./schema.ts";

/** What the notice shows: nothing more, the list of the missing documents, or a new check. */
type View = { kind: "closed" } | { kind: "list"; round: number } | { kind: "check" };

/** "1 Dokument" or "3 Dokumente": the number of missing documents for the notice. */
function missingCountText(count: number): string {
  return count === 1 ? "1 Dokument nicht gefunden" : `${String(count)} Dokumente nicht gefunden`;
}

/**
 * The notice above the tabs when the last check did not find some files in their cloud. It stays
 * until the user decides about each document: "Ansehen" opens the list of these documents with
 * "Neu wählen" and "Entfernen", and a new check of all of them. The list comes from the data file,
 * so it stays after a reload and on all devices. Use it only inside `DataFileProvider`.
 */
export function MissingDocumentsNotice() {
  const { data } = useDataFile();
  const [view, setView] = useState<View>({ kind: "closed" });
  const missing = missingDocuments(data);
  // The notice stays while its dialogs are open: the last document can leave the list there.
  if (missing.length === 0 && view.kind === "closed") return null;

  return (
    <>
      {missing.length > 0 && (
        <div className="flex flex-wrap items-center justify-between gap-x-3 gap-y-2 rounded-xl border border-destructive/30 bg-destructive/5 px-3 py-2 text-sm">
          <p className="flex min-w-0 items-center gap-2 font-medium">
            <FileWarning className="size-4 shrink-0 text-destructive" aria-hidden />
            {missingCountText(missing.length)}
          </p>
          <Button
            size="sm"
            variant="outline"
            onClick={() => {
              setView({ kind: "list", round: 0 });
            }}
          >
            Ansehen
          </Button>
        </div>
      )}
      <Dialog
        open={view.kind === "list"}
        onOpenChange={() => {
          setView({ kind: "closed" });
        }}
      >
        <DialogContent className="max-h-[calc(100dvh-2rem)] overflow-y-auto">
          <DialogHeader>
            <DialogTitle>Fehlende Dokumente</DialogTitle>
            <DialogDescription>
              Die letzte Prüfung hat diese Dateien in OneDrive oder Dropbox nicht gefunden. Wähle
              die Datei neu, oder entferne das Dokument.
            </DialogDescription>
          </DialogHeader>
          {/* A new round shows the list of that moment: the rows of the round before go. */}
          {view.kind === "list" && <MissingList key={view.round} documents={missing} />}
          <DialogFooter className="sm:justify-between">
            <Button
              variant="outline"
              disabled={missing.length === 0}
              onClick={() => {
                setView({ kind: "check" });
              }}
            >
              <FileSearch data-icon="inline-start" />
              Erneut prüfen
            </Button>
            <Button
              onClick={() => {
                setView({ kind: "closed" });
              }}
            >
              Schließen
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
      {view.kind === "check" && (
        <CheckDocumentsDialog
          open
          title="Fehlende Dokumente"
          documents={missing}
          onClose={() => {
            setView({ kind: "list", round: Date.now() });
          }}
        />
      )}
    </>
  );
}

/** The missing documents at the time the list opened. A row stays after the user decided. */
function MissingList({ documents }: { documents: readonly CardDocument[] }) {
  const [shown] = useState(documents);
  if (shown.length === 0) {
    return <p className="text-sm text-muted-foreground">Alle Dateien sind wieder da.</p>;
  }
  return (
    <ul aria-label="Fehlende Dokumente" className="flex flex-col gap-2 text-sm">
      {shown.map((item) => {
        const place = item.document.cloudFile;
        // Only a document with a place can be missing.
        if (place === null) return null;
        return (
          <MissingDocumentRow
            key={item.document.id}
            item={item}
            service={place.service}
            lastText={placeText(place)}
            checkedText={`geprüft am ${checkedDayText(place)}`}
          />
        );
      })}
    </ul>
  );
}
