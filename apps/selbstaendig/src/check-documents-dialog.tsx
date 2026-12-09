import { errorText } from "@pocket-apps/core/error-text";
import {
  OneDriveAccess,
  useOneDriveFiles,
  type OneDriveFiles,
} from "@pocket-apps/core/onedrive-files";
import { Button } from "@pocket-apps/ui/components/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@pocket-apps/ui/components/dialog";
import { useEffect, useEffectEvent, useId, useRef, useState, type ReactNode } from "react";
import {
  changeText,
  placeAfter,
  placeText,
  summarize,
  type CardDocument,
  type CheckedDocument,
  type CheckResult,
} from "./document-check.ts";
import { setPlaces } from "./documents.ts";
import { documentCountText } from "./facts.ts";
import { MissingDocumentRow } from "./missing-document-row.tsx";
import { ResultRow } from "./result-row.tsx";
import { useDataFile } from "./schema.ts";

type CheckDocumentsDialogProps = {
  open: boolean;
  /** What the dialog checks, for the text below the title, for example "Steuer". */
  title: string;
  /** The documents to check. The dialog leaves out each link that has no file in OneDrive. */
  documents: readonly CardDocument[];
  onClose: () => void;
};

const LOGIN_REASON =
  "Dafür braucht die App deine Anmeldung bei OneDrive. Bei der ersten Anmeldung fragt Microsoft, ob du das erlaubst. Die App ändert dort nichts.";

/**
 * Checks documents in OneDrive: for each file, if it is still there, and in which folder and
 * under which name. It saves the result at each document, and shows the files that are gone,
 * moved or renamed. The login runs in a window of its own if there is none. Use it only inside
 * `DataFileProvider`.
 */
export function CheckDocumentsDialog({
  open,
  title,
  documents,
  onClose,
}: CheckDocumentsDialogProps) {
  return (
    // The dialog has no trigger. Thus it calls onOpenChange only to close.
    <Dialog open={open} onOpenChange={onClose}>
      <DialogContent className="max-h-[calc(100dvh-2rem)] overflow-y-auto">
        <DialogHeader>
          <DialogTitle>Dokumente prüfen</DialogTitle>
          <DialogDescription>
            {title}: Die App sieht nach, ob die Dateien in OneDrive noch da sind und wo sie liegen.
          </DialogDescription>
        </DialogHeader>
        {/* Each time the dialog opens, the check starts anew. */}
        {open && (
          <OneDriveAccess reason={LOGIN_REASON}>
            {(loginLost) => <CheckRun documents={documents} loginLost={loginLost} />}
          </OneDriveAccess>
        )}
        <DialogFooter>
          <Button variant="outline" onClick={onClose}>
            Schließen
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}

/**
 * Asks OneDrive for the file of a link. "login-lost": the login ended in the meantime. Then the
 * login shows again, not an error of a request.
 */
async function checkFile(files: OneDriveFiles, link: string): Promise<CheckResult | "login-lost"> {
  try {
    const file = await files.find(link);
    return file === null
      ? { kind: "missing" }
      : { kind: "found", fileName: file.name, folder: file.folder };
  } catch (error) {
    const hasAccess = await files.hasAccess().catch(() => true);
    return hasAccess ? { kind: "failed", message: errorText(error) } : "login-lost";
  }
}

type CheckRunProps = {
  documents: readonly CardDocument[];
  /** A request failed because the login ended in the meantime. */
  loginLost: () => void;
};

function CheckRun({ documents, loginLost }: CheckRunProps) {
  const files = useOneDriveFiles();
  const { update } = useDataFile();
  // The documents of the start: the check changes the data, but not the list of the dialog.
  const [checkable] = useState(() => documents.filter((item) => files.canFind(item.document.link)));
  const [skipped] = useState(() => documents.length - checkable.length);
  const [checked, setChecked] = useState<CheckedDocument[]>([]);
  // A list without a file in OneDrive has nothing to check.
  const [finished, setFinished] = useState(checkable.length === 0);

  /** The results so far, at once: the next answer can come before the next render. */
  const results = useRef<CheckedDocument[]>([]);

  /**
   * Shows and saves the result of the document `index` at once: a dialog that closes during the
   * check keeps the results so far. False: the check stops.
   */
  const onResult = useEffectEvent((index: number, result: CheckResult | "login-lost") => {
    if (result === "login-lost") {
      loginLost();
      return false;
    }
    const item = checkable[index];
    if (item === undefined) return false;
    const before = item.document.oneDrive;
    const place = placeAfter(before, result, new Date());
    if (place !== null) {
      update((business) => setPlaces(business, new Map([[item.document.id, place]])));
    }
    results.current = [...results.current, { item, result, before }];
    setChecked(results.current);
    if (index === checkable.length - 1) setFinished(true);
    return true;
  });
  // One file after the other. A dialog that closes stops the check.
  useEffect(() => {
    let stopped = false;
    results.current = [];
    const checkFrom = (index: number) => {
      const item = checkable[index];
      if (item === undefined) return;
      void checkFile(files, item.document.link).then((result) => {
        if (!stopped && onResult(index, result)) checkFrom(index + 1);
      });
    };
    checkFrom(0);
    return () => {
      stopped = true;
    };
  }, [files, checkable]);

  if (!finished) {
    return (
      <p role="status" className="text-sm text-muted-foreground">
        {checked.length} von {checkable.length} geprüft …
      </p>
    );
  }
  return <SummaryView checked={checked} skipped={skipped} />;
}

/** The result of the check: the files that are gone first, then the moved and renamed files. */
function SummaryView({
  checked,
  skipped,
}: {
  checked: readonly CheckedDocument[];
  skipped: number;
}) {
  const { missing, changed, failed, unchanged } = summarize(checked);
  const single = checked.length === 1 ? unchanged[0] : undefined;

  return (
    <div className="flex flex-col gap-4 text-sm">
      <div className="flex flex-col gap-1">
        <p role="status" className="font-medium">
          {documentCountText(checked.length)} geprüft.
          {missing.length === 0 && failed.length === 0 && " Alle Dateien sind da."}
        </p>
        {/* The check of one document tells where its file is. */}
        {single !== undefined && (
          <p className="wrap-anywhere text-muted-foreground">Gefunden: {placeText(single)}</p>
        )}
      </div>
      {missing.length > 0 && (
        <ResultSection
          heading="Nicht gefunden"
          hint="Vielleicht liegt die Datei im Papierkorb von OneDrive. Hole sie dort zurück, dann gilt der Link wieder. Oder wähle die Datei neu."
        >
          {missing.map(({ item, before }) => (
            <MissingDocumentRow
              key={item.document.id}
              item={item}
              lastText={before === null ? "" : placeText(before)}
            />
          ))}
        </ResultSection>
      )}
      {changed.length > 0 && (
        <ResultSection heading="Verschoben oder umbenannt" hint="Die Links gelten weiter.">
          {changed.map((file) => (
            <ResultRow key={file.entry.item.document.id} item={file.entry.item}>
              {changeText(file)}
            </ResultRow>
          ))}
        </ResultSection>
      )}
      {failed.length > 0 && (
        <ResultSection heading="Nicht geprüft" hint="Versuche es später noch einmal.">
          {failed.map(({ entry, message }) => (
            <ResultRow key={entry.item.document.id} item={entry.item}>
              {message}
            </ResultRow>
          ))}
        </ResultSection>
      )}
      {single === undefined &&
        unchanged.length > 0 &&
        (changed.length > 0 || missing.length > 0 || failed.length > 0) && (
          <p className="text-muted-foreground">
            {unchanged.length === 1
              ? "1 Datei ist unverändert an ihrem Ort."
              : `${String(unchanged.length)} Dateien sind unverändert an ihrem Ort.`}
          </p>
        )}
      {skipped > 0 && (
        <p className="text-muted-foreground">
          {skipped === 1
            ? "1 Link führt nicht zu einer Datei in OneDrive. Die App prüft ihn nicht."
            : `${String(skipped)} Links führen nicht zu einer Datei in OneDrive. Die App prüft sie nicht.`}
        </p>
      )}
    </div>
  );
}

function ResultSection({
  heading,
  hint,
  children,
}: {
  heading: string;
  hint: string;
  children: ReactNode;
}) {
  const headingId = useId();
  return (
    <section aria-labelledby={headingId} className="flex flex-col gap-2">
      <h3 id={headingId} className="font-semibold">
        {heading}
      </h3>
      <ul aria-labelledby={headingId} className="flex flex-col gap-2">
        {children}
      </ul>
      <p className="text-xs text-muted-foreground">{hint}</p>
    </section>
  );
}
