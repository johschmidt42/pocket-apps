import type { SceneName } from "../content/scenes.ts";
import type { EnemyChoice } from "../content/waves.ts";
import { ActionButton } from "./action-button.tsx";
import { EnemyChoiceSwitch } from "./enemy-choice.tsx";
import { MenuScreen } from "./menu-screen.tsx";
import { SceneChoice } from "./scene-choice.tsx";
import { useTexts } from "./texts.ts";

/**
 * The setup of the next game, after "Start" on the title: the location and the enemies, then the button that starts
 * the fight. The picture shows the location behind the panel and the chosen enemies at its sides. A later choice (for
 * example the difficulty) is one more row in the panel.
 */
export function SetupScreen({
  scene,
  enemies,
  onScene,
  onEnemies,
  onStart,
  onBack,
}: {
  scene: SceneName;
  enemies: EnemyChoice;
  onScene: (scene: SceneName) => void;
  onEnemies: (enemies: EnemyChoice) => void;
  onStart: () => void;
  onBack: () => void;
}) {
  const texts = useTexts();
  return (
    <MenuScreen title={texts.setupTitle} onBack={onBack}>
      <SceneChoice scene={scene} onChange={onScene} />
      <EnemyChoiceSwitch enemies={enemies} onChange={onEnemies} />
      <div className="flex flex-col items-center gap-[0.8cqw] pt-[0.6cqw]">
        <ActionButton main onClick={onStart}>
          {texts.fight}
        </ActionButton>
        <p className="text-center text-[1.05cqw] text-[#b9c4b0]">{texts.controls}</p>
      </div>
    </MenuScreen>
  );
}
