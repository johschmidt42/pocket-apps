import { Button } from "@pocket-apps/ui/components/button";
import { SquareArrowOutUpRight } from "lucide-react";
import type { ReactNode } from "react";

type CardActionsProps = {
  /** The first button, for what the user does most, for example "Angabe" or "Bearbeiten". */
  main: ReactNode;
  /** The name of the button "Eigene Seite", for a screen reader. */
  pageLabel: string;
  /** Shows the own page of the item. `null`: no button, for example on the own page. */
  onOpenPage: (() => void) | null;
  /** More buttons after "Eigene Seite", for example "Dokumente prüfen". */
  children?: ReactNode;
  /** The menu of the item. It is at the right, in one column with the pencils of the rows. */
  menu?: ReactNode;
};

/**
 * The buttons at the top of an open card: the main button and "Eigene Seite". They are at the
 * left, where the title and the rows start. They are at the top, so that a phone needs no scroll to
 * them. The menu keeps its place at the right when the buttons need a second line.
 */
export function CardActions({ main, pageLabel, onOpenPage, children, menu }: CardActionsProps) {
  return (
    <div className="flex min-h-11 items-start gap-1 py-1.5">
      <div className="flex min-w-0 flex-1 flex-wrap items-center gap-x-1 gap-y-2">
        {main}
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
        {children}
      </div>
      {menu}
    </div>
  );
}
