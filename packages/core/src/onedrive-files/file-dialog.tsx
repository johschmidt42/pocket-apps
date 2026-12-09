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
import { useContext, useEffect, useEffectEvent, useId, useRef, useState } from "react";
import { errorText } from "../error-text.ts";
import { OneDriveFilesContext } from "./files-context.ts";
import { browserOneDriveFiles, type OneDriveFiles, type OneDriveItem } from "./files.ts";

/** The file that the person picked: its name and the web address that opens it in OneDrive. */
export type PickedFile = { name: string; link: string };

type OneDriveFileDialogProps = {
  open: boolean;
  /** The person picked a file. The dialog does not close itself. */
  onPick: (file: PickedFile) => void;
  onClose: () => void;
};

/**
 * Lets the person pick a file in OneDrive: the folders, a search, and the login in a window of
 * its own if there is none. It gives the name of the file and its web address. The address has
 * the ID of the file, so it stays the same when the person renames or moves the file. The app
 * keeps this address as a link, not the file. Tests give a fake OneDrive with
 * `OneDriveFilesContext`.
 */
export function OneDriveFileDialog({ open, onPick, onClose }: OneDriveFileDialogProps) {
  return (
    // The dialog has no trigger. Thus it calls onOpenChange only to close.
    <Dialog open={open} onOpenChange={onClose}>
      {/* Only the list scrolls: the head, the search and the folders stay at the top. */}
      <DialogContent className="flex max-h-[calc(100dvh-2rem)] flex-col overflow-hidden">
        <DialogHeader>
          <DialogTitle>Aus OneDrive wählen</DialogTitle>
          <DialogDescription>
            Wähle die Datei. Die App speichert nur ihren Namen und den Link, nicht die Datei.
          </DialogDescription>
        </DialogHeader>
        {/* Each time the dialog opens, the picker starts again at the top folder. */}
        {open && <FilePicker onPick={onPick} />}
      </DialogContent>
    </Dialog>
  );
}

/** What the picker knows about the login. `message` is a German error, or `null`. */
type Access =
  | { kind: "checking" }
  | { kind: "login"; waiting: boolean; message: string | null }
  | { kind: "granted" };

/** The items on the screen: of the folder at the end of the trail, or of the search. */
type Listing =
  | { kind: "loading" }
  | { kind: "items"; items: OneDriveItem[] }
  | { kind: "error"; message: string };

const LOGIN_FAILED = "Die Anmeldung hat nicht geklappt. Versuche es noch einmal.";
const WINDOW_BLOCKED =
  "Der Browser hat das Fenster für die Anmeldung blockiert. Erlaube Pop-ups für diese Seite und versuche es noch einmal.";

/** If the person is logged in. `error` is a German error: the picker could not look for it. */
type Found = { granted: boolean; error: string | null };

function lookForLogin(files: OneDriveFiles): Promise<Found> {
  return files.hasAccess().then(
    (granted) => ({ granted, error: null }),
    (error: unknown) => ({ granted: false, error: errorText(error) }),
  );
}

function FilePicker({ onPick }: { onPick: (file: PickedFile) => void }) {
  const files = useContext(OneDriveFilesContext) ?? browserOneDriveFiles();
  const [access, setAccess] = useState<Access>({ kind: "checking" });
  /** The folders from the top folder to the folder on the screen. */
  const [trail, setTrail] = useState<OneDriveItem[]>([]);
  const [typed, setTyped] = useState("");
  /** The text of the search on the screen. An empty text: the screen shows a folder. */
  const [search, setSearch] = useState("");
  const [listing, setListing] = useState<Listing>({ kind: "loading" });
  /** The number of the newest request: an older answer that comes late does not show. */
  const newest = useRef(0);
  const searchId = useId();

  async function load(folders: OneDriveItem[], text: string) {
    newest.current += 1;
    const request = newest.current;
    setTrail(folders);
    setSearch(text);
    setListing({ kind: "loading" });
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
        setAccess({ kind: "login", waiting: false, message: null });
      }
    }
  }

  /**
   * Shows the top folder with a login. Without one, the login shows: with `error` (the picker could
   * not look for the login), or else with `message` and `waiting`.
   */
  function show(found: Found, message: string | null, waiting: boolean) {
    if (found.granted) {
      setAccess({ kind: "granted" });
      void load([], "");
    } else if (found.error !== null) {
      setAccess({ kind: "login", waiting: false, message: found.error });
    } else {
      setAccess({ kind: "login", waiting, message });
    }
  }

  async function check(message: string | null, waiting: boolean) {
    show(await lookForLogin(files), message, waiting);
  }

  const onLooked = useEffectEvent((found: Found) => {
    show(found, null, false);
  });
  // The window of the login closed, or the person came back from it: look for the login. Without
  // a login the picker waits on: the person can still be on the way.
  const onComeBack = useEffectEvent(() => {
    if (access.kind === "login" && access.waiting) void check(null, true);
  });
  useEffect(() => {
    void lookForLogin(files).then((found) => {
      onLooked(found);
    });
    const listener = () => {
      // A hidden page is still in the background: the person is not back yet.
      if (document.visibilityState === "visible") onComeBack();
    };
    // A computer gives the window the focus again. A phone shows the page again.
    window.addEventListener("focus", listener);
    document.addEventListener("visibilitychange", listener);
    return () => {
      window.removeEventListener("focus", listener);
      document.removeEventListener("visibilitychange", listener);
    };
  }, [files]);

  if (access.kind === "checking") {
    return (
      <p role="status" className="text-sm text-muted-foreground">
        Lädt …
      </p>
    );
  }

  if (access.kind === "login") {
    return (
      <div className="flex flex-col gap-4">
        <p className="text-sm text-muted-foreground">
          Für die Auswahl liest die App die Namen deiner Dateien und Ordner in OneDrive. Bei der
          ersten Anmeldung fragt Microsoft, ob du das erlaubst. Die App ändert dort nichts.
        </p>
        {access.message !== null && (
          <p role="alert" className="text-sm text-destructive">
            {access.message}
          </p>
        )}
        {access.waiting && (
          <p role="status" className="text-sm">
            Melde dich im neuen Fenster an. Danach geht es hier weiter.
          </p>
        )}
        <div className="flex flex-wrap justify-end gap-2">
          {access.waiting && (
            <Button
              variant="outline"
              onClick={() => {
                void check(LOGIN_FAILED, false);
              }}
            >
              Anmeldung prüfen
            </Button>
          )}
          <Button
            onClick={() => {
              const opened = files.openLogin();
              setAccess({
                kind: "login",
                waiting: opened,
                message: opened ? null : WINDOW_BLOCKED,
              });
            }}
          >
            Bei OneDrive anmelden
          </Button>
        </div>
      </div>
    );
  }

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
          In OneDrive suchen
        </Label>
        <Input
          id={searchId}
          className="min-w-0 flex-1"
          value={typed}
          placeholder="In OneDrive suchen …"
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
            OneDrive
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
                    onPick({ name: item.name, link: item.link });
                  } else {
                    setTyped("");
                    // A folder of the search has no trail: its place in OneDrive is not known.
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
