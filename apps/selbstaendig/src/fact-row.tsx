import { Button } from "@pocket-apps/ui/components/button";
import { ChevronDown, History, Paperclip, Pencil } from "lucide-react";
import { useId, useState } from "react";
import { CopyButton } from "./copy-button.tsx";
import { DocumentList } from "./document-list.tsx";
import { EarlierValueList } from "./earlier-value-list.tsx";
import { FactValue } from "./fact-value.tsx";
import { detailsText, documentCountText, earlierCountText, hasValue } from "./facts.ts";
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
 * values are the details of the fact: a button at the right says how many there are, and shows
 * them below the row. Use it only inside `DataFileProvider`.
 */
export function FactRow({ fact, editing, onEdit }: FactRowProps) {
  const [detailsOpen, setDetailsOpen] = useState(false);
  const detailsId = useId();
  const empty = !hasValue(fact);
  const documentCount = fact.documents.length;
  const earlierCount = fact.earlier.length;
  // While the user changes the group, each fact has details: there the user adds a document.
  const hasDetails = documentCount > 0 || earlierCount > 0 || editing;
  const showsDetails = detailsOpen && hasDetails;
  const detailsName = `${fact.label}: ${detailsText(documentCount, earlierCount)}`;

  return (
    <div className="grid grid-cols-[minmax(0,1fr)_auto_auto] items-start gap-x-2 py-3.5 sm:grid-cols-[11rem_minmax(0,1fr)_auto_auto] sm:gap-x-4">
      {/* In a narrow window, the label is above the value: capitals tell it from the note. */}
      <dt className="self-center text-[0.6875rem] font-semibold tracking-wide wrap-anywhere text-muted-foreground uppercase sm:row-span-2 sm:self-start sm:pt-1.5 sm:text-sm sm:font-normal sm:tracking-normal sm:normal-case">
        {fact.label}
      </dt>
      <dd className="col-[1/3] row-start-2 flex min-w-0 items-start gap-1 wrap-anywhere sm:col-[2/3] sm:row-start-1">
        {empty ? (
          <span className="py-1 text-muted-foreground">Noch nicht eingetragen</span>
        ) : (
          <span className="min-w-0 py-1 text-base font-medium">
            <FactValue value={fact.value} />
          </span>
        )}
        {!empty && <CopyButton text={copyText(fact.value)} name={fact.label} />}
      </dd>
      {hasDetails && (
        <dd className="col-[2/4] row-start-1 flex justify-end sm:col-[3/4]">
          <Button
            size="sm"
            variant="outline"
            className="font-normal tabular-nums"
            aria-label={detailsName}
            title={detailsName}
            aria-expanded={showsDetails}
            aria-controls={showsDetails ? detailsId : undefined}
            onClick={() => {
              setDetailsOpen(!detailsOpen);
            }}
          >
            {/* A narrow window has room only for the numbers. */}
            {(documentCount > 0 || earlierCount === 0) && <Paperclip />}
            {documentCount > 0 && <span className="sm:hidden">{documentCount}</span>}
            <span className="hidden sm:inline">
              {documentCount > 0 ? documentCountText(documentCount) : null}
              {documentCount === 0 && earlierCount === 0 ? "Dokumente" : null}
            </span>
            {earlierCount > 0 && <History />}
            {earlierCount > 0 && <span className="sm:hidden">{earlierCount}</span>}
            {earlierCount > 0 && (
              <span className="hidden sm:inline">{earlierCountText(earlierCount)}</span>
            )}
            <ChevronDown
              className={showsDetails ? "rotate-180 transition-transform" : "transition-transform"}
            />
          </Button>
        </dd>
      )}
      {editing && (
        <dd className="col-start-3 row-start-2 sm:col-start-4 sm:row-start-1">
          <Button
            size="icon-sm"
            variant="outline"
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
      {showsDetails && (
        <dd
          id={detailsId}
          className="col-span-full row-start-4 mt-3 flex flex-col gap-4 rounded-xl bg-muted/50 p-3 text-sm wrap-anywhere sm:col-[2/-1] sm:row-start-3"
        >
          <DocumentList ownerId={fact.id} ownerTitle={fact.label} editing={editing} inset />
          {earlierCount > 0 && (
            <div className="flex flex-col gap-2">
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
