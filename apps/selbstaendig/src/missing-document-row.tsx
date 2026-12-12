import { CloudFileDialog, type CloudService } from "@pocket-apps/core/cloud-files";
import { Button } from "@pocket-apps/ui/components/button";
import { useState } from "react";
import { placeText, type CardDocument } from "./document-check.ts";
import { changeDocument, pickedPlace, removeDocument } from "./documents.ts";
import { ResultRow } from "./result-row.tsx";
import { useDataFile } from "./schema.ts";

/** What the user did with a file that is gone. */
type Repair =
  { kind: "open" } | { kind: "picking" } | { kind: "picked"; text: string } | { kind: "removed" };

type MissingDocumentRowProps = {
  item: CardDocument;
  /** The cloud of the file. */
  service: CloudService;
  /** The last place of the file, for example "Brief.pdf in /Steuer". "": not known. */
  lastText: string;
  /** More about the check, for example "geprüft am 09.12.2026". */
  checkedText?: string;
};

/**
 * A document whose file is gone in its cloud, in a `<ul>`: its last place and the buttons
 * "Neu wählen" (the dialog of the cloud; the name and the note stay) and "Entfernen". The row
 * stays after the action and tells what the user did. Use it only inside `DataFileProvider`.
 */
export function MissingDocumentRow({
  item,
  service,
  lastText,
  checkedText = "",
}: MissingDocumentRowProps) {
  const { update } = useDataFile();
  const [repair, setRepair] = useState<Repair>({ kind: "open" });
  const { document } = item;

  function statusText(): string {
    switch (repair.kind) {
      case "open":
      case "picking": {
        const last = lastText === "" ? "Der letzte Ort ist nicht bekannt." : `Zuletzt: ${lastText}`;
        return checkedText === "" ? last : `${last} · ${checkedText}`;
      }
      case "picked":
        return `Neu gewählt: ${repair.text}`;
      case "removed":
        return "Entfernt.";
    }
  }

  return (
    <ResultRow item={item}>
      <span className="flex flex-col items-start gap-2">
        <span>{statusText()}</span>
        {(repair.kind === "open" || repair.kind === "picking") && (
          <span className="flex flex-wrap gap-2">
            <Button
              size="sm"
              variant="outline"
              aria-label={`${document.title}: neu wählen`}
              onClick={() => {
                setRepair({ kind: "picking" });
              }}
            >
              Neu wählen
            </Button>
            <Button
              size="sm"
              variant="ghost"
              className="text-muted-foreground"
              aria-label={`${document.title}: entfernen`}
              onClick={() => {
                if (!window.confirm(`Dokument „${document.title}“ löschen?`)) return;
                update((business) => removeDocument(business, document.id));
                setRepair({ kind: "removed" });
              }}
            >
              Entfernen
            </Button>
          </span>
        )}
      </span>
      <CloudFileDialog
        service={service}
        open={repair.kind === "picking"}
        onPick={(file) => {
          const known = pickedPlace(file, new Date());
          const fields = { title: document.title, link: file.link, note: document.note };
          update((business) => changeDocument(business, document.id, fields, known));
          setRepair({ kind: "picked", text: placeText(known.place) });
        }}
        onClose={() => {
          setRepair({ kind: "open" });
        }}
      />
    </ResultRow>
  );
}
