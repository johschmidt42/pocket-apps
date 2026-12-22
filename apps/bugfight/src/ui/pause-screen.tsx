import type { CampaignProgress } from "../schema.ts";
import { ActionButton } from "./action-button.tsx";
import { ScreenFrame } from "./screen-frame.tsx";
import { SevenGear } from "./seven-gear.tsx";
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
  gear,
  onGear,
}: {
  onResume: () => void;
  /** Back to the setup of the free play. */
  onSetup: () => void;
  onQuit: () => void;
  /** Back to the map of the campaign. Null in the free play. */
  onMap: (() => void) | null;
  /** The progress of the campaign with the gear of Seven, or null: the free play has none. */
  gear: CampaignProgress | null;
  /** Opens the gear, only to look at it. */
  onGear: () => void;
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
      {gear !== null && <SevenGear progress={gear} onGear={onGear} />}
    </ScreenFrame>
  );
}
