import { Button } from "@pocket-apps/ui/components/button";
import { Plus } from "lucide-react";
import { useState } from "react";
import { DocumentDialog } from "./document-dialog.tsx";
import { addDocument, placeFor } from "./documents.ts";
import { newId } from "./facts.ts";
import { useDataFile } from "./schema.ts";

type AddDocumentButtonProps = {
  /** The ID of the owner of the new document: a client, a fact or another item with documents. */
  ownerId: string;
  /** The name of that item, for the name of the button. */
  ownerTitle: string;
  /** "xs": a small button below a list. "sm": a button in a row or in a heading. */
  size: "xs" | "sm";
  className?: string;
  /** The user saved the new document. */
  onAdded?: () => void;
};

/**
 * The button "+ Dokument oder Link" and the dialog of a new document. It adds the document at the end of
 * the documents of the owner. Use it only inside `DataFileProvider`.
 */
export function AddDocumentButton({
  ownerId,
  ownerTitle,
  size,
  className,
  onAdded,
}: AddDocumentButtonProps) {
  const { update } = useDataFile();
  const [open, setOpen] = useState(false);
  return (
    <>
      <Button
        size={size}
        variant="outline"
        className={className}
        aria-label={`Dokument oder Link zu ${ownerTitle} hinzufügen`}
        onClick={() => {
          setOpen(true);
        }}
      >
        <Plus data-icon="inline-start" />
        Dokument oder Link
      </Button>
      <DocumentDialog
        state={open ? { kind: "new" } : { kind: "closed" }}
        onSave={(fields, known) => {
          const input = { ...fields, cloudFile: placeFor(fields.link, known) };
          update((business) => addDocument(business, ownerId, newId(), input));
          setOpen(false);
          onAdded?.();
        }}
        // A new document has no button to remove it.
        onRemove={() => undefined}
        onClose={() => {
          setOpen(false);
        }}
      />
    </>
  );
}
