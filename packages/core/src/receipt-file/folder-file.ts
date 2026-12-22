import { useEffect, useState } from "react";
import type { ExtraFiles } from "../data-file/index.ts";

/** A file of the app folder for the screen: its object URL, or why there is none. */
export type FolderFile =
  { kind: "loading" } | { kind: "ok"; url: string } | { kind: "missing" } | { kind: "failed" };

/**
 * Reads the extra file `name` of `files` (from `useDataFile()`) from the app folder and gives an object URL for it. The URL is
 * freed when the name changes or the component goes. `type` is the media type of the file: a
 * cloud storage gives the bytes without it, and the browser needs it to show them.
 */
export function useFolderFile(files: ExtraFiles | null, name: string, type: string): FolderFile {
  const [state, setState] = useState<{ name: string; file: FolderFile }>({
    name,
    file: { kind: "loading" },
  });

  // The file is in the data folder (an external system).
  useEffect(() => {
    let active = true;
    let url: string | null = null;
    const show = (file: FolderFile) => {
      if (active) setState({ name, file });
    };
    const read = files ? files.read(name) : Promise.resolve(null);
    read.then(
      (blob) => {
        if (!blob) {
          show({ kind: "missing" });
          return;
        }
        if (!active) return;
        url = URL.createObjectURL(new Blob([blob], { type }));
        show({ kind: "ok", url });
      },
      () => {
        show({ kind: "failed" });
      },
    );
    return () => {
      active = false;
      if (url !== null) URL.revokeObjectURL(url);
    };
  }, [files, name, type]);

  // A new name loads: the old file must not show for it.
  return state.name === name ? state.file : { kind: "loading" };
}
