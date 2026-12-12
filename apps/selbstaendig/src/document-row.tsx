import { Button } from "@pocket-apps/ui/components/button";
import {
  Tooltip,
  TooltipContent,
  TooltipProvider,
  TooltipTrigger,
} from "@pocket-apps/ui/components/tooltip";
import { cn } from "@pocket-apps/ui/lib/utils";
import { ArrowUpRight, Folder, Pencil } from "lucide-react";
import { folderText, missingText } from "./document-check.ts";
import { linkKind, sourceName } from "./sources.ts";
import { LINK_CLASS } from "./link-class.ts";
import { ABOVE_ROW_CLASS, ROW_BUTTON_CLASS } from "./row-button.ts";
import type { DocumentLink } from "./schema.ts";
import { SourceIcon } from "./source-icon.tsx";
import { useCurrentLink } from "./use-current-link.ts";

/** The word for a link of each kind, for the names of the buttons. */
const KIND_NAMES = { document: "Dokument", link: "Link" };

type DocumentRowProps = {
  item: DocumentLink;
  /** True while the user can change the document. Then the row has the button for the dialog. */
  editing: boolean;
  onEdit: () => void;
};

/**
 * One link to a document in a `<ul>`: the name as a link and the note. The symbol tells the place
 * of a file (OneDrive, Google Drive, Dropbox); a web page also shows its host name. The folder of a
 * file in OneDrive or Dropbox shows at once in a tooltip on hover: the line keeps its room for
 * the note. A file that the last check did not find has a hint in red.
 */
export function DocumentRow({ item, editing, onEdit }: DocumentRowProps) {
  const place = item.cloudFile;
  const folder = place?.found === true ? folderText(place) : null;
  const { link: href, refresh } = useCurrentLink(item);
  const host = linkKind(item.link) === "link" ? sourceName(item.link) : "";
  const details = [host, item.note].filter((part) => part !== "");
  const link = (
    <a
      href={href}
      target="_blank"
      rel="noreferrer"
      // The user can have moved the file meanwhile: the link is ready before the click.
      onPointerEnter={refresh}
      onFocus={refresh}
      className={cn(
        "inline-flex min-h-6 items-center gap-1 self-start font-medium pointer-coarse:min-h-8",
        LINK_CLASS,
        ABOVE_ROW_CLASS,
      )}
    >
      {item.title}
      <ArrowUpRight className="size-3.5 shrink-0 text-muted-foreground" aria-hidden />
    </a>
  );
  return (
    <li className="relative -mx-2 flex items-start gap-3 rounded-xl px-2 py-2 hover:bg-muted/50">
      <span
        aria-hidden
        className="mt-0.5 flex size-9 shrink-0 items-center justify-center rounded-xl bg-muted"
      >
        <SourceIcon link={item.link} className="size-4" />
      </span>
      <div className="flex min-w-0 flex-1 flex-col text-sm wrap-anywhere">
        {folder === null ? (
          link
        ) : (
          // The folder shows at once when the mouse is on the link, next to it: the line keeps its
          // room, and the tooltip covers no other row.
          <TooltipProvider>
            <Tooltip>
              <TooltipTrigger asChild>{link}</TooltipTrigger>
              <TooltipContent side="right" sideOffset={8}>
                <Folder className="size-3.5 shrink-0" aria-hidden />
                {folder}
              </TooltipContent>
            </Tooltip>
          </TooltipProvider>
        )}
        {details.length > 0 && (
          <span className="text-xs text-muted-foreground">{details.join(" · ")}</span>
        )}
        {place?.found === false && (
          <span className="text-xs text-destructive">
            {missingText(place)}
            {place.folder !== "" && ` · zuletzt in ${folderText(place)}`}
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
