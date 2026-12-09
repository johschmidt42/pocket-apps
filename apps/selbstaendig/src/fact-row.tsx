import { Button } from "@pocket-apps/ui/components/button";
import { cn } from "@pocket-apps/ui/lib/utils";
import { ChevronDown, History, Link, Paperclip, Pencil } from "lucide-react";
import { useId, useState } from "react";
import { AddDocumentButton } from "./add-document-button.tsx";
import { CopyButton } from "./copy-button.tsx";
import { ABOVE_ROW_CLASS, LINKS_ABOVE_ROW_CLASS, ROW_BUTTON_CLASS } from "./row-button.ts";
import { DocumentList } from "./document-list.tsx";
import { EarlierValueList } from "./earlier-value-list.tsx";
import { FactValue } from "./fact-value.tsx";
import { earlierCountText, hasValue } from "./facts.ts";
import { documentsText, linkKind } from "./sources.ts";
import { MetaLine } from "./meta-line.tsx";
import type { Fact } from "./schema.ts";
import { copyText, formatDay } from "./values.ts";

type FactRowProps = {
  fact: Fact;
  /** True while the user changes the group. Then the row has the button that opens the dialog. */
  editing: boolean;
  onEdit: () => void;
};

/**
 * One fact in a `<dl>`. The row shows what the user needs most: the label, the value with the
 * button to copy it, since when the value applies, and the note. The documents and the earlier
 * values are the details of the fact: each kind has a button at the right that says how many
 * there are, and shows them below the row. The documents have the button to add a document, also
 * while the user only reads: a new document changes nothing that is there. A fact without
 * documents has this button in the row while the user changes the group. Then a tap anywhere on
 * the row opens the dialog of the fact (see `row-button.ts`). Use it only inside `DataFileProvider`.
 */
export function FactRow({ fact, editing, onEdit }: FactRowProps) {
  const [documentsOpen, setDocumentsOpen] = useState(false);
  const [earlierOpen, setEarlierOpen] = useState(false);
  const documentsId = useId();
  const earlierId = useId();
  const empty = !hasValue(fact);
  const documentCount = fact.documents.length;
  const earlierCount = fact.earlier.length;
  const showsDocuments = documentsOpen && documentCount > 0;
  const showsEarlier = earlierOpen && earlierCount > 0;
  const documentsLabel = documentsText(fact.documents);
  const documentsName = `${fact.label}: ${documentsLabel}`;
  // A paper clip with a document, a chain with links only.
  const DocumentsIcon = fact.documents.some((item) => linkKind(item.link) === "document")
    ? Paperclip
    : Link;
  const earlierName = `${fact.label}: ${earlierCountText(earlierCount)}`;
  const addsDocument = documentCount === 0 && editing;

  return (
    // The rows: the value, the line with the day and the note, the buttons of the details, the
    // details. A narrow window has the label in a row of its own above them.
    <div className="relative grid grid-cols-[minmax(0,1fr)_auto] items-start gap-x-2 py-3.5 sm:grid-cols-[11rem_minmax(0,1fr)_auto] sm:gap-x-4">
      {/* In a narrow window, the label is above the value: capitals tell it from the note. */}
      <dt className="col-span-full text-[0.6875rem] font-semibold tracking-wide wrap-break-word text-muted-foreground uppercase sm:col-span-1 sm:row-span-4 sm:pt-1.5 sm:text-sm sm:font-normal sm:tracking-normal sm:normal-case">
        {fact.label}
      </dt>
      <dd
        className={cn(
          "col-start-1 row-start-2 flex min-w-0 items-start gap-1 wrap-anywhere sm:col-start-2 sm:row-start-1",
          LINKS_ABOVE_ROW_CLASS,
        )}
      >
        {empty ? (
          <span className="py-1 text-muted-foreground">Noch nicht eingetragen</span>
        ) : (
          <span className="min-w-0 py-1 text-base font-medium">
            <FactValue value={fact.value} />
          </span>
        )}
        {!empty && (
          <span className={cn("flex shrink-0", ABOVE_ROW_CLASS)}>
            <CopyButton text={copyText(fact.value)} name={fact.label} />
          </span>
        )}
      </dd>
      {(documentCount > 0 || earlierCount > 0 || addsDocument) && (
        // Each kind of details has its own button: the earlier values show only on request. The
        // buttons are below the value: next to it, they would leave too little room for it.
        <dd className="col-span-full row-start-4 mt-2 flex flex-wrap gap-1.5 sm:col-[2/-1] sm:row-start-3">
          {documentCount > 0 && (
            <Button
              size="sm"
              variant="outline"
              className={cn("font-normal tabular-nums", ABOVE_ROW_CLASS)}
              aria-label={documentsName}
              title={documentsName}
              aria-expanded={showsDocuments}
              aria-controls={showsDocuments ? documentsId : undefined}
              onClick={() => {
                setDocumentsOpen(!documentsOpen);
              }}
            >
              <DocumentsIcon />
              {documentsLabel}
              <ChevronDown
                className={
                  showsDocuments ? "rotate-180 transition-transform" : "transition-transform"
                }
              />
            </Button>
          )}
          {addsDocument && (
            <AddDocumentButton
              ownerId={fact.id}
              ownerTitle={fact.label}
              size="sm"
              className={cn("font-normal", ABOVE_ROW_CLASS)}
              // The new document shows at once.
              onAdded={() => {
                setDocumentsOpen(true);
              }}
            />
          )}
          {earlierCount > 0 && (
            <Button
              size="sm"
              variant="outline"
              className={cn("font-normal tabular-nums", ABOVE_ROW_CLASS)}
              aria-label={earlierName}
              title={earlierName}
              aria-expanded={showsEarlier}
              aria-controls={showsEarlier ? earlierId : undefined}
              onClick={() => {
                setEarlierOpen(!earlierOpen);
              }}
            >
              <History />
              {earlierCountText(earlierCount)}
              <ChevronDown
                className={
                  showsEarlier ? "rotate-180 transition-transform" : "transition-transform"
                }
              />
            </Button>
          )}
        </dd>
      )}
      {editing && (
        <dd className="col-start-2 row-start-2 sm:col-start-3 sm:row-start-1">
          <Button
            size="icon-sm"
            variant="outline"
            className={ROW_BUTTON_CLASS}
            aria-label={`${fact.label} bearbeiten`}
            title={`${fact.label} bearbeiten`}
            onClick={onEdit}
          >
            <Pencil />
          </Button>
        </dd>
      )}
      {(fact.validFrom !== null || fact.note !== "") && (
        <dd className="col-span-full row-start-3 wrap-anywhere sm:col-[2/-1] sm:row-start-2">
          <MetaLine
            time={fact.validFrom === null ? "" : `seit ${formatDay(fact.validFrom)}`}
            note={fact.note}
          />
        </dd>
      )}
      {(showsDocuments || showsEarlier) && (
        <dd className="relative z-10 col-span-full row-start-5 mt-3 flex flex-col gap-4 rounded-xl bg-muted/50 p-3 text-sm wrap-anywhere sm:col-[2/-1] sm:row-start-4">
          {showsDocuments && (
            <div id={documentsId}>
              <DocumentList
                ownerId={fact.id}
                ownerTitle={fact.label}
                editing={editing}
                inset
                add="always"
              />
            </div>
          )}
          {showsEarlier && (
            <div id={earlierId} className="flex flex-col gap-2">
              <p className="text-[0.6875rem] font-semibold tracking-wide text-muted-foreground uppercase">
                Frühere Werte
              </p>
              <EarlierValueList fact={fact} editing={editing} />
            </div>
          )}
        </dd>
      )}
    </div>
  );
}
