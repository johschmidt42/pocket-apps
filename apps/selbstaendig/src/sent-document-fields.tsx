import { useCloudFiles } from "@pocket-apps/core/cloud-files";
import { Input } from "@pocket-apps/ui/components/input";
import { Field } from "@pocket-apps/ui/field";
import { useId, type Dispatch, type SetStateAction } from "react";
import { sentDocumentErrorText, type SentDocumentError } from "./applications.ts";
import { CloudButtons } from "./cloud-buttons.tsx";
import { CloudFileCard } from "./cloud-file-card.tsx";
import { fileRef, placeFor, type KnownPlace } from "./documents.ts";

type SentDocumentFieldsProps = {
  /** The start of the IDs of the two inputs. Each form on the page has its own. */
  idPrefix: string;
  /** True for a step that is there already: the fields add one more document to it. */
  another?: boolean;
  link: string;
  title: string;
  /** The error to show, or `null`. */
  error: SentDocumentError | null;
  onLinkChange: (link: string) => void;
  /** The user picked a file in a cloud: its link and its place. */
  onPick: (picked: KnownPlace) => void;
  onTitleChange: Dispatch<SetStateAction<string>>;
  /** The place in the cloud of the file that the user picked or uploaded, or `null`. */
  known: KnownPlace | null;
};

/**
 * The fields for a document that the other side got with a step of an application, for example
 * the CV as a PDF. Both fields can stay empty.
 */
export function SentDocumentFields({
  idPrefix,
  another = false,
  link,
  title,
  error,
  onLinkChange,
  onPick,
  onTitleChange,
  known,
}: SentDocumentFieldsProps) {
  const oneDrive = useCloudFiles("onedrive");
  // A file in a cloud: its name and its link come from the cloud.
  const picked = placeFor(link, known);
  const ref = fileRef(link, picked, oneDrive.idOf);
  const headingId = useId();
  const hintId = useId();
  const linkError = sentDocumentErrorText(error, "link");
  const titleError = sentDocumentErrorText(error, "title");
  return (
    <div
      role="group"
      aria-labelledby={headingId}
      aria-describedby={hintId}
      className="flex flex-col gap-4 rounded-xl bg-muted/50 p-3"
    >
      <div className="flex flex-col gap-1">
        <p id={headingId} className="text-sm font-medium">
          {another ? "Weiteres Dokument (optional)" : "Gesendetes Dokument (optional)"}
        </p>
        <p id={hintId} className="text-xs text-muted-foreground">
          {another
            ? "Ein Dokument, das der Empfänger bei diesem Schritt auch bekommen hat. Die App speichert nur den Link."
            : "Zum Beispiel dein Lebenslauf als PDF, so wie ihn der Empfänger bekommen hat. Die App speichert nur den Link. Ein weiteres Dokument fügst du später am Schritt hinzu: „Bearbeiten“, dann der Stift."}
        </p>
      </div>
      <CloudButtons onPick={onPick} onTitleChange={onTitleChange} />
      {ref !== null ? (
        <CloudFileCard
          service={ref.service}
          title={title}
          saved={null}
          picked={picked}
          onRemove={() => {
            onLinkChange("");
            onTitleChange("");
          }}
        />
      ) : (
        <>
          <Field id={`${idPrefix}-link`} label="Link zum Dokument" error={linkError}>
            <Input
              id={`${idPrefix}-link`}
              inputMode="url"
              value={link}
              placeholder="https://…"
              aria-invalid={linkError !== null}
              onChange={(event) => {
                onLinkChange(event.target.value);
              }}
            />
          </Field>
          <Field id={`${idPrefix}-title`} label="Name des Dokuments" error={titleError}>
            <Input
              id={`${idPrefix}-title`}
              value={title}
              placeholder="z. B. Lebenslauf für Muster AG"
              aria-invalid={titleError !== null}
              onChange={(event) => {
                onTitleChange(event.target.value);
              }}
            />
          </Field>
        </>
      )}
    </div>
  );
}
