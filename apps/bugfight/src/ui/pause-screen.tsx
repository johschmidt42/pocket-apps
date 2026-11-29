import { ActionButton } from "./action-button.tsx";
import { ScreenFrame } from "./screen-frame.tsx";
import { useTexts } from "./texts.ts";

/** The screen of a paused game. */
export function PauseScreen({ onResume, onQuit }: { onResume: () => void; onQuit: () => void }) {
  const texts = useTexts();
  return (
    <ScreenFrame title={texts.pause} dim>
      <ActionButton main onClick={onResume}>
        {texts.resume}
      </ActionButton>
      <ActionButton onClick={onQuit}>{texts.mainMenu}</ActionButton>
    </ScreenFrame>
  );
}
