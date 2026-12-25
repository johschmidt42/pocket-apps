import { MessageSquareText } from "lucide-react";

/** A note in a list, on one line. */
export function NoteLine({ note }: { note: string }) {
  return (
    <span className="flex min-w-0 items-center gap-1 text-xs">
      <MessageSquareText aria-hidden="true" className="size-3 shrink-0 text-muted-foreground" />
      <span className="sr-only">Notiz: </span>
      <span className="truncate">{note}</span>
    </span>
  );
}
