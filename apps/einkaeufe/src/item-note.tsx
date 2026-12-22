import { Button } from "@pocket-apps/ui/components/button";
import { Check, MessageCircleQuestionMark } from "lucide-react";

export type ItemNoteProps = {
  note: string;
  /** The name of the item, for the screen reader. */
  itemName: string;
  disabled?: boolean;
  /** The user says that the item is right: the note goes. */
  onClear: () => void;
};

/** The doubt about one item, with a button that removes it. */
export function ItemNote({ note, itemName, disabled = false, onClear }: ItemNoteProps) {
  return (
    <div className="flex items-center gap-2 rounded-xl bg-muted py-1 pr-1 pl-2.5 text-sm">
      <MessageCircleQuestionMark aria-hidden="true" className="size-4 shrink-0" />
      <span className="min-w-0 flex-1 wrap-anywhere">{note}</span>
      <Button
        type="button"
        variant="ghost"
        size="sm"
        aria-label={`Passt: ${itemName}`}
        disabled={disabled}
        onClick={onClear}
      >
        <Check data-icon="inline-start" />
        Passt
      </Button>
    </div>
  );
}
