import { ImageIcon } from "lucide-react";
import { useEffect, useState } from "react";
import { useDataFile, type SentPhoto } from "./schema.ts";

export type ChatPhotoProps = {
  photo: SentPhoto;
  /** True in a saved chat: there, a photo without a file is a photo that the app did not keep. */
  saved: boolean;
};

/** The photo of a chat message: the picture from the app folder, or else its name. */
export function ChatPhoto({ photo, saved }: ChatPhotoProps) {
  if (photo.file === null) {
    // A saved chat from before version 10.0 has no photo file.
    return <PhotoName name={photo.name} note={saved ? "Foto nicht gespeichert" : null} />;
  }
  return <StoredPhoto file={photo.file} name={photo.name} />;
}

type PhotoState =
  { kind: "loading" } | { kind: "ok"; url: string } | { kind: "missing" } | { kind: "failed" };

const NOTES = {
  loading: "lädt …",
  missing: "nicht gefunden",
  failed: "lädt nicht. Prüfe die Verbindung.",
} as const;

function StoredPhoto({ file, name }: { file: string; name: string }) {
  const { files } = useDataFile();
  const [state, setState] = useState<PhotoState>({ kind: "loading" });

  // The photo is a file in the data folder (an external system).
  useEffect(() => {
    let active = true;
    let url: string | null = null;
    const read = files ? files.read(file) : Promise.resolve(null);
    read.then(
      (blob) => {
        if (!active) return;
        if (!blob) {
          setState({ kind: "missing" });
          return;
        }
        url = URL.createObjectURL(blob);
        setState({ kind: "ok", url });
      },
      () => {
        if (active) setState({ kind: "failed" });
      },
    );
    return () => {
      active = false;
      if (url !== null) URL.revokeObjectURL(url);
    };
  }, [files, file]);

  if (state.kind !== "ok") return <PhotoName name={name} note={NOTES[state.kind]} />;
  // A click opens the photo in full size.
  return (
    <a href={state.url} target="_blank" rel="noreferrer" className="mt-1 block cursor-pointer">
      <img
        src={state.url}
        alt={`Foto: ${name}`}
        className="max-h-64 w-full rounded-md bg-background object-contain"
      />
    </a>
  );
}

function PhotoName({ name, note }: { name: string; note: string | null }) {
  return (
    <span className="mt-1 flex items-center gap-1 text-xs opacity-80">
      <ImageIcon aria-hidden="true" className="size-3 shrink-0" />
      {note === null ? name : `${name} – ${note}`}
    </span>
  );
}
