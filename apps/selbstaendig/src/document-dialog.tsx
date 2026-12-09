import { Button } from "@pocket-apps/ui/components/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@pocket-apps/ui/components/dialog";
import { useOneDriveFiles } from "@pocket-apps/core/onedrive-files";
import { Input } from "@pocket-apps/ui/components/input";
import { Field } from "@pocket-apps/ui/field";
import { Trash2 } from "lucide-react";
import { useState } from "react";
import { documentAddress, type DocumentFields, type KnownPlace } from "./documents.ts";
import { DocumentPlace } from "./document-place.tsx";
import { linkKind } from "./sources.ts";
import { OneDrivePickButton } from "./onedrive-pick-button.tsx";
import type { DocumentLink } from "./schema.ts";

/** What the dialog does. */
export type DocumentDialogState =
  { kind: "closed" } | { kind: "new" } | { kind: "edit"; item: DocumentLink };

export type DocumentDialogProps = {
  state: DocumentDialogState;
  /**
   * Saves the fields. `known`: the place in OneDrive of the file that the user picked in this
   * form, or `null`. It belongs only to its link.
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
  const files = useOneDriveFiles();
  // The saved link tells the word: a link that the user types here is not saved yet.
  const kindName = item !== null && linkKind(item.link) === "link" ? "Link" : "Dokument";
  const [title, setTitle] = useState(item?.title ?? "");
  const [link, setLink] = useState(item?.link ?? "");
  const [note, setNote] = useState(item?.note ?? "");
  const [known, setKnown] = useState<KnownPlace | null>(null);
  // The errors show only after the first try to save.
  const [triedSave, setTriedSave] = useState(false);

  const address = documentAddress(link);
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
        <DialogTitle>
          {item ? `${kindName} bearbeiten` : "Dokument oder Link hinzufügen"}
        </DialogTitle>
        <DialogDescription>
          Die App speichert nur den Link. Das Dokument bleibt an seinem Ort, zum Beispiel in
          OneDrive oder Google Drive.
        </DialogDescription>
      </DialogHeader>
      <OneDrivePickButton
        title={title}
        onPick={(picked) => {
          setLink(picked.link);
          setKnown(picked);
        }}
        onTitleChange={setTitle}
      />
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
            setLink(event.target.value);
          }}
        />
      </Field>
      <p id="document-link-hint" className="-mt-2 text-xs text-muted-foreground">
        Ein Link aus „Aus OneDrive wählen“ öffnet die Datei nur mit deiner Anmeldung. Oder kopiere
        den Link im Speicherdienst mit „Teilen“ und „Link kopieren“. Prüfe dann dort, wer den Link
        öffnen darf.
      </p>
      <Field id="document-note" label="Notiz (optional)">
        <Input
          id="document-note"
          value={note}
          onChange={(event) => {
            setNote(event.target.value);
          }}
        />
      </Field>
      {/* The place of the saved link: a link that the user changes here is not saved yet. */}
      {item !== null && files.canFind(item.link) && <DocumentPlace item={item} />}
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
