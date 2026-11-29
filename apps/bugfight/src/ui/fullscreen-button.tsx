import type { Fullscreen } from "@pocket-apps/core/use-fullscreen";
import { Button } from "@pocket-apps/ui/components/button";
import { Maximize, Minimize } from "lucide-react";
import { useTexts } from "./texts.ts";

/** A button that puts the whole page into full screen, and back. */
export function FullscreenButton({ fullscreen }: { fullscreen: Fullscreen }) {
  const texts = useTexts();
  if (!fullscreen.possible) return null;
  const label = fullscreen.active ? texts.exitFullscreen : texts.fullscreen;
  return (
    <Button
      variant="secondary"
      size="icon-sm"
      aria-label={label}
      title={label}
      onClick={fullscreen.active ? fullscreen.exit : fullscreen.enter}
    >
      {fullscreen.active ? <Minimize aria-hidden="true" /> : <Maximize aria-hidden="true" />}
    </Button>
  );
}
