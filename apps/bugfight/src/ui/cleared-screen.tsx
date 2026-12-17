import { useState } from "react";
import type { SevenColor } from "../content/seven-colors.ts";
import type { LevelResult } from "../game/game.ts";
import { ActionButton } from "./action-button.tsx";
import { showOf, type BonusKind } from "./cleared-show.ts";
import { ClearedStage } from "./cleared-stage.tsx";
import { ReplayQuestion } from "./replay-question.tsx";
import { useTexts } from "./texts.ts";
import { useShowClock } from "./use-show-clock.ts";

/**
 * The screen after a won level of the campaign. Its picture is a short show (`ClearedStage`): the jar of pollen fills,
 * and each bonus has its own scene. The buttons work from the start: nobody waits for the show. It does not show all
 * pollen of Seven (they are at the top left) and his spots (the user's wish, 2026-12-12). A screen reader gets the
 * numbers as a plain list.
 */
export function ClearedScreen({
  result,
  spots,
  boss,
  color,
  replayAsked,
  onCancelReplay,
  onMap,
  onAgain,
  onQuit,
}: {
  result: LevelResult;
  /** The spots of Seven in the save game: a new try starts with them. */
  spots: number;
  /** True after a boss: no bonus for all pollen, and no "Play again". */
  boss: boolean;
  color: SevenColor;
  replayAsked: boolean;
  onCancelReplay: () => void;
  onMap: () => void;
  onAgain: () => void;
  onQuit: () => void;
}) {
  const texts = useTexts();
  // The show belongs to the win: a later change of the progress does not start it again.
  const [show] = useState(() => showOf(result, boss));
  const time = useShowClock(show);
  const title = result.part === null ? texts.levelWon : texts.partCleared[result.part];
  const lines: Record<BonusKind, (amount: number) => string> = {
    noDamage: texts.noDamageBonus,
    allPollen: texts.allPollenBonus,
    pouch: texts.pouchBonus,
    thistle: texts.thistleBonus,
  };
  const got = show.bonuses.filter(({ amount }) => amount > 0);
  // Seven played the level before: it gives each grain only one time.
  const fresh =
    result.gained < result.pollen + result.noDamage + result.allPollen
      ? texts.newPollen(result.gained)
      : null;
  return (
    <section className="absolute inset-0 flex flex-col items-center justify-end bg-[rgb(4_12_6/0.66)] pb-[2.2cqw] text-center">
      <ClearedStage show={show} time={time} title={title} fresh={fresh} color={color} />
      <h2 className="sr-only">{title}</h2>
      <div role="group" aria-label={texts.pollenSummary} className="sr-only">
        <p>{texts.pollenJar(result.pollen, result.all)}</p>
        {got.length > 0 && (
          <ul>
            {got.map(({ kind, amount }) => (
              <li key={kind}>{lines[kind](amount)}</li>
            ))}
          </ul>
        )}
        {fresh !== null && <p>{fresh}</p>}
      </div>
      <div className="relative flex flex-col items-center gap-[0.9cqw]">
        {replayAsked ? (
          <ReplayQuestion spots={spots} side="left" onYes={onAgain} onNo={onCancelReplay} />
        ) : (
          <>
            <ActionButton main onClick={onMap}>
              {texts.next}
            </ActionButton>
            {/* Side by side: the jar needs the height. The main menu is the way out (the user missed it). */}
            <div className="flex gap-[1.2cqw]">
              {!boss && <ActionButton onClick={onAgain}>{texts.again}</ActionButton>}
              <ActionButton onClick={onQuit}>{texts.mainMenu}</ActionButton>
            </div>
          </>
        )}
      </div>
    </section>
  );
}
