import { Button } from "@pocket-apps/ui/components/button";
import { Pencil } from "lucide-react";
import { useState } from "react";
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
import { useDataFile, type Fact } from "./schema.ts";
import { dayLimits } from "./values.ts";

type EarlierValueListProps = {
  fact: Fact;
  /** True while the user changes the group. Then each value has the button to change it. */
  editing: boolean;
};

/**
 * The earlier values of a fact as a time line, the newest first. Each value shows its time, its
 * note and its documents. Use it only inside `DataFileProvider`.
 */
export function EarlierValueList({ fact, editing }: EarlierValueListProps) {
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
              <span className="min-w-0 flex-1 font-medium">
                <FactValue value={earlier.value} />
              </span>
              {editing && (
                <Button
                  size="icon-xs"
                  variant="outline"
                  className="pointer-coarse:size-8"
                  aria-label={`Früheren Wert ${earlier.value} bearbeiten`}
                  title="Früheren Wert bearbeiten"
                  onClick={() => {
                    setEditedId(earlier.id);
                  }}
                >
                  <Pencil />
                </Button>
              )}
            </div>
            <MetaLine time={earlierRangeText(fact, index)} note={earlier.note} />
            <DocumentList
              ownerId={earlier.id}
              ownerTitle={`Früherer Wert ${earlier.value}`}
              editing={editing}
              inset
            />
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
          if (!window.confirm(removeQuestion(what, earlier.documents.length, 0))) return;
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
