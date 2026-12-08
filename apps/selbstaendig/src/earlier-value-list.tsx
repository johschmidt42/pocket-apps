import { Button } from "@pocket-apps/ui/components/button";
import { Pencil } from "lucide-react";
import { useState } from "react";
import { EarlierValueDialog } from "./earlier-value-dialog.tsx";
import { FactValue } from "./fact-value.tsx";
import { changeEarlierValue, earlierRangeText, removeEarlierValue } from "./facts.ts";
import { LinkChip } from "./link-chip.tsx";
import { useDataFile, type Fact } from "./schema.ts";
import { dayLimits } from "./values.ts";

type EarlierValueListProps = {
  /** The ID of the list element: the button that shows the list names it in `aria-controls`. */
  id: string;
  fact: Fact;
  /** True while the user changes the group. Then each value has the button to change it. */
  editing: boolean;
};

/**
 * The earlier values of a fact as a time line, the newest first. Each value shows its time, its
 * note and the link to its document. Use it only inside `DataFileProvider`.
 */
export function EarlierValueList({ id, fact, editing }: EarlierValueListProps) {
  const { update } = useDataFile();
  const [editedId, setEditedId] = useState<string | null>(null);

  const editedIndex = fact.earlier.findIndex((earlier) => earlier.id === editedId);
  const edited = fact.earlier[editedIndex] ?? null;
  const days = [fact.validFrom, ...fact.earlier.map((earlier) => earlier.validFrom)];

  return (
    <>
      <ul
        id={id}
        aria-label={`Frühere Werte: ${fact.label}`}
        className="ml-2.5 flex flex-col gap-3 border-l pb-1 pl-4"
      >
        {fact.earlier.map((earlier, index) => (
          <li
            key={earlier.id}
            // One dot of the time line for each value.
            className="relative flex items-start gap-2 before:absolute before:top-1 before:-left-[21px] before:size-2.5 before:rounded-full before:border-2 before:border-muted-foreground/60 before:bg-card"
          >
            <div className="flex min-w-0 flex-1 flex-col gap-0.5">
              <span className="text-xs text-muted-foreground">{earlierRangeText(fact, index)}</span>
              <span className="text-muted-foreground">
                <FactValue value={earlier.value} />
              </span>
              {earlier.note !== "" && (
                <span className="text-xs text-muted-foreground">{earlier.note}</span>
              )}
              {earlier.link !== "" && (
                <div className="pt-1">
                  <LinkChip link={earlier.link} name={`Früherer Wert ${earlier.value}`} />
                </div>
              )}
            </div>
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
          if (!window.confirm(`Früheren Wert „${earlier.value}“ löschen?`)) return;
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
