import { useCloudFiles } from "@pocket-apps/core/cloud-files";
import { Input } from "@pocket-apps/ui/components/input";
import { Field } from "@pocket-apps/ui/field";
import { useId, type Dispatch, type SetStateAction } from "react";
import { CloudButtons } from "./cloud-buttons.tsx";
import { CloudFileCard } from "./cloud-file-card.tsx";
import {
  fileRef,
  placeFor,
  typedDocumentErrorText,
  type KnownPlace,
  type TypedDocumentError,
} from "./documents.ts";

type NewDocumentFieldsProps = {
  /** The start of the IDs of the two inputs. Each form on the page has its own. */
  idPrefix: string;
  heading: string;
  hint: string;
  /** An example for the name of the document. */
  titleExample: string;
  link: string;
  title: string;
  /** The error to show, or `null`. */
  error: TypedDocumentError | null;
  onLinkChange: (link: string) => void;
  /** The user picked a file in a cloud: its link and its place. */
  onPick: (picked: KnownPlace) => void;
  onTitleChange: Dispatch<SetStateAction<string>>;
  /** The place in the cloud of the file that the user picked or uploaded, or `null`. */
  known: KnownPlace | null;
};

/**
 * The fields for one new document in the form of another item: a step of an application or a fact.
 * Both fields can stay empty. `useNewDocument` keeps their state.
 */
export function NewDocumentFields({
  idPrefix,
  heading,
  hint,
  titleExample,
  link,
  title,
  error,
  onLinkChange,
  onPick,
  onTitleChange,
  known,
}: NewDocumentFieldsProps) {
  const oneDrive = useCloudFiles("onedrive");
  // A file in a cloud: its name and its link come from the cloud.
  const picked = placeFor(link, known);
  const ref = fileRef(link, picked, oneDrive.idOf);
  const headingId = useId();
  const hintId = useId();
  const linkError = typedDocumentErrorText(error, "link");
  const titleError = typedDocumentErrorText(error, "title");
  return (
    <div
      role="group"
      aria-labelledby={headingId}
      aria-describedby={hintId}
      className="flex flex-col gap-4 rounded-xl bg-muted/50 p-3"
    >
      <div className="flex flex-col gap-1">
        <p id={headingId} className="text-sm font-medium">
          {heading}
        </p>
        <p id={hintId} className="text-xs text-muted-foreground">
          {hint}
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
              placeholder={titleExample}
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
