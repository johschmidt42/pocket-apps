import { cn } from "@pocket-apps/ui/lib/utils";
import { Music, Volume2, VolumeX } from "lucide-react";

/**
 * The picture of the music (a note) or of the sounds (a speaker), for their switches. When it is off, the picture is
 * pale, and the note has a line through it (Lucide has no note with a line) and the speaker a cross. It is only a
 * picture: the switch has the name.
 */
export function SoundIcon({ kind, on }: { kind: "music" | "effects"; on: boolean }) {
  if (kind === "effects") {
    return on ? (
      <Volume2 aria-hidden="true" />
    ) : (
      <VolumeX aria-hidden="true" className="opacity-50" />
    );
  }
  return (
    <>
      <Music aria-hidden="true" className={cn(!on && "opacity-50")} />
      {!on && (
        <span
          aria-hidden="true"
          className="absolute h-[0.15em] w-[1.6em] rotate-45 rounded-full bg-current"
        />
      )}
    </>
  );
}
