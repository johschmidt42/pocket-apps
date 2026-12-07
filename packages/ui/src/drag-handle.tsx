import { Button } from "./components/button.tsx";
import { GripVertical } from "lucide-react";
import type { ComponentProps } from "react";
import { SORT_HINT_ID } from "./drag-sort.ts";

export type DragHandleProps = ComponentProps<typeof Button> & {
  /** The name of the item, for example "„Projects“". */
  name: string;
  /** A smaller, lighter grip, for the rows inside a list. */
  small?: boolean;
};

/**
 * The grip at the left of a row. A finger on the grip moves the row and does not scroll the
 * page (`touch-none`). On a touch screen, the small grip has the size of the normal one,
 * so that a finger hits it. Drag it to move the row. With the keyboard focus on it,
 * the arrow keys move the row. Give it the props of `useDragSort().handleProps(id)`, and render
 * `<SortHint />` once on the page.
 */
export function DragHandle({ name, small = false, ...props }: DragHandleProps) {
  return (
    <Button
      // In a form, a button without a type would send the form.
      type="button"
      variant="ghost"
      size={small ? "icon-xs" : "icon-sm"}
      className={
        small
          ? "cursor-grab touch-none text-muted-foreground/60 select-none hover:text-foreground active:cursor-grabbing pointer-coarse:size-8"
          : "cursor-grab touch-none text-muted-foreground select-none active:cursor-grabbing"
      }
      aria-label={`${name} verschieben`}
      aria-describedby={SORT_HINT_ID}
      {...props}
    >
      <GripVertical />
    </Button>
  );
}
