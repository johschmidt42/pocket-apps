import { Checkbox } from "@pocket-apps/ui/components/checkbox";
import { Label } from "@pocket-apps/ui/components/label";
import { cn } from "@pocket-apps/ui/lib/utils";
import type { ReactNode } from "react";

export type CheckItemProps = {
  /** The ID of the checkbox. */
  id: string;
  checked: boolean;
  onCheckedChange: (checked: boolean) => void;
  /** The text of the row. A tap on it switches the checkbox too. */
  children: ReactNode;
};

/**
 * A row of a recipe with a checkbox at the left, for an ingredient or a step. The whole row is
 * the label: on a phone, a tap anywhere on it checks it off. A checked row is gray and crossed out.
 */
export function CheckItem({ id, checked, onCheckedChange, children }: CheckItemProps) {
  return (
    <div className="flex items-start gap-3">
      <Checkbox
        id={id}
        checked={checked}
        className="mt-3 pointer-coarse:size-5"
        onCheckedChange={(value) => {
          onCheckedChange(value === true);
        }}
      />
      <Label
        htmlFor={id}
        className={cn(
          "flex min-w-0 flex-1 cursor-pointer items-start gap-3 py-2 text-base leading-normal font-normal",
          checked && "text-muted-foreground line-through",
        )}
      >
        {children}
      </Label>
    </div>
  );
}
