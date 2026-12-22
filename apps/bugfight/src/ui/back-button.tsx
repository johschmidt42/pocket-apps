import { ActionButton } from "./action-button.tsx";
import { useGamepad } from "./device.ts";
import { useTexts } from "./texts.ts";

/**
 * "← Back" at the top left of a menu screen. The Esc key does the same, and B on a gamepad: while the player uses one,
 * the button shows B in place of the arrow, and the focus does not go there (the user, 2026-12-22).
 */
export function BackButton({ onBack }: { onBack: () => void }) {
  const texts = useTexts();
  const gamepad = useGamepad();
  return (
    <div className="absolute top-[3%] left-[2%]">
      <ActionButton sound="uiBack" padKey="b" onClick={onBack}>
        {gamepad ? "" : "← "}
        {texts.back}
      </ActionButton>
    </div>
  );
}
