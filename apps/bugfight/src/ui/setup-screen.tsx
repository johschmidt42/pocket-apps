import type { SceneName } from "../content/scenes.ts";
import type { PrimaryWeapon } from "../content/weapons.ts";
import type { EnemyChoice } from "../content/waves.ts";
import { ActionButton } from "./action-button.tsx";
import { EnemyChoiceSwitch } from "./enemy-choice.tsx";
import { MenuScreen } from "./menu-screen.tsx";
import { SceneChoice } from "./scene-choice.tsx";
import { useTexts } from "./texts.ts";
import { WeaponChoice } from "./weapon-choice.tsx";

/**
 * The setup of the next game, after "Start" on the title: the location, the primary weapon and the enemies, then the
 * button that starts the fight. The picture shows the location behind the panel, the chosen enemies at its sides,
 * and the chosen weapon under it. A later choice (for
 * example the difficulty) is one more row in the panel.
 */
export function SetupScreen({
  scene,
  weapon,
  enemies,
  onScene,
  onWeapon,
  onEnemies,
  onStart,
  onBack,
}: {
  scene: SceneName;
  weapon: PrimaryWeapon;
  enemies: EnemyChoice;
  onScene: (scene: SceneName) => void;
  onWeapon: (weapon: PrimaryWeapon) => void;
  onEnemies: (enemies: EnemyChoice) => void;
  onStart: () => void;
  onBack: () => void;
}) {
  const texts = useTexts();
  return (
    <MenuScreen title={texts.setupTitle} onBack={onBack}>
      <SceneChoice scene={scene} onChange={onScene} />
      <WeaponChoice weapon={weapon} onChange={onWeapon} />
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
