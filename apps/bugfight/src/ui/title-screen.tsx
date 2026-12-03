import type { SevenColor } from "../content/seven-colors.ts";
import { ActionButton } from "./action-button.tsx";
import { ScreenFrame } from "./screen-frame.tsx";
import { TitleLogo } from "./title-logo.tsx";
import { useTexts } from "./texts.ts";

/**
 * The first screen: the name of the game in front of the scene, and the buttons "Campaign", "Free Play" and
 * "Settings". "Campaign" leads to the map of the campaign, "Free Play" to the setup of the next game. The name has the
 * colors of Seven, as the player chose them.
 */
export function TitleScreen({
  onCampaign,
  onFreePlay,
  onSettings,
  sevenColor,
}: {
  sevenColor: SevenColor;
  onCampaign: () => void;
  onFreePlay: () => void;
  onSettings: () => void;
}) {
  const texts = useTexts();
  return (
    <ScreenFrame title="Bugfight" logo={<TitleLogo color={sevenColor} />}>
      <ActionButton main onClick={onCampaign}>
        {texts.campaign}
      </ActionButton>
      <ActionButton onClick={onFreePlay}>{texts.freePlay}</ActionButton>
      <ActionButton onClick={onSettings}>{texts.settings}</ActionButton>
    </ScreenFrame>
  );
}
