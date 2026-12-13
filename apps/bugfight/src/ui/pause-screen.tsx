import type { Slots } from "../content/slots.ts";
import type { Talisman } from "../content/talismans.ts";
import { ActionButton } from "./action-button.tsx";
import { ScreenFrame } from "./screen-frame.tsx";
import { TalismanSockets } from "./talisman-sockets.tsx";
import { useTexts } from "./texts.ts";

/** The screen of a paused game. In the campaign, the second button goes back to the map, else to the title. */
export function PauseScreen({
  onResume,
  onQuit,
  onMap,
  talismans,
}: {
  onResume: () => void;
  onQuit: () => void;
  /** Back to the map of the campaign. Null in the free play. */
  onMap: (() => void) | null;
  /** The talismans of Seven, or null: the free play has none. */
  talismans: Slots<Talisman> | null;
}) {
  const texts = useTexts();
  return (
    <ScreenFrame title={texts.pause} dim>
      {/* The game plays "uiResume" when it runs again: the button needs no sound of its own. */}
      <ActionButton main sound={null} onClick={onResume}>
        {texts.resume}
      </ActionButton>
      {onMap === null ? (
        <ActionButton onClick={onQuit}>{texts.mainMenu}</ActionButton>
      ) : (
        <ActionButton onClick={onMap}>{texts.toMap}</ActionButton>
      )}
      {talismans !== null && <TalismanSockets talismans={talismans} />}
    </ScreenFrame>
  );
}
