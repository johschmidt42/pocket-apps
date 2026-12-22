import { Button } from "@pocket-apps/ui/components/button";
import { Check, MessageCircleQuestionMark, X } from "lucide-react";

export type ItemNoteProps = {
  note: string;
  /** The name of the item, for the screen reader. */
  itemName: string;
  disabled?: boolean;
  /** The item is right: the note goes. */
  onAccept: () => void;
  /** The item is wrong: the user corrects it. Not in the form: there, the inputs are above. */
  onReject?: () => void;
};

/** The doubt about one item, with a check mark ("right") and an X ("wrong"). */
export function ItemNote({ note, itemName, disabled = false, onAccept, onReject }: ItemNoteProps) {
  return (
    <div className="flex items-center gap-1 rounded-xl bg-muted py-1 pr-1 pl-2.5 text-sm">
      <MessageCircleQuestionMark aria-hidden="true" className="mr-1 size-4 shrink-0" />
      <span className="min-w-0 flex-1 wrap-anywhere">{note}</span>
      <Button
        type="button"
        variant="ghost"
        size="icon-sm"
        aria-label={`Stimmt: ${itemName}`}
        title="Stimmt"
        disabled={disabled}
        onClick={onAccept}
      >
        <Check />
      </Button>
      {onReject && (
        <Button
          type="button"
          variant="ghost"
          size="icon-sm"
          aria-label={`Stimmt nicht: ${itemName}`}
          title="Stimmt nicht: korrigieren"
          disabled={disabled}
          onClick={onReject}
        >
          <X />
        </Button>
      )}
    </div>
  );
}
