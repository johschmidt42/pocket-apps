import type { SceneName } from "../content/scenes.ts";
import type { PrimaryWeapon, SpecialWeapon } from "../content/weapons.ts";
import type { EnemyChoice } from "../content/waves.ts";
import { ActionButton } from "./action-button.tsx";
import { EnemyChoiceSwitch } from "./enemy-choice.tsx";
import { MenuScreen } from "./menu-screen.tsx";
import { SceneChoice } from "./scene-choice.tsx";
import { SpecialChoice } from "./special-choice.tsx";
import { useTexts } from "./texts.ts";
import { WeaponChoice } from "./weapon-choice.tsx";

/**
 * The setup of the next game, after "Start" on the title: the location, the primary weapon and the special weapon
 * side by side, the enemies, then the button that starts the fight. The picture shows the location behind the panel,
 * the chosen enemies at its sides, and the chosen weapons under it. A later choice (for example the difficulty) is one
 * more row in the panel.
 */
export function SetupScreen({
  scene,
  weapon,
  special,
  enemies,
  onScene,
  onWeapon,
  onSpecial,
  onEnemies,
  onStart,
  onBack,
}: {
  scene: SceneName;
  weapon: PrimaryWeapon;
  special: SpecialWeapon;
  enemies: EnemyChoice;
  onScene: (scene: SceneName) => void;
  onWeapon: (weapon: PrimaryWeapon) => void;
  onSpecial: (special: SpecialWeapon) => void;
  onEnemies: (enemies: EnemyChoice) => void;
  onStart: () => void;
  onBack: () => void;
}) {
  const texts = useTexts();
  return (
    <MenuScreen title={texts.setupTitle} onBack={onBack}>
      {/* A smaller gap than in the other menus: with the icons, the panel must still fit without a scrollbar. */}
      <div className="flex flex-col gap-[0.6cqw]">
        <SceneChoice scene={scene} onChange={onScene} />
        {/* The two weapons share one row: the panel does not get taller. A gap with a thin line divides the two
            choices, so that the player sees which buttons belong together. The parts of the row are 3 to 2, as the
            3 primary weapons and the 2 special weapons: each item has about the same width. */}
        <div className="grid grid-cols-[3fr_auto_2fr] gap-[0.8cqw]">
          <WeaponChoice weapon={weapon} onChange={onWeapon} />
          <div aria-hidden="true" className="w-[0.12cqw] self-stretch bg-[#ff9a1f]/40" />
          <SpecialChoice special={special} onChange={onSpecial} />
        </div>
        <EnemyChoiceSwitch enemies={enemies} onChange={onEnemies} />
        <div className="flex flex-col items-center gap-[0.6cqw]">
          <ActionButton main onClick={onStart}>
            {texts.fight}
          </ActionButton>
          {/* In a narrow field, the line of the controls is too small to read: the browser makes it at least 6 pixels
              high, and then the panel does not fit. It shows from a field of 600 pixels on. */}
          <p className="text-center text-[0.95cqw] leading-none text-[#b9c4b0] @max-[600px]:hidden">
            {texts.controls}
          </p>
        </div>
      </div>
    </MenuScreen>
  );
}
