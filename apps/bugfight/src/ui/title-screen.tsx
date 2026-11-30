import { ActionButton } from "./action-button.tsx";
import { ScreenFrame } from "./screen-frame.tsx";
import { useTexts } from "./texts.ts";

/**
 * The first screen: the name of the game in front of the scene, the button "Start" and the button "Settings".
 * "Start" leads to the setup of the next game.
 */
export function TitleScreen({
  onStart,
  onSettings,
}: {
  onStart: () => void;
  onSettings: () => void;
}) {
  const texts = useTexts();
  return (
    <ScreenFrame title="Bugfight" large>
      <ActionButton main onClick={onStart}>
        {texts.start}
      </ActionButton>
      <ActionButton onClick={onSettings}>{texts.settings}</ActionButton>
    </ScreenFrame>
  );
}
