import { Button } from "@pocket-apps/ui/components/button";
import { cn } from "@pocket-apps/ui/lib/utils";
import type { ReactNode } from "react";
import type { SoundName } from "../content/sounds.ts";
import { ACTION_FONT } from "./action-font.ts";
import { useGamepad } from "./device.ts";
import { PadButton } from "./pad-button.tsx";
import { GOLD_WOOD, LIGHT_WOOD } from "./wood-style.ts";
import { useUiSound } from "./ui-sound.ts";

/**
 * A button of a screen on the field, in the look of the title. Its size follows the width of the field. A click plays
 * its sound: "uiClick", unless `sound` names another one, or `null` for none.
 */
export function ActionButton({
  main = false,
  sound = "uiClick",
  disabled = false,
  flat = false,
  padKey,
  onClick,
  children,
}: {
  /** The main button of a screen is larger and has the color of fire. The Enter key does the same as it. */
  main?: boolean;
  sound?: SoundName | null;
  /** True when the button does nothing now, for example "Fight!" with no enemy. */
  disabled?: boolean;
  /** True for a main button in a row of other choices (the setup): less high, as high as the row. */
  flat?: boolean;
  /**
   * The button of the gamepad that does the same. The button shows it while the player uses a gamepad, and the focus of the
   * gamepad does not go there (`gamepad-menu.ts`).
   */
  padKey?: "b" | "view";
  onClick: () => void;
  children: ReactNode;
}) {
  const play = useUiSound();
  const gamepad = useGamepad();
  return (
    <Button
      // A gamepad gives the focus to the main button first (`gamepad-menu.ts`).
      data-main={main ? "" : undefined}
      data-pad-key={padKey}
      variant={main ? "default" : "secondary"}
      disabled={disabled}
      onClick={() => {
        if (sound !== null) play(sound);
        onClick();
      }}
      className={cn(
        ACTION_FONT,
        main ? GOLD_WOOD : LIGHT_WOOD,
        // A board has only slightly round corners.
        "h-auto -skew-x-6 rounded-[0.5cqw] border-[0.22cqw] tracking-wider text-[#1a0508] italic hover:brightness-110",
        main ? "px-[4.5cqw] py-[1cqw] text-[2.6cqw]" : "px-[2.5cqw] py-[0.6cqw] text-[1.6cqw]",
        flat && "px-[3.5cqw] py-[0.55cqw]",
      )}
    >
      {gamepad && padKey !== undefined && <PadButton part={padKey} />}
      {children}
    </Button>
  );
}
