import { cn } from "@pocket-apps/ui/lib/utils";
import type { SevenColor } from "../content/seven-colors.ts";
import type { LevelResult } from "../game/game.ts";
import { ActionButton } from "./action-button.tsx";
import { ClearedScreen } from "./cleared-screen.tsx";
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
  /** The color of Seven: his shield has it too. */
  color: SevenColor;
  /** True after a boss: the player beats it only one time, so there is no "Play again". */
  closed: boolean;
  /** True while the screen asks if the player wants to play the won level again (`onAgain` is the yes). */
  replayAsked: boolean;
  onCancelReplay: () => void;
  onMap: () => void;
};

/**
 * The screen after a game: "won" or "lost". In the free play, a new game, the way back to its setup or to the title. In the
 * campaign, a won level has its own screen (`ClearedScreen`). After a lost level, the level starts again.
 */
export function EndScreen({
  won,
  score,
  campaign,
  onAgain,
  onSetup,
  onQuit,
}: {
  won: boolean;
  /** The grains of pollen that Seven collected in this game. */
  score: number;
  /** The end of a level of the campaign. Null in the free play. */
  campaign: CampaignEnd | null;
  onAgain: () => void;
  /** The free play: back to its setup, with the settings of this game. */
  onSetup: () => void;
  onQuit: () => void;
}) {
  const texts = useTexts();
  if (won && campaign?.result) {
    return (
      <ClearedScreen
        result={campaign.result}
        spots={campaign.spots}
        boss={campaign.closed}
        color={campaign.color}
        replayAsked={campaign.replayAsked}
        onCancelReplay={campaign.onCancelReplay}
        onMap={campaign.onMap}
        onAgain={onAgain}
        onQuit={onQuit}
      />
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
        <div className="flex gap-[1.2cqw]">
          <ActionButton onClick={onSetup}>{texts.toSetup}</ActionButton>
          <ActionButton onClick={onQuit}>{texts.mainMenu}</ActionButton>
        </div>
      ) : (
        <div className="flex gap-[1.2cqw]">
          <ActionButton onClick={campaign.onMap}>{texts.toMap}</ActionButton>
          <ActionButton onClick={onQuit}>{texts.mainMenu}</ActionButton>
        </div>
      )}
    </ScreenFrame>
  );
}
