import {
  CLOUD_SERVICES,
  CloudAccess,
  useCloudFiles,
  type CloudFiles,
  type CloudService,
} from "@pocket-apps/core/cloud-files";
import { errorText } from "@pocket-apps/core/error-text";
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
import { fileRef, setPlaces, type FileRef } from "./documents.ts";
import { documentCountText } from "./facts.ts";
import { MissingDocumentRow } from "./missing-document-row.tsx";
import { ResultRow } from "./result-row.tsx";
import { useDataFile } from "./schema.ts";

type CheckDocumentsDialogProps = {
  open: boolean;
  /** What the dialog checks, for the text below the title, for example "Steuer". */
  title: string;
  /** The documents to check. The dialog leaves out each link without a file in a cloud. */
  documents: readonly CardDocument[];
  onClose: () => void;
};

const LOGIN_REASONS: Record<CloudService, string> = {
  onedrive:
    "Dafür braucht die App deine Anmeldung bei OneDrive. Bei der ersten Anmeldung fragt Microsoft, ob du das erlaubst. Die App ändert dort nichts.",
  dropbox:
    "Dafür braucht die App deine Anmeldung bei Dropbox. Bei der ersten Anmeldung fragt Dropbox, ob du das erlaubst, und auch das Hochladen. Die Prüfung ändert dort nichts.",
};

/** A document to check, and its file in the cloud. */
type Checkable = { item: CardDocument; ref: FileRef };

/**
 * Checks documents in OneDrive and Dropbox: for each file, if it is still there, and in which
 * folder and under which name. It saves the result at each document, and shows the files that are
 * gone, moved or renamed. The login runs in a window of its own if there is none. Use it only
 * inside `DataFileProvider`.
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
            {title}: Die App sieht nach, ob die Dateien noch da sind und wo sie liegen.
          </DialogDescription>
        </DialogHeader>
        {/* Each time the dialog opens, the check starts anew. */}
        {open && <Check documents={documents} />}
        <DialogFooter>
          <Button variant="outline" onClick={onClose}>
            Schließen
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}

/** The logins that the documents need, and then the check. */
function Check({ documents }: { documents: readonly CardDocument[] }) {
  const oneDrive = useCloudFiles("onedrive");
  // The documents of the start: the check changes the data, but not the list of the dialog.
  const [checkable] = useState(() =>
    documents.flatMap((item): Checkable[] => {
      const ref = fileRef(item.document.link, item.document.cloudFile, oneDrive.idOf);
      return ref === null ? [] : [{ item, ref }];
    }),
  );
  const [skipped] = useState(() => documents.length - checkable.length);
  const services = CLOUD_SERVICES.filter((service) =>
    checkable.some(({ ref }) => ref.service === service),
  );
  return (
    <Logins services={services}>
      {(loginLost) => <CheckRun checkable={checkable} skipped={skipped} loginLost={loginLost} />}
    </Logins>
  );
}

type LoginsProps = {
  services: readonly CloudService[];
  /** The content with all logins. It calls `loginLost` when the login of a cloud ended. */
  children: (loginLost: (service: CloudService) => void) => ReactNode;
};

/** Asks for the login of each cloud, one after the other, and then shows its content. */
function Logins({ services, children }: LoginsProps): ReactNode {
  const [service, ...rest] = services;
  if (service === undefined) return children(() => undefined);
  return (
    <CloudAccess service={service} reason={LOGIN_REASONS[service]}>
      {(lost) => (
        <Logins services={rest}>
          {(restLost) =>
            children((ended) => {
              if (ended === service) lost();
              else restLost(ended);
            })
          }
        </Logins>
      )}
    </CloudAccess>
  );
}

/**
 * Asks the cloud for a file. "login-lost": the login ended in the meantime. Then the login shows
 * again, not an error of a request.
 */
async function checkFile(files: CloudFiles, fileId: string): Promise<CheckResult | "login-lost"> {
  try {
    const file = await files.find(fileId);
    return file === null
      ? { kind: "missing" }
      : { kind: "found", fileName: file.name, folder: file.folder, link: file.link };
  } catch (error) {
    const hasAccess = await files.hasAccess().catch(() => true);
    return hasAccess ? { kind: "failed", message: errorText(error) } : "login-lost";
  }
}

type CheckRunProps = {
  checkable: readonly Checkable[];
  /** The number of links without a file in a cloud. */
  skipped: number;
  /** A request failed because the login of the cloud ended in the meantime. */
  loginLost: (service: CloudService) => void;
};

function CheckRun({ checkable, skipped, loginLost }: CheckRunProps) {
  const onedrive = useCloudFiles("onedrive");
  const dropbox = useCloudFiles("dropbox");
  const { update } = useDataFile();
  const [checked, setChecked] = useState<CheckedDocument[]>([]);
  // A list without a file in a cloud has nothing to check.
  const [finished, setFinished] = useState(checkable.length === 0);

  /** The results so far, at once: the next answer can come before the next render. */
  const results = useRef<CheckedDocument[]>([]);

  /**
   * Shows and saves the result of a document at once: a dialog that closes during the check keeps
   * the results so far. False: the check stops.
   */
  const onResult = useEffectEvent(
    ({ item, ref }: Checkable, result: CheckResult | "login-lost") => {
      if (result === "login-lost") {
        loginLost(ref.service);
        return false;
      }
      const { document } = item;
      const known = placeAfter(document, ref, result, new Date());
      if (known !== null)
        update((business) => setPlaces(business, new Map([[document.id, known]])));
      const entry = { item, service: ref.service, result, before: document.cloudFile };
      results.current = [...results.current, entry];
      setChecked(results.current);
      if (results.current.length === checkable.length) setFinished(true);
      return true;
    },
  );
  // One file after the other. A dialog that closes stops the check.
  useEffect(() => {
    let stopped = false;
    results.current = [];
    const checkFrom = (index: number) => {
      const next = checkable[index];
      if (next === undefined) return;
      const files = next.ref.service === "onedrive" ? onedrive : dropbox;
      void checkFile(files, next.ref.fileId).then((result) => {
        if (!stopped && onResult(next, result)) checkFrom(index + 1);
      });
    };
    checkFrom(0);
    return () => {
      stopped = true;
    };
  }, [onedrive, dropbox, checkable]);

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
          hint="Vielleicht liegt die Datei im Papierkorb der Cloud. Hole sie dort zurück und prüfe noch einmal. Oder wähle die Datei neu."
        >
          {missing.map(({ item, service, before }) => (
            <MissingDocumentRow
              key={item.document.id}
              item={item}
              service={service}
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
            ? "1 Link hat keine Datei, die die App prüfen kann."
            : `${String(skipped)} Links haben keine Datei, die die App prüfen kann.`}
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
