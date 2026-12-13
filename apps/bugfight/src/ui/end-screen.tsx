import { cn } from "@pocket-apps/ui/lib/utils";
import type { LevelResult } from "../game/game.ts";
import { ActionButton } from "./action-button.tsx";
import { PollenJar } from "./pollen-jar.tsx";
import { ReplayQuestion } from "./replay-question.tsx";
import { ScreenFrame } from "./screen-frame.tsx";
import { useTexts } from "./texts.ts";

/** The look of a line of text on the screen. */
const LINE = "font-bold [text-shadow:0_2px_8px_rgb(0_0_0/0.8)]";

/** The end of a level of the campaign: its pollen, the spots of Seven, and the way back to the map. */
export type CampaignEnd = {
  /** The pollen of the won level with its bonuses. Null after a lost level. */
  result: LevelResult | null;
  /** The spots of Seven in the save game: his next level or his next try starts with them. */
  spots: number;
  /** True after a boss: the player beats it only one time, so there is no "Play again". */
  closed: boolean;
  /** True while the screen asks if the player wants to play the won level again (`onAgain` is the yes). */
  replayAsked: boolean;
  onCancelReplay: () => void;
  onMap: () => void;
};

/**
 * The screen after a game: "won" or "lost". In the free play, a new game or the way back to the title. In the
 * campaign, a won level fills the jar of pollen and shows the bonuses, and "Continue" goes to the map. It does not show
 * all pollen of Seven (they are at the top left) and his spots (the user's wish, 2026-12-12). After a lost level, the
 * level starts again.
 */
export function EndScreen({
  won,
  score,
  campaign,
  onAgain,
  onQuit,
}: {
  won: boolean;
  /** The grains of pollen that Seven collected in this game. */
  score: number;
  /** The end of a level of the campaign. Null in the free play. */
  campaign: CampaignEnd | null;
  onAgain: () => void;
  onQuit: () => void;
}) {
  const texts = useTexts();
  if (campaign !== null && won) {
    const { noDamage = 0, allPollen = 0, pouch = 0 } = campaign.result ?? {};
    const bonuses = [
      ...(noDamage > 0 ? [texts.noDamageBonus(noDamage)] : []),
      ...(allPollen > 0 ? [texts.allPollenBonus(allPollen)] : []),
      ...(pouch > 0 ? [texts.pouchBonus(pouch)] : []),
    ];
    return (
      <ScreenFrame
        title={
          campaign.result?.part == null ? texts.levelWon : texts.partCleared[campaign.result.part]
        }
        dim
        compact
      >
        <PollenJar
          pollen={score}
          all={campaign.result?.all ?? score}
          after={
            <>
              {bonuses.length > 0 && (
                // In one line: the screen with the jar is as high as the field.
                <p className={cn(LINE, "text-[1.7cqw] text-[#ffd83a]")}>{bonuses.join(" · ")}</p>
              )}
              {campaign.result !== null &&
                campaign.result.gained <
                  campaign.result.pollen + campaign.result.noDamage + campaign.result.allPollen && (
                  // Seven played the level before: it gives each grain only one time.
                  <p className={cn(LINE, "text-[1.7cqw] text-[#ffd83a]")}>
                    {texts.newPollen(campaign.result.gained)}
                  </p>
                )}
            </>
          }
        />
        {campaign.replayAsked ? (
          <ReplayQuestion
            spots={campaign.spots}
            side="left"
            onYes={onAgain}
            onNo={campaign.onCancelReplay}
          />
        ) : (
          <>
            <ActionButton main onClick={campaign.onMap}>
              {texts.next}
            </ActionButton>
            {/* Side by side: the screen with the jar is high. The main menu is the way out (the user missed it). */}
            <div className="flex gap-[1.2cqw]">
              {!campaign.closed && <ActionButton onClick={onAgain}>{texts.again}</ActionButton>}
              <ActionButton onClick={onQuit}>{texts.mainMenu}</ActionButton>
            </div>
          </>
        )}
      </ScreenFrame>
    );
  }
  return (
    <ScreenFrame
      // Only the lost game has a line over the title.
      {...(won ? {} : { line: texts.lostLine })}
      title={won ? texts.won : texts.lost}
      dim
    >
      <p className={cn(LINE, "text-[2cqw]")}>{texts.pollenCollected(score)}</p>
      {campaign !== null && (
        <p className={cn(LINE, "text-[1.7cqw]")}>{texts.nextTrySpots(campaign.spots)}</p>
      )}
      <ActionButton main sound="uiStart" onClick={onAgain}>
        {texts.again}
      </ActionButton>
      {campaign === null ? (
        <ActionButton onClick={onQuit}>{texts.mainMenu}</ActionButton>
      ) : (
        <div className="flex gap-[1.2cqw]">
          <ActionButton onClick={campaign.onMap}>{texts.toMap}</ActionButton>
          <ActionButton onClick={onQuit}>{texts.mainMenu}</ActionButton>
        </div>
      )}
    </ScreenFrame>
  );
}
