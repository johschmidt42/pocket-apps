import { CameraButton } from "@pocket-apps/core/camera-button";
import { errorText } from "@pocket-apps/core/error-text";
import { FileButton } from "@pocket-apps/core/file-button";
import { newId } from "@pocket-apps/core/new-id";
import { useFolderFile } from "@pocket-apps/core/receipt-file";
import { Alert, AlertDescription } from "@pocket-apps/ui/components/alert";
import { Button } from "@pocket-apps/ui/components/button";
import {
  Dialog,
  DialogClose,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@pocket-apps/ui/components/dialog";
import { Camera, ImageIcon, ImagePlus, LoaderCircle, Trash2 } from "lucide-react";
import { useState } from "react";
import { photoName, type ShrinkPhoto } from "./photo.ts";
import { setLinePhoto } from "./receipts.ts";
import { useDataFile } from "./schema.ts";

export type LinePhotoProps = {
  receiptId: string;
  lineId: string;
  /** The text of the line, for the labels. */
  text: string;
  /** The name of the photo in the app folder, or `null`. */
  photo: string | null;
  shrinkPhoto: ShrinkPhoto;
};

/** The media type of a stored photo: `shrinkPhoto` makes a JPEG. */
const PHOTO_TYPE = "image/jpeg";

/** What runs: nothing, or the new photo goes to the folder. Or why the last photo failed. */
type Phase = { kind: "idle" } | { kind: "saving" } | { kind: "error"; message: string };

/**
 * The photo of one line of a saved receipt: a small picture, or a button to add one. It opens a
 * dialog with the large photo, where the user takes, picks or removes the photo.
 */
export function LinePhoto({ receiptId, lineId, text, photo, shrinkPhoto }: LinePhotoProps) {
  const { update, files } = useDataFile();
  const [open, setOpen] = useState(false);
  const [phase, setPhase] = useState<Phase>({ kind: "idle" });
  const name = text === "" ? "Position" : text;

  async function pick(file: File) {
    if (!files) return;
    setPhase({ kind: "saving" });
    let blob: Blob;
    try {
      blob = await shrinkPhoto(file);
    } catch {
      setPhase({ kind: "error", message: "Die Datei ist kein Bild, das der Browser lesen kann." });
      return;
    }
    const newPhoto = photoName(newId());
    try {
      await files.write(newPhoto, blob);
    } catch (writeError) {
      setPhase({
        kind: "error",
        message: `Das Foto wurde nicht gespeichert: ${errorText(writeError)}`,
      });
      return;
    }
    update((data) => setLinePhoto(data, receiptId, lineId, newPhoto));
    // A failed remove only leaves the old photo behind.
    if (photo !== null) files.remove(photo).catch(() => undefined);
    setPhase({ kind: "idle" });
  }

  function remove() {
    if (photo === null || !window.confirm(`Das Foto von „${name}“ löschen?`)) return;
    update((data) => setLinePhoto(data, receiptId, lineId, null));
    files?.remove(photo).catch(() => undefined);
  }

  const busy = phase.kind === "saving";
  return (
    <Dialog
      open={open}
      onOpenChange={(opens) => {
        // While the photo is saved, the dialog stays: the user cannot remove the line meanwhile.
        if (busy) return;
        setOpen(opens);
        if (!opens && phase.kind === "error") setPhase({ kind: "idle" });
      }}
    >
      {photo === null ? (
        <Button
          variant="ghost"
          size="icon-sm"
          className="shrink-0 text-muted-foreground pointer-coarse:size-8"
          aria-label={`Foto zu ${name} hinzufügen`}
          title="Foto hinzufügen"
          onClick={() => {
            setOpen(true);
          }}
        >
          <ImagePlus />
        </Button>
      ) : (
        <Thumbnail
          photo={photo}
          name={name}
          onClick={() => {
            setOpen(true);
          }}
        />
      )}
      <DialogContent showCloseButton={false}>
        <DialogHeader>
          <DialogTitle className="wrap-anywhere">Foto: {name}</DialogTitle>
          <DialogDescription>Ein Foto zeigt dir später, was diese Position war.</DialogDescription>
        </DialogHeader>
        {photo !== null && <LargePhoto photo={photo} name={name} />}
        {phase.kind === "error" && (
          <Alert variant="destructive">
            <AlertDescription>{phase.message}</AlertDescription>
          </Alert>
        )}
        {busy && (
          <p role="status" className="flex items-center gap-2 text-sm text-muted-foreground">
            <LoaderCircle aria-hidden="true" className="size-4 animate-spin" />
            Das Foto wird gespeichert …
          </p>
        )}
        <div className="grid grid-cols-1 gap-2 sm:flex sm:flex-wrap">
          <CameraButton
            variant="outline"
            inputLabel={`Kamera für ${name}`}
            disabled={busy}
            onFile={(file) => void pick(file)}
          >
            <Camera data-icon="inline-start" />
            Foto aufnehmen
          </CameraButton>
          <FileButton
            variant="outline"
            accept="image/*"
            inputLabel={`Foto-Datei für ${name}`}
            disabled={busy}
            onFile={(file) => void pick(file)}
          >
            <ImagePlus data-icon="inline-start" />
            {photo === null ? "Foto wählen" : "Anderes Foto wählen"}
          </FileButton>
          {photo !== null && (
            <Button variant="ghost" disabled={busy} onClick={remove}>
              <Trash2 data-icon="inline-start" />
              Foto löschen
            </Button>
          )}
        </div>
        <DialogFooter>
          <DialogClose asChild>
            <Button disabled={busy}>Fertig</Button>
          </DialogClose>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}

/** The small photo in the row of a line. It opens the dialog. */
function Thumbnail({ photo, name, onClick }: { photo: string; name: string; onClick: () => void }) {
  const { files } = useDataFile();
  const state = useFolderFile(files, photo, PHOTO_TYPE);
  return (
    <Button
      variant="outline"
      aria-label={`Foto von ${name}`}
      className="size-10 shrink-0 overflow-hidden rounded-lg p-0 text-muted-foreground"
      onClick={onClick}
    >
      {state.kind === "ok" ? (
        <img src={state.url} alt="" className="size-full object-cover" />
      ) : state.kind === "loading" ? (
        <LoaderCircle aria-hidden="true" className="size-4 animate-spin" />
      ) : (
        <ImageIcon aria-hidden="true" className="size-4" />
      )}
    </Button>
  );
}

/** The large photo in the dialog, or why it does not show. */
function LargePhoto({ photo, name }: { photo: string; name: string }) {
  const { files } = useDataFile();
  const state = useFolderFile(files, photo, PHOTO_TYPE);
  switch (state.kind) {
    case "loading":
      return (
        <p role="status" className="flex items-center gap-2 text-sm text-muted-foreground">
          <LoaderCircle aria-hidden="true" className="size-4 animate-spin" />
          Das Foto lädt …
        </p>
      );
    case "missing":
      return (
        <Alert variant="destructive">
          <AlertDescription>Das Foto ist nicht mehr im App-Ordner.</AlertDescription>
        </Alert>
      );
    case "failed":
      return (
        <Alert variant="destructive">
          <AlertDescription>Das Foto lädt nicht. Prüfe die Verbindung.</AlertDescription>
        </Alert>
      );
    case "ok":
      return (
        <img
          src={state.url}
          alt={`Foto von ${name}`}
          className="max-h-[55vh] w-full rounded-2xl bg-muted object-contain"
        />
      );
  }
}
