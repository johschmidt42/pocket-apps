import type { SceneName } from "../content/scenes.ts";
import type { SpecialWeapon } from "../content/weapons.ts";
import type { FreeGear } from "../content/forks.ts";
import type { Round } from "../content/rounds.ts";
import type { Talisman } from "../content/talismans.ts";
import type { Device } from "../game/controls.ts";
import { ActionButton } from "./action-button.tsx";
import { MenuScreen } from "./menu-screen.tsx";
import { RoundChoice } from "./round-choice.tsx";
import { RoundSettings } from "./round-settings.tsx";
import { SceneChoice } from "./scene-choice.tsx";
import { FirePowerChoice } from "./fire-power-choice.tsx";
import { useTexts } from "./texts.ts";
import { LoadoutButtons } from "./loadout-buttons.tsx";

/**
 * The setup of the next game, after "Start" on the title: the location, the gear (the special weapon, the talismans and
 * the parts of the "Kernspucker": each one a button that opens its own screen, the user's wish of 2026-12-21: easier to
 * use), the round (its waves with their enemies, and its four settings) with the fire power at the start, then the
 * button that starts the fight. The free play has only the "Kernspucker" as its primary weapon for now. The picture
 * shows the location behind the panel, the enemies of the wave that is on at its sides, and the chosen weapons under it.
 */
export function SetupScreen({
  scene,
  special,
  firePower,
  talismans,
  gear,
  round,
  shownWave,
  onScene,
  onFirePower,
  onSpecials,
  onTalismans,
  onParts,
  onRound,
  onStart,
  onBack,
  device,
}: {
  scene: SceneName;
  special: SpecialWeapon;
  /** The fire power at the start of the game. */
  firePower: number;
  /** The talismans that Seven wears in the free play. */
  talismans: readonly Talisman[];
  /** The parts of the "Kernspucker" in the free play. */
  gear: FreeGear;
  round: Round;
  /** The wave of the round that is on, from 0. */
  shownWave: number;
  onScene: (scene: SceneName) => void;
  onFirePower: (level: number) => void;
  /** Open the screens of the special weapon, of the talismans and of the parts of the "Kernspucker". */
  onSpecials: () => void;
  onTalismans: () => void;
  onParts: () => void;
  onRound: (round: Round, shownWave: number) => void;
  onStart: () => void;
  onBack: () => void;
  /** The device that the player used last: the line of the controls names its buttons. */
  device: Device;
}) {
  const texts = useTexts();
  return (
    <MenuScreen title={texts.setupTitle} onBack={onBack}>
      {/* A smaller gap than in the other menus: with the icons, the panel must still fit without a scrollbar. */}
      <div className="flex flex-col gap-[0.5cqw]">
        <SceneChoice scene={scene} onChange={onScene} />
        <LoadoutButtons
          special={special}
          talismans={talismans}
          gear={gear}
          onSpecials={onSpecials}
          onTalismans={onTalismans}
          onParts={onParts}
        />
        <RoundChoice round={round} shown={shownWave} onChange={onRound} />
        {/* The settings of the round, and the fire power at the start: one row. */}
        <div className="grid grid-cols-[1fr_auto_auto] gap-[0.6cqw]">
          <RoundSettings
            round={round}
            onChange={(next) => {
              onRound(next, shownWave);
            }}
          />
          <div aria-hidden="true" className="w-[0.12cqw] self-stretch bg-[#ff9a1f]/40" />
          <FirePowerChoice level={firePower} onChange={onFirePower} />
        </div>
        <div className="flex flex-col items-center gap-[0.3cqw]">
          <ActionButton main sound="uiStart" onClick={onStart}>
            {texts.fight}
          </ActionButton>
          {/* In a narrow field, the line of the controls is too small to read: the browser makes it at least 6 pixels
              high, and then the panel does not fit. It shows from a field of 600 pixels on. */}
          <p className="text-center text-[0.95cqw] leading-none text-[#e6d2ad] @max-[600px]:hidden">
            {device === "gamepad" ? texts.padControls : texts.controls}
          </p>
        </div>
      </div>
    </MenuScreen>
  );
}
