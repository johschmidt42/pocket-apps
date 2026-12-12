import { Button } from "@pocket-apps/ui/components/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@pocket-apps/ui/components/dialog";
import { useCloudFiles } from "@pocket-apps/core/cloud-files";
import { Input } from "@pocket-apps/ui/components/input";
import { Field } from "@pocket-apps/ui/field";
import { Trash2 } from "lucide-react";
import { useState } from "react";
import {
  documentAddress,
  fileRef,
  placeFor,
  type DocumentFields,
  type KnownPlace,
} from "./documents.ts";
import { CloudButtons } from "./cloud-buttons.tsx";
import { CloudFileCard } from "./cloud-file-card.tsx";
import { linkKind } from "./sources.ts";
import type { DocumentLink } from "./schema.ts";

/** What the dialog does. */
export type DocumentDialogState =
  { kind: "closed" } | { kind: "new" } | { kind: "edit"; item: DocumentLink };

export type DocumentDialogProps = {
  state: DocumentDialogState;
  /**
   * Saves the fields. `known`: the place in the cloud of the file that the user picked in
   * this form, or `null`. It belongs only to its link.
   */
  onSave: (fields: DocumentFields, known: KnownPlace | null) => void;
  /** Removes the document of the dialog. */
  onRemove: () => void;
  onClose: () => void;
};

/** Adds a link to a document, or changes or removes one. */
export function DocumentDialog({ state, onClose, ...props }: DocumentDialogProps) {
  return (
    // The dialog has no trigger. Thus it calls onOpenChange only to close.
    <Dialog open={state.kind !== "closed"} onOpenChange={onClose}>
      <DialogContent className="max-h-[calc(100dvh-2rem)] overflow-y-auto">
        {state.kind !== "closed" && (
          <DocumentForm
            key={state.kind === "edit" ? state.item.id : "new"}
            item={state.kind === "edit" ? state.item : null}
            {...props}
          />
        )}
      </DialogContent>
    </Dialog>
  );
}

type DocumentFormProps = Omit<DocumentDialogProps, "state" | "onClose"> & {
  /** The document to change, or `null` for a new document. */
  item: DocumentLink | null;
};

function DocumentForm({ item, onSave, onRemove }: DocumentFormProps) {
  const oneDrive = useCloudFiles("onedrive");
  // The saved link tells the word: a link that the user types here is not saved yet.
  const kindName = item !== null && linkKind(item.link) === "link" ? "Link" : "Dokument";
  const [title, setTitle] = useState(item?.title ?? "");
  // `null`: the link of the document, also after a check of the file in this dialog changed it.
  const [typedLink, setTypedLink] = useState<string | null>(null);
  const link = typedLink ?? item?.link ?? "";
  const [note, setNote] = useState(item?.note ?? "");
  const [known, setKnown] = useState<KnownPlace | null>(null);
  // The errors show only after the first try to save.
  const [triedSave, setTriedSave] = useState(false);

  const address = documentAddress(link);
  // A file in a cloud: its name and its link come from the cloud, the user changes only the note.
  const picked = placeFor(link, known);
  // A new file in Dropbox can have the link of the old one: the link has only the path. Thus the
  // ID of a picked file decides.
  const sameFile = picked === null || picked.fileId === item?.cloudFile?.fileId;
  const saved = item !== null && item.link === link && sameFile ? item : null;
  const ref = fileRef(link, picked ?? saved?.cloudFile ?? null, oneDrive.idOf);
  const errors = {
    title: title.trim() === "" ? "Gib einen Namen ein." : null,
    link:
      address === null ? "Gib die Web-Adresse des Dokuments ein. Sie beginnt mit https://." : null,
  };
  const visibleError = (error: string | null) => (triedSave ? error : null);

  return (
    <form
      className="flex flex-col gap-4"
      noValidate
      onSubmit={(event) => {
        event.preventDefault();
        setTriedSave(true);
        if (errors.title !== null || address === null) return;
        onSave({ title: title.trim(), link: address, note: note.trim() }, known);
      }}
    >
      <DialogHeader>
        {/* Room for the button that closes the dialog: the long title breaks before it. */}
        <DialogTitle className="pr-8">
          {item ? `${kindName} bearbeiten` : "Dokument oder Link hinzufügen"}
        </DialogTitle>
        <DialogDescription>
          Die App speichert nur den Link. Das Dokument bleibt an seinem Ort, zum Beispiel in
          OneDrive oder Dropbox.
        </DialogDescription>
      </DialogHeader>
      <CloudButtons
        onPick={(file) => {
          setTypedLink(file.link);
          setKnown(file);
        }}
        onTitleChange={setTitle}
      />
      {ref !== null ? (
        <CloudFileCard
          service={ref.service}
          title={title}
          saved={saved}
          picked={picked}
          onRemove={() => {
            setTypedLink("");
            setTitle("");
            setKnown(null);
          }}
        />
      ) : (
        <>
          <Field id="document-title" label="Name" error={visibleError(errors.title)}>
            <Input
              id="document-title"
              value={title}
              placeholder="z. B. Rahmenvertrag"
              aria-invalid={visibleError(errors.title) !== null}
              onChange={(event) => {
                setTitle(event.target.value);
              }}
            />
          </Field>
          <Field id="document-link" label="Link" error={visibleError(errors.link)}>
            <Input
              id="document-link"
              inputMode="url"
              value={link}
              placeholder="https://…"
              aria-invalid={visibleError(errors.link) !== null}
              aria-describedby="document-link-hint"
              onChange={(event) => {
                setTypedLink(event.target.value);
              }}
            />
          </Field>
          <p id="document-link-hint" className="-mt-2 text-xs text-muted-foreground">
            Für eine Webseite, oder für einen Link aus „Teilen“ und „Link kopieren“ in einem
            Speicherdienst. Prüfe dann dort, wer den Link öffnen darf.
          </p>
        </>
      )}
      <Field id="document-note" label="Notiz (optional)">
        <Input
          id="document-note"
          value={note}
          onChange={(event) => {
            setNote(event.target.value);
          }}
        />
      </Field>
      <DialogFooter className="sm:justify-between">
        {item ? (
          <Button type="button" variant="destructive" onClick={onRemove}>
            <Trash2 data-icon="inline-start" />
            {kindName} löschen
          </Button>
        ) : (
          <span />
        )}
        <Button type="submit">Speichern</Button>
      </DialogFooter>
    </form>
  );
}
