import type { Fullscreen } from "@pocket-apps/core/use-fullscreen";
import { Button } from "@pocket-apps/ui/components/button";
import { cn } from "@pocket-apps/ui/lib/utils";
import { Maximize, Minimize } from "lucide-react";
import { CHOICE_ITEM } from "./choice-style.ts";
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
      // The look of the choices in the menus, as the language switch next to it.
      className={cn(CHOICE_ITEM, "h-8 w-8 rounded-lg border-2 px-0")}
      aria-label={label}
      title={label}
      onClick={fullscreen.active ? fullscreen.exit : fullscreen.enter}
    >
      {fullscreen.active ? <Minimize aria-hidden="true" /> : <Maximize aria-hidden="true" />}
    </Button>
  );
}
