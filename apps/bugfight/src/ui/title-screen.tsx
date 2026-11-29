import type { EnemyChoice } from "../content/waves.ts";
import { ActionButton } from "./action-button.tsx";
import { EnemyChoiceSwitch } from "./enemy-choice.tsx";
import { ScreenFrame } from "./screen-frame.tsx";
import { useTexts } from "./texts.ts";

/**
 * The first screen: the name of the game, the choice of the enemies and the button "Start". The choice of the scene
 * stands at the top right, next to the choice of the language.
 */
export function TitleScreen({
  enemies,
  onEnemiesChange,
  onStart,
}: {
  enemies: EnemyChoice;
  onEnemiesChange: (enemies: EnemyChoice) => void;
  onStart: () => void;
}) {
  const texts = useTexts();
  return (
    <ScreenFrame line={texts.tagline} title="Bugfight" large>
      <EnemyChoiceSwitch enemies={enemies} onChange={onEnemiesChange} />
      <ActionButton main onClick={onStart}>
        {texts.start}
      </ActionButton>
      <p className="text-[1.3cqw] [text-shadow:0_1px_6px_rgb(0_0_0/0.9)]">{texts.controls}</p>
    </ScreenFrame>
  );
}
