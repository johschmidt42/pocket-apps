import type { SceneName } from "../content/scenes.ts";
import type { EnemyChoice } from "../content/waves.ts";
import { ActionButton } from "./action-button.tsx";
import { EnemyChoiceSwitch } from "./enemy-choice.tsx";
import { SceneChoiceSwitch } from "./scene-choice.tsx";
import { ScreenFrame } from "./screen-frame.tsx";
import { useTexts } from "./texts.ts";

/** The first screen: the name of the game, the choice of the enemies and of the scene, and the button "Start". */
export function TitleScreen({
  enemies,
  onEnemiesChange,
  scene,
  onSceneChange,
  onStart,
}: {
  enemies: EnemyChoice;
  onEnemiesChange: (enemies: EnemyChoice) => void;
  scene: SceneName;
  onSceneChange: (scene: SceneName) => void;
  onStart: () => void;
}) {
  const texts = useTexts();
  return (
    <ScreenFrame line={texts.tagline} title="Bugfight" large>
      {/* The two choices stand side by side: the title keeps its height, and Seven stays free under it. */}
      <div className="flex items-end gap-[2.4cqw]">
        <EnemyChoiceSwitch enemies={enemies} onChange={onEnemiesChange} />
        <SceneChoiceSwitch scene={scene} onChange={onSceneChange} />
      </div>
      <ActionButton main onClick={onStart}>
        {texts.start}
      </ActionButton>
      <p className="text-[1.3cqw] [text-shadow:0_1px_6px_rgb(0_0_0/0.9)]">{texts.controls}</p>
    </ScreenFrame>
  );
}
