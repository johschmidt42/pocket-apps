import { SERVICE_NAMES, type CloudService } from "@pocket-apps/core/cloud-files";
import { Button } from "@pocket-apps/ui/components/button";
import { FileSearch, X } from "lucide-react";
import { Fragment, useState, type ReactNode } from "react";
import { CheckDocumentsDialog } from "./check-documents-dialog.tsx";
import { checkedDayText, placeText } from "./document-check.ts";
import { CloudLogo } from "./cloud-logo.tsx";
import type { DocumentLink, CloudFile } from "./schema.ts";

type CloudFileCardProps = {
  service: CloudService;
  /** The name of the document. */
  title: string;
  /**
   * The saved document with this file: the card shows its last check and the button to check it.
   * `null`: a file that the user just picked or uploaded.
   */
  saved: DocumentLink | null;
  /** The place of a file that the user just picked or uploaded, or `null`. */
  picked: CloudFile | null;
  /** The user takes the file out of the form: the fields for a link of their own show again. */
  onRemove: () => void;
};

/** The line below the name: where the file is, and for a saved document the last check. */
function placeLine(saved: DocumentLink | null, picked: CloudFile | null): string {
  // The logo tells the cloud: the line names only the file and its folder.
  if (saved === null) return picked === null ? "" : placeText(picked);
  const place = saved.cloudFile;
  if (place === null) return "Die App hat die Datei noch nicht geprüft.";
  const checked = `(geprüft am ${checkedDayText(place)})`;
  if (place.found) return `${placeText(place)} ${checked}`;
  const last = placeText(place);
  return `Nicht gefunden ${checked}${last === "" ? "" : ` · zuletzt: ${last}`}`;
}

/**
 * A text with a path, with a place to break the line after each "/": a long path such as
 * "/Apps/Pocket Apps/selbstaendig/Dokumente" breaks between its folders, not in a word.
 */
function withBreaks(text: string): ReactNode {
  const parts = text.split("/");
  return parts.map((part, index) => (
    // The text up to this part is the key: it is unique in the line.
    <Fragment key={parts.slice(0, index + 1).join("/")}>
      {index > 0 && "/"}
      {index > 0 && <wbr />}
      {part}
    </Fragment>
  ));
}

/**
 * The file in a cloud of a form for a document, in place of the fields "Name" and "Link": the
 * app took the name and the link from the cloud, so the user does not change them. The user can
 * pick another file with the buttons above it, or take the file out ("Datei abwählen"). A saved
 * document also has the button "In … prüfen". Use it only inside `DataFileProvider`.
 */
export function CloudFileCard({ service, title, saved, picked, onRemove }: CloudFileCardProps) {
  const [checking, setChecking] = useState(false);
  const line = placeLine(saved, picked);
  return (
    <div
      role="group"
      aria-label={`Datei in ${SERVICE_NAMES[service]}: ${title}`}
      className="flex items-start gap-3 rounded-xl bg-muted/50 p-3"
    >
      <span
        aria-hidden
        className="mt-0.5 flex size-9 shrink-0 items-center justify-center rounded-xl bg-background"
      >
        <CloudLogo service={service} className="size-4" />
      </span>
      <div className="flex min-w-0 flex-1 flex-col gap-2 text-sm wrap-break-word">
        <div className="flex flex-col">
          <span className="font-medium">{title}</span>
          {line !== "" && (
            <span
              className={
                saved?.cloudFile?.found === false
                  ? "text-xs text-destructive"
                  : "text-xs text-muted-foreground"
              }
            >
              {withBreaks(line)}
            </span>
          )}
        </div>
        <div className="flex flex-wrap gap-2">
          {saved !== null && (
            <Button
              // The button is in a form: it must not save the form.
              type="button"
              size="sm"
              variant="outline"
              onClick={() => {
                setChecking(true);
              }}
            >
              <FileSearch data-icon="inline-start" />
              In {SERVICE_NAMES[service]} prüfen
            </Button>
          )}
          <Button
            type="button"
            size="sm"
            variant="ghost"
            className="text-muted-foreground"
            onClick={onRemove}
          >
            <X data-icon="inline-start" />
            Datei abwählen
          </Button>
        </div>
      </div>
      {saved !== null && (
        <CheckDocumentsDialog
          open={checking}
          title={saved.title}
          documents={[{ document: saved, where: "" }]}
          onClose={() => {
            setChecking(false);
          }}
        />
      )}
    </div>
  );
}
