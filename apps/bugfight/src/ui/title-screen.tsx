import { showsAppOnly } from "@pocket-apps/core/app-shell";
import { ActionButton } from "./action-button.tsx";
import { ExitButton } from "./exit-button.tsx";
import { GameUpdateButton } from "./game-update-button.tsx";
import { useTexts } from "./texts.ts";

/**
 * The first screen: a painted picture of Seven on a broken flower pot covers the field (`title/title.webp`). The
 * buttons "Campaign", "Free Play" and "Settings" stand in a column at the right, in the light of the sun: Seven stands
 * in the middle (from 53 to 65 % of the width), and the dew drop at the left stays free too. "Campaign" leads to the
 * map of the campaign, "Free Play" to the setup of the next game. The installed game has no header: there, "Exit" closes
 * it, and a button loads a new version.
 *
 * The screen shows no logo for now (the user, 2026-12-17): the name of the game is only a heading for screen readers.
 * The logo in the colors of Seven is still in `title-logo.tsx`.
 */
export function TitleScreen({
  onCampaign,
  onFreePlay,
  onSettings,
}: {
  onCampaign: () => void;
  onFreePlay: () => void;
  onSettings: () => void;
}) {
  const texts = useTexts();
  return (
    <section className="absolute inset-0 bg-[url(/src/ui/title/title.webp)] bg-cover bg-center">
      <h2 className="sr-only">Bugfight</h2>
      <div className="absolute top-[13cqw] right-[2.5cqw] flex w-[30cqw] flex-col items-center gap-[1.4cqw] text-center">
        <ActionButton main onClick={onCampaign}>
          {texts.campaign}
        </ActionButton>
        <ActionButton onClick={onFreePlay}>{texts.freePlay}</ActionButton>
        <ActionButton onClick={onSettings}>{texts.settings}</ActionButton>
        {showsAppOnly() && (
          <>
            <ExitButton />
            <GameUpdateButton />
          </>
        )}
      </div>
    </section>
  );
}
