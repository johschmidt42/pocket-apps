import type { SevenColor } from "../content/seven-colors.ts";
import { ActionButton } from "./action-button.tsx";
import { ScreenFrame } from "./screen-frame.tsx";
import { TitleLogo } from "./title-logo.tsx";
import { useTexts } from "./texts.ts";

/**
 * The first screen: the name of the game in front of the scene, the button "Start" and the button "Settings".
 * "Start" leads to the setup of the next game. The name has the colors of Seven, as the player chose them.
 */
export function TitleScreen({
  onStart,
  onSettings,
  sevenColor,
}: {
  sevenColor: SevenColor;
  onStart: () => void;
  onSettings: () => void;
}) {
  const texts = useTexts();
  return (
    <ScreenFrame title="Bugfight" logo={<TitleLogo color={sevenColor} />}>
      <ActionButton main onClick={onStart}>
        {texts.start}
      </ActionButton>
      <ActionButton onClick={onSettings}>{texts.settings}</ActionButton>
    </ScreenFrame>
  );
}
