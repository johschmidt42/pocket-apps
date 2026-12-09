import { Button } from "@pocket-apps/ui/components/button";
import { Check, Pencil, SquareArrowOutUpRight } from "lucide-react";

type CardActionsProps = {
  /** True while the user changes the item. Then the bar has only the button "Fertig". */
  editing: boolean;
  /** The name of the button "Bearbeiten", for a screen reader, for example "Gruppe Steuer bearbeiten". */
  editLabel: string;
  /** The user taps "Bearbeiten": the item shows its buttons, or a dialog opens. */
  onEdit: () => void;
  /** The user taps "Fertig". */
  onDone?: () => void;
  /** The name of the button "Eigene Seite", for a screen reader. */
  pageLabel: string;
  /** Shows the own page of the item. `null`: no button, for example on the own page. */
  onOpenPage: (() => void) | null;
};

/**
 * The buttons at the top of an open card: "Bearbeiten" and "Eigene Seite". While the user changes
 * the item, a bar over the full width with the word "Bearbeiten" and the button "Fertig" replaces
 * them. Both have the same height, so nothing jumps. They are at the top, so that a phone needs no
 * scroll to them.
 */
export function CardActions({
  editing,
  editLabel,
  onEdit,
  onDone,
  pageLabel,
  onOpenPage,
}: CardActionsProps) {
  if (editing) {
    return (
      <div className="flex min-h-11 items-center justify-between gap-2 rounded-xl bg-muted px-1.5 py-1.5">
        {/* One short word: a longer hint can break into two lines while the card opens. */}
        <p className="px-1.5 text-sm font-medium text-muted-foreground">Bearbeiten</p>
        <Button size="sm" onClick={onDone}>
          <Check data-icon="inline-start" />
          Fertig
        </Button>
      </div>
    );
  }
  // At the left, where the title and the rows start: a button at the right floats alone under the
  // arrow of the card.
  return (
    <div className="flex min-h-11 flex-wrap items-center gap-2">
      <Button size="sm" variant="outline" aria-label={editLabel} onClick={onEdit}>
        <Pencil data-icon="inline-start" />
        Bearbeiten
      </Button>
      {onOpenPage && (
        <Button
          size="sm"
          variant="ghost"
          className="text-muted-foreground"
          aria-label={pageLabel}
          onClick={onOpenPage}
        >
          <SquareArrowOutUpRight data-icon="inline-start" />
          Eigene Seite
        </Button>
      )}
    </div>
  );
}
