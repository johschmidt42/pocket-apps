import { Button } from "@pocket-apps/ui/components/button";
import { Plus } from "lucide-react";
import { useId, useState } from "react";
import { DocumentDialog, type DocumentDialogState } from "./document-dialog.tsx";
import { DocumentRow } from "./document-row.tsx";
import { addDocument, changeDocument, documentsOf, removeDocument } from "./documents.ts";
import { newId } from "./facts.ts";
import { useDataFile } from "./schema.ts";

/** What the document dialog works on. The dialog gets the document from the data of the moment. */
type DocumentTarget = { kind: "closed" } | { kind: "new" } | { kind: "edit"; documentId: string };

type DocumentListProps = {
  /** The ID of the owner: a client, a platform, a project, a fact or an earlier value of a fact. */
  ownerId: string;
  /** The name of that item, for the names of the buttons. */
  ownerTitle: string;
  /** True while the user can change the documents. Then the list shows the buttons for it. */
  editing: boolean;
  /**
   * True for the documents of a fact or of an earlier value, inside the details of the fact: the
   * list has no heading and no line above it, and the button to add a document is below it.
   */
  inset?: boolean;
  /**
   * False for a list that has no button to add a document: the user adds a document of a step of
   * an application in the dialog of the step. The buttons that change a document stay.
   */
  canAdd?: boolean;
};

/**
 * The links to the documents of one owner, and the dialog that changes them. It shows nothing for
 * an owner without documents while the user only reads, and nothing for an ID that no item has.
 * Use it only inside `DataFileProvider`.
 */
export function DocumentList({
  ownerId,
  ownerTitle,
  editing,
  inset = false,
  canAdd = true,
}: DocumentListProps) {
  const { data, update } = useDataFile();
  const [target, setTarget] = useState<DocumentTarget>({ kind: "closed" });
  const headingId = useId();

  const documents = documentsOf(data, ownerId);
  if (documents === null || (documents.length === 0 && !(editing && canAdd))) return null;

  const edited =
    target.kind === "edit" ? documents.find((item) => item.id === target.documentId) : undefined;
  // A document that is gone (for example after a load of another version) closes the dialog.
  const dialog: DocumentDialogState =
    target.kind === "edit"
      ? edited
        ? { kind: "edit", item: edited }
        : { kind: "closed" }
      : target;

  function closeDialog() {
    setTarget({ kind: "closed" });
  }

  const addName = `Dokument zu ${ownerTitle} hinzufügen`;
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
      onSave={(input) => {
        if (target.kind === "edit") {
          const { documentId } = target;
          update((business) => changeDocument(business, documentId, input));
        } else {
          update((business) => addDocument(business, ownerId, newId(), input));
        }
        closeDialog();
      }}
      onRemove={() => {
        if (!edited) return;
        if (!window.confirm(`Dokument „${edited.title}“ löschen?`)) return;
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
        {editing && canAdd && (
          <Button
            size="xs"
            variant="outline"
            className="self-start pointer-coarse:h-8"
            aria-label={addName}
            onClick={() => {
              setTarget({ kind: "new" });
            }}
          >
            <Plus data-icon="inline-start" />
            Dokument
          </Button>
        )}
        {documentDialog}
      </div>
    );
  }

  return (
    <section aria-labelledby={headingId} className="flex flex-col gap-1 border-t pt-3">
      <div className="flex min-h-8 items-center justify-between gap-2">
        <h4 id={headingId} className="text-sm font-semibold">
          Dokumente
        </h4>
        {editing && (
          <Button
            size="sm"
            variant="outline"
            aria-label={addName}
            onClick={() => {
              setTarget({ kind: "new" });
            }}
          >
            <Plus data-icon="inline-start" />
            Dokument
          </Button>
        )}
      </div>
      {documents.length === 0 ? (
        <p className="text-muted-foreground">
          Noch keine Dokumente. Füge einen Link hinzu, zum Beispiel auf einen Vertrag in OneDrive.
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
