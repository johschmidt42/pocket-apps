import { useOneDriveFiles } from "@pocket-apps/core/onedrive-files";
import { Button } from "@pocket-apps/ui/components/button";
import { FileSearch } from "lucide-react";
import { useState } from "react";
import { CheckDocumentsDialog } from "./check-documents-dialog.tsx";
import { cardDocuments } from "./document-check.ts";
import { useDataFile } from "./schema.ts";

type CheckDocumentsButtonProps = {
  /** The ID of the card: a group, a client, a platform, a project or an application. */
  itemId: string;
  /** The name of the card, for example "Steuer". */
  title: string;
};

/**
 * The button "Dokumente prüfen" of a card, and its dialog: it checks all documents of the card in
 * OneDrive. It shows nothing for a card without a link to a file in OneDrive. Use it only inside
 * `DataFileProvider`.
 */
export function CheckDocumentsButton({ itemId, title }: CheckDocumentsButtonProps) {
  const { data } = useDataFile();
  const files = useOneDriveFiles();
  const [open, setOpen] = useState(false);
  const documents = cardDocuments(data, itemId);
  if (!documents.some((item) => files.canFind(item.document.link))) return null;
  return (
    <>
      <Button
        size="sm"
        variant="ghost"
        className="text-muted-foreground"
        aria-label={`Dokumente von ${title} prüfen`}
        onClick={() => {
          setOpen(true);
        }}
      >
        <FileSearch data-icon="inline-start" />
        Dokumente prüfen
      </Button>
      <CheckDocumentsDialog
        open={open}
        title={title}
        documents={documents}
        onClose={() => {
          setOpen(false);
        }}
      />
    </>
  );
}
