import { ActionButton } from "./action-button.tsx";
import { ScreenFrame } from "./screen-frame.tsx";
import { useTexts } from "./texts.ts";

/** The screen after a game: "won" or "lost", with a new game or the way back to the title. */
export function EndScreen({
  won,
  score,
  onAgain,
  onQuit,
}: {
  won: boolean;
  /** The grains of pollen that Seven collected in this game. */
  score: number;
  onAgain: () => void;
  onQuit: () => void;
}) {
  const texts = useTexts();
  return (
    <ScreenFrame
      // Only the lost game has a line over the title.
      {...(won ? {} : { line: texts.lostLine })}
      title={won ? texts.won : texts.lost}
      dim
    >
      <p className="text-[2cqw] font-bold [text-shadow:0_2px_8px_rgb(0_0_0/0.8)]">
        {texts.pollenCollected(score)}
      </p>
      <ActionButton main onClick={onAgain}>
        {texts.again}
      </ActionButton>
      <ActionButton onClick={onQuit}>{texts.mainMenu}</ActionButton>
    </ScreenFrame>
  );
}
