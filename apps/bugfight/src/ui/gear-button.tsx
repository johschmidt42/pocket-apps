import { ActionButton } from "./action-button.tsx";
import { useTexts } from "./texts.ts";

/**
 * The button that opens the gear of Seven, on the map, in a workshop and in the pause. On a gamepad, View presses it
 * (`data-gear`, `gamepad-menu.ts`). It stands alone: the special weapon and the talismans that he uses show in the gear, and the
 * talismans hang on him (the user, 2026-12-22).
 */
export function GearButton({ onGear }: { onGear: () => void }) {
  const texts = useTexts();
  return (
    <div data-gear="">
      <ActionButton onClick={onGear}>{texts.gear}</ActionButton>
    </div>
  );
}
