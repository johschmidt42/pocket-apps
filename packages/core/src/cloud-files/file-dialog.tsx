import { Button } from "@pocket-apps/ui/components/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@pocket-apps/ui/components/dialog";
import { Input } from "@pocket-apps/ui/components/input";
import { Label } from "@pocket-apps/ui/components/label";
import { ChevronRight, FileText, Folder, Search } from "lucide-react";
import { useEffect, useEffectEvent, useId, useRef, useState } from "react";
import { errorText } from "../error-text.ts";
import { CloudAccess } from "./access.tsx";
import { useCloudFiles } from "./context.ts";
import { SERVICE_NAMES, type CloudItem, type CloudService, type PickedFile } from "./types.ts";

/** Why the dialog needs the login. Dropbox asks at once for the permission to upload too. */
const LOGIN_REASONS: Record<CloudService, string> = {
  onedrive:
    "Für die Auswahl liest die App die Namen deiner Dateien und Ordner in OneDrive. Bei der ersten Anmeldung fragt Microsoft, ob du das erlaubst. Die App ändert dort nichts.",
  dropbox:
    "Für die Auswahl liest die App die Namen deiner Dateien und Ordner in Dropbox. Bei der ersten Anmeldung fragt Dropbox, ob du das erlaubst, und auch das Hochladen. Die App ändert deine Dateien dort nicht.",
};

type CloudFileDialogProps = {
  service: CloudService;
  open: boolean;
  /** The person picked a file. The dialog does not close itself. */
  onPick: (file: PickedFile) => void;
  onClose: () => void;
};

/**
 * Lets the person pick a file in OneDrive or Dropbox: the folders, a search, and the login in a
 * window of its own if there is none. It gives the ID of the file, its name, its web address and
 * its folder. The app keeps them, not the file. The ID stays the same when the person renames or
 * moves the file: `find` gives the file again. Tests give a fake cloud with `CloudFilesContext`.
 */
export function CloudFileDialog({ service, open, onPick, onClose }: CloudFileDialogProps) {
  return (
    // The dialog has no trigger. Thus it calls onOpenChange only to close.
    <Dialog open={open} onOpenChange={onClose}>
      {/* Only the list scrolls: the head, the search and the folders stay at the top. */}
      <DialogContent className="flex max-h-[calc(100dvh-2rem)] flex-col overflow-hidden">
        <DialogHeader>
          <DialogTitle>Aus {SERVICE_NAMES[service]} wählen</DialogTitle>
          <DialogDescription>
            Wähle die Datei. Die App speichert nur ihren Namen und den Link, nicht die Datei.
          </DialogDescription>
        </DialogHeader>
        {/* Each time the dialog opens, the picker starts again at the top folder. */}
        {open && (
          <CloudAccess service={service} reason={LOGIN_REASONS[service]}>
            {(loginLost) => <FilePicker service={service} onPick={onPick} loginLost={loginLost} />}
          </CloudAccess>
        )}
      </DialogContent>
    </Dialog>
  );
}

/** The items on the screen: of the folder at the end of the trail, or of the search. */
type Listing =
  { kind: "loading" } | { kind: "items"; items: CloudItem[] } | { kind: "error"; message: string };

type FilePickerProps = {
  service: CloudService;
  onPick: (file: PickedFile) => void;
  /** A request failed because the login ended in the meantime. */
  loginLost: () => void;
};

function FilePicker({ service, onPick, loginLost }: FilePickerProps) {
  const files = useCloudFiles(service);
  const cloud = SERVICE_NAMES[service];
  /** The folders from the top folder to the folder on the screen. */
  const [trail, setTrail] = useState<CloudItem[]>([]);
  const [typed, setTyped] = useState("");
  /** The text of the search on the screen. An empty text: the screen shows a folder. */
  const [search, setSearch] = useState("");
  const [listing, setListing] = useState<Listing>({ kind: "loading" });
  /** The number of the newest request: an older answer that comes late does not show. */
  const newest = useRef(0);
  const searchId = useId();

  /** Shows the folder at the end of `folders`, or the search for `text`. */
  function load(folders: CloudItem[], text: string) {
    setTrail(folders);
    setSearch(text);
    setListing({ kind: "loading" });
    return fetchItems(folders, text);
  }

  /** Asks the cloud for the items, and shows them when they come. */
  async function fetchItems(folders: CloudItem[], text: string) {
    newest.current += 1;
    const request = newest.current;
    try {
      const items =
        text === "" ? await files.list(folders.at(-1)?.id ?? null) : await files.search(text);
      if (request !== newest.current) return;
      setListing({ kind: "items", items });
    } catch (error) {
      if (request !== newest.current) return;
      // A login that ended in the meantime shows the login again, not an error of a request.
      const hasAccess = await files.hasAccess().catch(() => true);
      if (request !== newest.current) return;
      if (hasAccess) {
        setListing({ kind: "error", message: errorText(error) });
      } else {
        loginLost();
      }
    }
  }

  // The picker starts with the top folder: the first state already shows it as "loading".
  const fetchTop = useEffectEvent(() => {
    void fetchItems([], "");
  });
  useEffect(() => {
    fetchTop();
  }, []);

  return (
    <div className="flex min-h-0 min-w-0 flex-1 flex-col gap-3">
      <form
        className="flex gap-2"
        onSubmit={(event) => {
          event.preventDefault();
          // React passes the event on to a form around the button that opened the dialog. That
          // form must not save.
          event.stopPropagation();
          void load(trail, typed.trim());
        }}
      >
        <Label htmlFor={searchId} className="sr-only">
          In {cloud} suchen
        </Label>
        <Input
          id={searchId}
          className="min-w-0 flex-1"
          value={typed}
          placeholder={`In ${cloud} suchen …`}
          onChange={(event) => {
            setTyped(event.target.value);
          }}
        />
        <Button type="submit" variant="outline">
          <Search data-icon="inline-start" />
          Suchen
        </Button>
      </form>
      {search === "" ? (
        <nav aria-label="Ordner" className="flex flex-wrap items-center gap-x-1 text-sm">
          <Button
            size="sm"
            variant="ghost"
            className="-ml-2"
            onClick={() => {
              void load([], "");
            }}
          >
            {cloud}
          </Button>
          {trail.map((folder, index) => (
            <span key={folder.id} className="flex min-w-0 items-center gap-x-1">
              <ChevronRight className="size-4 shrink-0 text-muted-foreground" aria-hidden />
              <Button
                size="sm"
                variant="ghost"
                className="h-auto min-h-8 whitespace-normal"
                onClick={() => {
                  void load(trail.slice(0, index + 1), "");
                }}
              >
                {folder.name}
              </Button>
            </span>
          ))}
        </nav>
      ) : (
        <div className="flex flex-wrap items-center justify-between gap-x-2 text-sm">
          <p className="wrap-anywhere text-muted-foreground">Treffer für „{search}“</p>
          <Button
            size="sm"
            variant="ghost"
            onClick={() => {
              setTyped("");
              void load(trail, "");
            }}
          >
            Zurück zu den Ordnern
          </Button>
        </div>
      )}
      {listing.kind === "loading" && (
        <p role="status" className="p-2 text-sm text-muted-foreground">
          Lädt …
        </p>
      )}
      {listing.kind === "error" && (
        <div className="flex flex-col items-start gap-2">
          <p role="alert" className="text-sm text-destructive">
            {listing.message}
          </p>
          <Button
            size="sm"
            variant="outline"
            onClick={() => {
              void load(trail, search);
            }}
          >
            Erneut versuchen
          </Button>
        </div>
      )}
      {listing.kind === "items" && listing.items.length === 0 && (
        <p className="p-2 text-sm text-muted-foreground">
          {search === "" ? "Dieser Ordner ist leer." : "Nichts gefunden."}
        </p>
      )}
      {listing.kind === "items" && listing.items.length > 0 && (
        <ul
          aria-label="Ordner und Dateien"
          className="flex min-h-0 flex-col divide-y overflow-y-auto overscroll-contain rounded-xl border"
        >
          {listing.items.map((item) => (
            <li key={item.id}>
              <Button
                variant="ghost"
                className="h-auto min-h-11 w-full justify-start gap-3 rounded-none px-3 py-2 text-left font-normal whitespace-normal"
                onClick={() => {
                  if (item.kind === "file") {
                    const { id, name, link, folder } = item;
                    onPick({ service, id, name, link, folder });
                  } else {
                    setTyped("");
                    // A folder of the search has no trail: its place in the cloud is not known.
                    void load(search === "" ? [...trail, item] : [item], "");
                  }
                }}
              >
                {item.kind === "folder" ? (
                  <Folder className="size-4 shrink-0 text-muted-foreground" aria-hidden />
                ) : (
                  <FileText className="size-4 shrink-0 text-muted-foreground" aria-hidden />
                )}
                <span className="flex min-w-0 flex-1 flex-col wrap-anywhere">
                  <span className={item.kind === "folder" ? "font-medium" : undefined}>
                    <span className="sr-only">{item.kind === "folder" ? "Ordner:" : "Datei:"}</span>{" "}
                    {item.name}
                  </span>
                  {search !== "" && item.folder !== "" && (
                    <span className="text-xs text-muted-foreground">{item.folder}</span>
                  )}
                </span>
                {item.kind === "folder" && (
                  <ChevronRight className="size-4 shrink-0 text-muted-foreground" aria-hidden />
                )}
              </Button>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
