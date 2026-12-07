import { cn } from "@pocket-apps/ui/lib/utils";
import type { SaveStatus } from "@pocket-apps/core/data-file";
import { Check, LoaderCircle, TriangleAlert } from "lucide-react";
import { useEffect, useState } from "react";
import { useTexts } from "./texts.ts";
import { DARK_WOOD } from "./wood-style.ts";

/** The small board of the sign at the bottom right of the field. */
const SIGN = cn(
  DARK_WOOD,
  "pointer-events-none absolute right-[1.2cqw] bottom-[1.2cqw] flex items-center gap-[0.5cqw] rounded-[0.6cqw] border-[0.15cqw] px-[0.9cqw] py-[0.35cqw] text-[1.1cqw] text-[#f4f7ee] italic",
);

/** How long "Saved" stays after a save, in milliseconds. */
const SAVED_SHOWS_MS = 1600;

/**
 * A small sign at the bottom right of the field while the game saves: a turning circle with "Saving …", then for a
 * short time a check with "Saved". After a failed save, a warning with "Not saved" stays. Nothing shows without a
 * folder, and nothing at the start, when the file is already saved. The status line under the header says the same
 * for a screen reader: this sign is only for the eyes. It shows also in the full screen, which covers the status line.
 *
 * At a checkpoint of the journey (`checkpoint`, the user's idea: a spinner, as games show it), the sign shows a turning
 * circle with "Checkpoint" in place of the save: the game saves there too, and one sign is enough.
 */
export function SaveIndicator({
  save,
  checkpoint = null,
}: {
  save: SaveStatus | null;
  /** The number of the checkpoint that shows now, or null. */
  checkpoint?: number | null;
}) {
  const texts = useTexts();
  const [previous, setPrevious] = useState(save);
  const [justSaved, setJustSaved] = useState(false);
  // A save that ends shows "Saved" for a short time. React allows this change of the state during the render.
  if (save !== previous) {
    setPrevious(save);
    setJustSaved(save === "saved" && (previous === "pending" || previous === "saving"));
  }
  // The timer that hides "Saved" again.
  useEffect(() => {
    if (!justSaved) return;
    const timer = setTimeout(() => {
      setJustSaved(false);
    }, SAVED_SHOWS_MS);
    return () => {
      clearTimeout(timer);
    };
  }, [justSaved]);

  const busy = save === "pending" || save === "saving";
  const failed = save === "failed" || save === "conflict";
  if (checkpoint !== null) {
    return (
      <div key={checkpoint} className={SIGN}>
        <LoaderCircle className="size-[1.4cqw] animate-spin" />
        {texts.checkpoint}
      </div>
    );
  }
  if (!busy && !failed && !justSaved) return null;
  return (
    <div aria-hidden="true" className={SIGN}>
      {busy ? (
        <LoaderCircle className="size-[1.4cqw] animate-spin" />
      ) : failed ? (
        <TriangleAlert className="size-[1.4cqw] text-[#ffb347]" />
      ) : (
        <Check className="size-[1.4cqw] text-[#9be37a]" />
      )}
      {busy ? texts.saving : failed ? texts.saveFailed : texts.savedShort}
    </div>
  );
}
