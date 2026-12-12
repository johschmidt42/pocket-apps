import { cn } from "@pocket-apps/ui/lib/utils";
import { useState } from "react";
import { CopyButton } from "./copy-button.tsx";
import { DocumentList } from "./document-list.tsx";
import { EarlierValueDialog } from "./earlier-value-dialog.tsx";
import { FactValue } from "./fact-value.tsx";
import {
  changeEarlierValue,
  earlierRangeText,
  removeEarlierValue,
  removeQuestion,
} from "./facts.ts";
import { MetaLine } from "./meta-line.tsx";
import { EditRowButton } from "./edit-row-button.tsx";
import { ABOVE_ROW_CLASS, LINKS_ABOVE_ROW_CLASS } from "./row-button.ts";
import { useDataFile, type Fact } from "./schema.ts";
import { copyText, dayLimits } from "./values.ts";

type EarlierValueListProps = {
  fact: Fact;
};

/**
 * The earlier values of a fact as a time line, the newest first. Each value shows its time, its
 * note, its documents and the button to add a document. A tap on a value opens its dialog. Use it
 * only inside `DataFileProvider`.
 */
export function EarlierValueList({ fact }: EarlierValueListProps) {
  const { update } = useDataFile();
  const [editedId, setEditedId] = useState<string | null>(null);

  const editedIndex = fact.earlier.findIndex((earlier) => earlier.id === editedId);
  const edited = fact.earlier[editedIndex] ?? null;
  const days = [fact.validFrom, ...fact.earlier.map((earlier) => earlier.validFrom)];

  return (
    <>
      <ul
        aria-label={`Frühere Werte: ${fact.label}`}
        className="ml-1.5 flex flex-col gap-4 border-l pl-4"
      >
        {fact.earlier.map((earlier, index) => (
          <li
            key={earlier.id}
            // One dot of the time line for each value.
            className="relative flex flex-col gap-0.5 before:absolute before:top-1 before:-left-[21px] before:size-2.5 before:rounded-full before:border-2 before:border-muted-foreground/60 before:bg-card"
          >
            {/* The button is in the line of the value: the documents below use the full width. */}
            <div className="flex items-start gap-2">
              <div className="flex min-w-0 flex-1 items-start gap-1">
                <span className={cn("min-w-0 font-medium", LINKS_ABOVE_ROW_CLASS)}>
                  <FactValue value={earlier.value} />
                </span>
                <span className={cn("-my-1.5 flex shrink-0", ABOVE_ROW_CLASS)}>
                  <CopyButton
                    text={copyText(earlier.value)}
                    name={`Früheren Wert ${earlier.value}`}
                  />
                </span>
              </div>
              <EditRowButton
                label={`Früheren Wert ${earlier.value} bearbeiten`}
                className="-my-1"
                onClick={() => {
                  setEditedId(earlier.id);
                }}
              />
            </div>
            <MetaLine time={earlierRangeText(fact, index)} note={earlier.note} />
            <div className={ABOVE_ROW_CLASS}>
              <DocumentList
                ownerId={earlier.id}
                ownerTitle={`Früherer Wert ${earlier.value}`}
                inset
              />
            </div>
          </li>
        ))}
      </ul>
      <EarlierValueDialog
        target={
          edited
            ? { earlier: edited, factLabel: fact.label, ...dayLimits(days, editedIndex + 1) }
            : null
        }
        onSave={(earlierId, input) => {
          update((business) => changeEarlierValue(business, fact.id, earlierId, input));
          setEditedId(null);
        }}
        onRemove={(earlier) => {
          const what = `Früheren Wert „${earlier.value}“`;
          if (!window.confirm(removeQuestion(what, earlier.documents, 0))) return;
          update((business) => removeEarlierValue(business, fact.id, earlier.id));
          setEditedId(null);
        }}
        onClose={() => {
          setEditedId(null);
        }}
      />
    </>
  );
}
