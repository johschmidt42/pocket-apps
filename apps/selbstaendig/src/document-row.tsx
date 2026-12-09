import { Button } from "@pocket-apps/ui/components/button";
import { cn } from "@pocket-apps/ui/lib/utils";
import { ArrowUpRight, Pencil } from "lucide-react";
import { sourceName } from "./documents.ts";
import { LINK_CLASS } from "./link-class.ts";
import { ABOVE_ROW_CLASS, ROW_BUTTON_CLASS } from "./row-button.ts";
import type { DocumentLink } from "./schema.ts";
import { SourceIcon } from "./source-icon.tsx";

type DocumentRowProps = {
  item: DocumentLink;
  /** True while the user can change the document. Then the row has the button for the dialog. */
  editing: boolean;
  onEdit: () => void;
};

/** One link to a document in a `<ul>`: the name as a link, and where the link goes. */
export function DocumentRow({ item, editing, onEdit }: DocumentRowProps) {
  const details = [sourceName(item.link), item.note].filter((part) => part !== "");
  return (
    <li className="relative -mx-2 flex items-start gap-3 rounded-xl px-2 py-2 hover:bg-muted/50">
      <span
        aria-hidden
        className="mt-0.5 flex size-9 shrink-0 items-center justify-center rounded-xl bg-muted"
      >
        <SourceIcon link={item.link} className="size-4" />
      </span>
      <div className="flex min-w-0 flex-1 flex-col text-sm wrap-anywhere">
        <a
          href={item.link}
          target="_blank"
          rel="noreferrer"
          className={cn(
            "inline-flex min-h-6 items-center gap-1 self-start font-medium pointer-coarse:min-h-8",
            LINK_CLASS,
            ABOVE_ROW_CLASS,
          )}
        >
          {item.title}
          <ArrowUpRight className="size-3.5 shrink-0 text-muted-foreground" aria-hidden />
        </a>
        {details.length > 0 && (
          <span className="text-xs text-muted-foreground">{details.join(" · ")}</span>
        )}
      </div>
      {editing && (
        <Button
          size="icon-sm"
          variant="outline"
          className={ROW_BUTTON_CLASS}
          aria-label={`Dokument ${item.title} bearbeiten`}
          title={`Dokument ${item.title} bearbeiten`}
          onClick={onEdit}
        >
          <Pencil />
        </Button>
      )}
    </li>
  );
}
