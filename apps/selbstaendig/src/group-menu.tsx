import { Button } from "@pocket-apps/ui/components/button";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@pocket-apps/ui/components/dropdown-menu";
import { ArrowRightLeft, Ellipsis, History, TextCursorInput, Trash2 } from "lucide-react";

type GroupMenuProps = {
  /** The name of the group, for a screen reader. */
  title: string;
  onRename: () => void;
  onRemove: () => void;
  /** Starts a new state of the group, for example after a move. `null`: not possible. */
  onSwitchState: (() => void) | null;
  /** Adds an earlier state of the group. `null`: the group has no states. */
  onAddEarlierState: (() => void) | null;
};

/**
 * The button "…" of a group and its menu: the actions on the whole group. The user needs them
 * rarely. In a menu, they take no room next to the facts, and no finger hits "Löschen" by mistake.
 */
export function GroupMenu({
  title,
  onRename,
  onRemove,
  onSwitchState,
  onAddEarlierState,
}: GroupMenuProps) {
  return (
    <DropdownMenu>
      <DropdownMenuTrigger asChild>
        <Button
          size="icon-sm"
          variant="ghost"
          className="-mr-1.5 text-muted-foreground"
          aria-label={`Mehr zu ${title}`}
          title={`Mehr zu ${title}`}
        >
          <Ellipsis />
        </Button>
      </DropdownMenuTrigger>
      <DropdownMenuContent className="w-auto" align="end">
        <DropdownMenuItem className="cursor-pointer" onSelect={onRename}>
          <TextCursorInput />
          Umbenennen
        </DropdownMenuItem>
        {onSwitchState && (
          <DropdownMenuItem className="cursor-pointer" onSelect={onSwitchState}>
            <ArrowRightLeft />
            Wechsel eintragen
          </DropdownMenuItem>
        )}
        {onAddEarlierState && (
          <DropdownMenuItem className="cursor-pointer" onSelect={onAddEarlierState}>
            <History />
            Früheren Stand nachtragen
          </DropdownMenuItem>
        )}
        <DropdownMenuSeparator />
        <DropdownMenuItem className="cursor-pointer" variant="destructive" onSelect={onRemove}>
          <Trash2 />
          Löschen
        </DropdownMenuItem>
      </DropdownMenuContent>
    </DropdownMenu>
  );
}
