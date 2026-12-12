import { useId, useState } from "react";
import { AddDocumentButton } from "./add-document-button.tsx";
import { DocumentDialog, type DocumentDialogState } from "./document-dialog.tsx";
import { DocumentRow } from "./document-row.tsx";
import { changeDocument, documentsOf, removeDocument } from "./documents.ts";
import { useDataFile } from "./schema.ts";
import { linkKind } from "./sources.ts";

/** The document that the dialog changes. The dialog gets it from the data of the moment. */
type DocumentTarget = { kind: "closed" } | { kind: "edit"; documentId: string };

/**
 * When the list has the button to add a document. "editing": only while the user changes the
 * item. "always": also while the user only reads, because a new document changes nothing that
 * is there. "never": the user adds a document in another place, for example in the dialog of a
 * step of an application.
 */
export type AddDocument = "editing" | "always" | "never";

type DocumentListProps = {
  /** The ID of the owner: a client, a platform, a project, a fact or an earlier value of a fact. */
  ownerId: string;
  /** The name of that item, for the names of the buttons. */
  ownerTitle: string;
  /** True while the user can change the documents. Then each document has the button for it. */
  editing: boolean;
  /**
   * True for the documents of a fact or of an earlier value, inside the details of the fact: the
   * list has no heading and no line above it, and the button to add a document is below it.
   */
  inset?: boolean;
  add?: AddDocument;
};

/**
 * The links to the documents of one owner, and the dialog that changes them. It shows nothing for
 * an owner without documents and without the button to add one, and nothing for an ID that no
 * item has. Use it only inside `DataFileProvider`.
 */
export function DocumentList({
  ownerId,
  ownerTitle,
  editing,
  inset = false,
  add = "editing",
}: DocumentListProps) {
  const { data, update } = useDataFile();
  const [target, setTarget] = useState<DocumentTarget>({ kind: "closed" });
  const headingId = useId();

  const documents = documentsOf(data, ownerId);
  const canAdd = add === "always" || (add === "editing" && editing);
  if (documents === null || (documents.length === 0 && !canAdd)) return null;

  const edited =
    target.kind === "edit" ? documents.find((item) => item.id === target.documentId) : undefined;
  // A document that is gone (for example after a load of another version) closes the dialog.
  const dialog: DocumentDialogState = edited ? { kind: "edit", item: edited } : { kind: "closed" };

  function closeDialog() {
    setTarget({ kind: "closed" });
  }

  const rows = documents.map((item) => (
    <DocumentRow
      key={item.id}
      item={item}
      editing={editing}
      onEdit={() => {
        setTarget({ kind: "edit", documentId: item.id });
      }}
    />
  ));
  const documentDialog = (
    <DocumentDialog
      state={dialog}
      onSave={(fields, known) => {
        if (!edited) return;
        const { id } = edited;
        update((business) => changeDocument(business, id, fields, known));
        closeDialog();
      }}
      onRemove={() => {
        if (!edited) return;
        const kind = linkKind(edited.link) === "link" ? "Link" : "Dokument";
        if (!window.confirm(`${kind} „${edited.title}“ löschen?`)) return;
        const { id } = edited;
        update((business) => removeDocument(business, id));
        closeDialog();
      }}
      onClose={closeDialog}
    />
  );

  if (inset) {
    return (
      <div className="flex flex-col gap-1">
        {documents.length > 0 && (
          <ul aria-label={`Dokumente: ${ownerTitle}`} className="flex flex-col">
            {rows}
          </ul>
        )}
        {canAdd && (
          <AddDocumentButton
            ownerId={ownerId}
            ownerTitle={ownerTitle}
            size="xs"
            className="self-start pointer-coarse:h-8"
          />
        )}
        {documentDialog}
      </div>
    );
  }

  return (
    <section aria-labelledby={headingId} className="flex flex-col gap-1 border-t pt-3">
      <div className="flex min-h-8 items-center justify-between gap-2">
        <h4 id={headingId} className="text-sm font-semibold">
          Dokumente und Links
        </h4>
        {canAdd && <AddDocumentButton ownerId={ownerId} ownerTitle={ownerTitle} size="sm" />}
      </div>
      {documents.length === 0 ? (
        <p className="text-muted-foreground">
          Noch keine Dokumente und Links. Füge zum Beispiel einen Vertrag aus OneDrive oder Dropbox
          hinzu.
        </p>
      ) : (
        <ul aria-labelledby={headingId} className="flex flex-col">
          {rows}
        </ul>
      )}
      {documentDialog}
    </section>
  );
}
