// A file that the user drags onto the page, or pastes with Ctrl+V (Mac: ⌘V).

import { useEffect, useEffectEvent, useState } from "react";

/** A file for a receipt: a photo or a PDF file. */
export function isReceiptFile(file: { type: string }): boolean {
  return file.type === "application/pdf" || file.type.startsWith("image/");
}

/** The first photo or PDF file of a list, or `null`. Other files (for example Word) do not count. */
export function firstReceiptFile(files: Iterable<File> | null | undefined): File | null {
  return Array.from(files ?? []).find(isReceiptFile) ?? null;
}

/**
 * The photo or PDF file of a paste, or `null`. A clipboard with a text (for example a copy from
 * Word or Excel, often with an image too) stays a normal paste of the text.
 */
export function pastedFile(data: Pick<DataTransfer, "types" | "files"> | null): File | null {
  if (!data || data.types.includes("text/plain")) return null;
  return firstReceiptFile(data.files);
}

/** True if a drag carries files (not a text or a link of the page). */
function carriesFiles(event: DragEvent): boolean {
  return event.dataTransfer?.types.includes("Files") ?? false;
}

/**
 * Gives a photo or a PDF file that the user drops onto the page or pastes, to `onFile`. `null`
 * turns it off, for example while the AI reads: then a dropped file does nothing, and the browser
 * does not open it in place of the app. A paste of a text stays a normal paste. Returns true while
 * the user drags files over the page and `onFile` is on: then show `DropHint`.
 */
export function useFileDrop(onFile: ((file: File) => void) | null): boolean {
  const [dragging, setDragging] = useState(false);
  const enabled = onFile !== null;
  const take = useEffectEvent((file: File) => {
    onFile?.(file);
  });

  // The drag and the paste are events of the browser window.
  useEffect(() => {
    // A drag enters and leaves each element under the pointer: count them.
    let depth = 0;
    function enter(event: DragEvent) {
      if (!carriesFiles(event)) return;
      depth += 1;
      setDragging(true);
    }
    function over(event: DragEvent) {
      // Without this, the browser opens the file in place of the page.
      if (carriesFiles(event)) event.preventDefault();
    }
    function leave(event: DragEvent) {
      if (!carriesFiles(event)) return;
      depth = Math.max(0, depth - 1);
      if (depth === 0) setDragging(false);
    }
    function drop(event: DragEvent) {
      if (!carriesFiles(event)) return;
      event.preventDefault();
      depth = 0;
      setDragging(false);
      const file = firstReceiptFile(event.dataTransfer?.files);
      if (file) take(file);
    }
    function paste(event: ClipboardEvent) {
      const file = pastedFile(event.clipboardData);
      if (!file) return;
      event.preventDefault();
      take(file);
    }
    window.addEventListener("dragenter", enter);
    window.addEventListener("dragover", over);
    window.addEventListener("dragleave", leave);
    window.addEventListener("drop", drop);
    window.addEventListener("paste", paste);
    return () => {
      window.removeEventListener("dragenter", enter);
      window.removeEventListener("dragover", over);
      window.removeEventListener("dragleave", leave);
      window.removeEventListener("drop", drop);
      window.removeEventListener("paste", paste);
    };
  }, []);

  return dragging && enabled;
}
