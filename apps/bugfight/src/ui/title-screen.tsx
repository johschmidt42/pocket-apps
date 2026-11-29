import { ActionButton } from "./action-button.tsx";
import { ScreenFrame } from "./screen-frame.tsx";
import { useTexts } from "./texts.ts";

/** The first screen: the name of the game and the button "Start". */
export function TitleScreen({ onStart }: { onStart: () => void }) {
  const texts = useTexts();
  return (
    <ScreenFrame line={texts.tagline} title="Bugfight" large>
      <ActionButton main onClick={onStart}>
        {texts.start}
      </ActionButton>
      <p className="text-[1.3cqw] [text-shadow:0_1px_6px_rgb(0_0_0/0.9)]">{texts.controls}</p>
    </ScreenFrame>
  );
}
