import { Button } from "@pocket-apps/ui/components/button";
import { cn } from "@pocket-apps/ui/lib/utils";
import { ArrowUpRight, Pencil } from "lucide-react";
import { folderText, missingText } from "./document-check.ts";
import { linkKind, sourceName } from "./sources.ts";
import { LINK_CLASS } from "./link-class.ts";
import { ABOVE_ROW_CLASS, ROW_BUTTON_CLASS } from "./row-button.ts";
import type { DocumentLink } from "./schema.ts";
import { SourceIcon } from "./source-icon.tsx";

/** The word for a link of each kind, for the names of the buttons. */
const KIND_NAMES = { document: "Dokument", link: "Link" };

type DocumentRowProps = {
  item: DocumentLink;
  /** True while the user can change the document. Then the row has the button for the dialog. */
  editing: boolean;
  onEdit: () => void;
};

/**
 * One link to a document in a `<ul>`: the name as a link, where the link goes, and the folder of
 * the file in OneDrive. A file that the last check did not find has a hint in red.
 */
export function DocumentRow({ item, editing, onEdit }: DocumentRowProps) {
  const place = item.oneDrive;
  // The top folder tells nothing more than "OneDrive".
  const folder = place?.found === true && place.folder !== "/" ? place.folder : "";
  const details = [sourceName(item.link), folder, item.note].filter((part) => part !== "");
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
        {place?.found === false && (
          <span className="text-xs text-destructive">
            {missingText(place)}
            {place.folder !== "" && ` · zuletzt in ${folderText(place.folder)}`}
          </span>
        )}
      </div>
      {editing && (
        <Button
          size="icon-sm"
          variant="outline"
          className={ROW_BUTTON_CLASS}
          aria-label={`${KIND_NAMES[linkKind(item.link)]} ${item.title} bearbeiten`}
          title={`${KIND_NAMES[linkKind(item.link)]} ${item.title} bearbeiten`}
          onClick={onEdit}
        >
          <Pencil />
        </Button>
      )}
    </li>
  );
}
