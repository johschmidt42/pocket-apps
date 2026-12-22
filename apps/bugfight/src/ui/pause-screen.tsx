import { ActionButton } from "./action-button.tsx";
import { ScreenFrame } from "./screen-frame.tsx";
import { GearButton } from "./gear-button.tsx";
import { useTexts } from "./texts.ts";

/**
 * The screen of a paused game. In the campaign, the second button goes back to the map. In the free play, it goes back
 * to the setup with its choices (the user, 2026-12-21), and a third button to the title.
 */
export function PauseScreen({
  onResume,
  onSetup,
  onQuit,
  onMap,
  onGear,
}: {
  onResume: () => void;
  /** Back to the setup of the free play. */
  onSetup: () => void;
  onQuit: () => void;
  /** Back to the map of the campaign. Null in the free play. */
  onMap: (() => void) | null;
  /** Opens the gear, only to look at it. Null in the free play, and while Seven owns only his first special weapon. */
  onGear: (() => void) | null;
}) {
  const texts = useTexts();
  return (
    <ScreenFrame title={texts.pause} dim>
      {/* The game plays "uiResume" when it runs again: the button needs no sound of its own. */}
      <ActionButton main sound={null} onClick={onResume}>
        {texts.resume}
      </ActionButton>
      {onMap === null ? (
        <>
          <ActionButton onClick={onSetup}>{texts.toSetup}</ActionButton>
          <ActionButton onClick={onQuit}>{texts.mainMenu}</ActionButton>
        </>
      ) : (
        <ActionButton onClick={onMap}>{texts.toMap}</ActionButton>
      )}
      {onGear !== null && <GearButton onGear={onGear} />}
    </ScreenFrame>
  );
}
