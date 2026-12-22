import { Button } from "@pocket-apps/ui/components/button";
import { X } from "lucide-react";
import { lineName, type DraftLine } from "./draft.ts";
import { ItemNote } from "./item-note.tsx";
import { LineFields } from "./line-fields.tsx";

export type LineRowProps = {
  line: DraftLine;
  /** The number of the line on the screen, from 1. */
  number: number;
  disabled: boolean;
  /** The id of the input with a problem, after a save: it gets a red frame. */
  invalidId: string | null;
  onChange: (line: DraftLine) => void;
  onRemove: () => void;
};

/** One line of a purchase in the form, with its note. A correction of the line removes the note. */
export function LineRow({ line, number, disabled, invalidId, onChange, onRemove }: LineRowProps) {
  const name = lineName(line, number);
  return (
    <li className="flex flex-col gap-2 rounded-2xl border p-2">
      <LineFields
        line={line}
        number={number}
        disabled={disabled}
        invalidId={invalidId}
        onChange={(changed) => {
          onChange({ ...changed, note: "" });
        }}
      >
        <Button
          type="button"
          variant="ghost"
          size="icon-sm"
          aria-label={`${name} entfernen`}
          disabled={disabled}
          onClick={onRemove}
        >
          <X />
        </Button>
      </LineFields>
      {line.note !== "" && (
        <ItemNote
          note={line.note}
          itemName={name}
          disabled={disabled}
          onAccept={() => {
            onChange({ ...line, note: "" });
          }}
        />
      )}
    </li>
  );
}
