import { Button } from "@pocket-apps/ui/components/button";
import { cn } from "@pocket-apps/ui/lib/utils";
import { Pencil } from "lucide-react";
import { ROW_BUTTON_CLASS } from "./row-button.ts";

type EditRowButtonProps = {
  /** What the button does, with the name of the row, for example "IBAN bearbeiten". */
  label: string;
  /** False: only the pencil opens the dialog, not a tap anywhere on the row. */
  coversRow?: boolean;
  className?: string;
  onClick: () => void;
};

/**
 * The pencil at the right of a row. It opens the dialog of the row. All pencils of a card are in
 * one column. The row needs the class `relative` (see `row-button.ts`).
 */
export function EditRowButton({ label, coversRow = true, className, onClick }: EditRowButtonProps) {
  return (
    <Button
      size="icon-sm"
      variant="ghost"
      className={cn("-mr-1.5 text-muted-foreground", coversRow && ROW_BUTTON_CLASS, className)}
      aria-label={label}
      title={label}
      onClick={onClick}
    >
      <Pencil />
    </Button>
  );
}
