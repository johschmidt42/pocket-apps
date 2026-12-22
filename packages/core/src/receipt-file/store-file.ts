import type { ExtraFiles } from "../data-file/index.ts";
import { uniqueName } from "./file-names.ts";
import { fileExtension } from "./file-types.ts";
import type { StoredReceiptFile } from "./receipt-file-view.tsx";

export type StoreReceiptFileOptions = {
  /** The extra files of the app, from `useDataFile()`. */
  files: ExtraFiles | null;
  /** The name for the file, without its extension: "2026-12-09-edeka". */
  baseName: string;
  /** The names of the files of all other receipts. */
  taken: ReadonlySet<string>;
  /** The file that the user picked, or `null`: the saved file stays. */
  picked: File | null;
  /** The saved file of the receipt, or `null` if it has none. */
  old: StoredReceiptFile | null;
};

/**
 * Writes the picked file of a receipt into the app folder, or gives the saved file its new name.
 * Returns the file for the data file. It throws if the picked file cannot be written. A failed
 * rename keeps the old name: the name is only for the folder. The old file stays: the app removes
 * it with `removeOldFile()` after it changed its data.
 */
export async function storeReceiptFile({
  files,
  baseName,
  taken,
  picked,
  old,
}: StoreReceiptFileOptions): Promise<StoredReceiptFile | null> {
  if (picked) {
    if (!files) throw new Error("Die App hat keinen Speicherort für die Datei.");
    const name = uniqueName(baseName, fileExtension(picked), taken);
    await files.write(name, picked);
    return { name, originalName: picked.name, type: picked.type };
  }
  if (!old || !files) return old;
  const name = uniqueName(baseName, fileExtension(old), taken);
  if (name === old.name) return old;
  try {
    const blob = await files.read(old.name);
    if (!blob) return old;
    await files.write(name, blob);
    return { ...old, name };
  } catch {
    return old;
  }
}

/** Removes the old file after a new file or a new name. A failure only leaves a file behind. */
export function removeOldFile(
  files: ExtraFiles | null,
  old: StoredReceiptFile | null,
  saved: StoredReceiptFile | null,
): void {
  if (!files || !old || !saved || old.name === saved.name) return;
  files.remove(old.name).catch(() => undefined);
}
