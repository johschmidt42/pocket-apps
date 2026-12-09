import { Button } from "@pocket-apps/ui/components/button";
import { Check, Pencil, SquareArrowOutUpRight } from "lucide-react";
import type { ReactNode } from "react";

type CardActionsProps = {
  /** True while the user changes the item. Then the row has only the button "Fertig". */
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
  /** More buttons after "Eigene Seite", only while the user reads, for example "Dokumente prüfen". */
  children?: ReactNode;
};

/**
 * The buttons at the top of an open card: "Bearbeiten" and "Eigene Seite". While the user changes
 * the item, "Fertig" takes the place of "Bearbeiten": the same button changes, it does not move.
 * They are at the left, where the title and the rows start: a button at the right floats alone
 * under the arrow of the card. They are at the top, so that a phone needs no scroll to them.
 */
export function CardActions({
  editing,
  editLabel,
  onEdit,
  onDone,
  pageLabel,
  onOpenPage,
  children,
}: CardActionsProps) {
  return (
    <div className="flex min-h-11 flex-wrap items-center gap-2">
      {editing ? (
        <Button size="sm" onClick={onDone}>
          <Check data-icon="inline-start" />
          Fertig
        </Button>
      ) : (
        <Button size="sm" variant="outline" aria-label={editLabel} onClick={onEdit}>
          <Pencil data-icon="inline-start" />
          Bearbeiten
        </Button>
      )}
      {!editing && onOpenPage && (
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
      {!editing && children}
    </div>
  );
}
