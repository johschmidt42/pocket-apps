import { Button } from "@pocket-apps/ui/components/button";
import { FileSearch } from "lucide-react";
import { useState } from "react";
import { CheckDocumentsDialog } from "./check-documents-dialog.tsx";
import { checkedDayText, placeText } from "./document-check.ts";
import type { DocumentLink } from "./schema.ts";

/** The text of the place of a file in OneDrive, for the dialog of its document. */
function statusText(item: DocumentLink): string {
  const place = item.oneDrive;
  if (place === null) return "Die App hat die Datei noch nicht geprüft.";
  const checked = `(geprüft am ${checkedDayText(place)})`;
  if (place.found) return `${placeText(place)} ${checked}`;
  const last = placeText(place);
  return `Nicht gefunden ${checked}${last === "" ? "" : ` · zuletzt: ${last}`}`;
}

/**
 * The place of the file of a document in OneDrive, and the button "In OneDrive prüfen" with its
 * dialog. Show it only for a link that the OneDrive files can find. Use it only inside
 * `DataFileProvider`.
 */
export function DocumentPlace({ item }: { item: DocumentLink }) {
  const [open, setOpen] = useState(false);
  return (
    <div className="flex flex-col items-start gap-2 rounded-xl bg-muted/50 p-3">
      <div className="flex flex-col text-sm wrap-anywhere">
        <span className="font-medium">Ort in OneDrive</span>
        <span
          className={
            item.oneDrive?.found === false
              ? "text-xs text-destructive"
              : "text-xs text-muted-foreground"
          }
        >
          {statusText(item)}
        </span>
      </div>
      <Button
        // The button is in a form: it must not save the form.
        type="button"
        size="sm"
        variant="outline"
        onClick={() => {
          setOpen(true);
        }}
      >
        <FileSearch data-icon="inline-start" />
        In OneDrive prüfen
      </Button>
      <CheckDocumentsDialog
        open={open}
        title={item.title}
        documents={[{ document: item, where: "" }]}
        onClose={() => {
          setOpen(false);
        }}
      />
    </div>
  );
}
