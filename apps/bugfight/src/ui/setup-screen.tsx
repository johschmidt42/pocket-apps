import type { SceneName } from "../content/scenes.ts";
import type { PrimaryWeapon, SpecialWeapon } from "../content/weapons.ts";
import type { Round } from "../content/rounds.ts";
import type { Talisman } from "../content/talismans.ts";
import type { Device } from "../game/controls.ts";
import { Button } from "@pocket-apps/ui/components/button";
import { cn } from "@pocket-apps/ui/lib/utils";
import { ActionButton } from "./action-button.tsx";
import { MENU_ITEM } from "./choice-style.ts";
import { useUiSound } from "./ui-sound.ts";
import { MenuScreen } from "./menu-screen.tsx";
import { RoundChoice } from "./round-choice.tsx";
import { RoundSettings } from "./round-settings.tsx";
import { SceneChoice } from "./scene-choice.tsx";
import { SpecialChoice } from "./special-choice.tsx";
import { FirePowerChoice } from "./fire-power-choice.tsx";
import { TalismanChoice } from "./talisman-choice.tsx";
import { useTexts } from "./texts.ts";
import { WeaponChoice } from "./weapon-choice.tsx";

/**
 * The setup of the next game, after "Start" on the title: the location, the primary weapon and the special weapon
 * side by side, the talismans, the round (its waves with their enemies, and its four settings) with the fire power at the start, then
 * the button that starts the fight. The picture shows the location behind the panel, the enemies of the wave that is on at its sides, and the
 * chosen weapons under it.
 */
export function SetupScreen({
  scene,
  weapon,
  special,
  firePower,
  talismans,
  round,
  shownWave,
  onScene,
  onWeapon,
  onSpecial,
  onFirePower,
  onTalisman,
  onRound,
  onStart,
  onBack,
  onParts,
  device,
}: {
  scene: SceneName;
  weapon: PrimaryWeapon;
  special: SpecialWeapon;
  /** The fire power at the start of the game. */
  firePower: number;
  /** The talismans that Seven wears in the free play. */
  talismans: readonly Talisman[];
  round: Round;
  /** The wave of the round that is on, from 0. */
  shownWave: number;
  onScene: (scene: SceneName) => void;
  onWeapon: (weapon: PrimaryWeapon) => void;
  onSpecial: (special: SpecialWeapon) => void;
  onFirePower: (level: number) => void;
  onTalisman: (talisman: Talisman) => void;
  onRound: (round: Round, shownWave: number) => void;
  onStart: () => void;
  onBack: () => void;
  /** Opens the parts of the "Kernspucker" in the free play. */
  onParts: () => void;
  /** The device that the player used last: the line of the controls names its buttons. */
  device: Device;
}) {
  const texts = useTexts();
  const play = useUiSound();
  return (
    <MenuScreen title={texts.setupTitle} onBack={onBack}>
      {/* A smaller gap than in the other menus: with the icons, the panel must still fit without a scrollbar. */}
      <div className="flex flex-col gap-[0.2cqw]">
        <SceneChoice scene={scene} onChange={onScene} />
        {/* The two weapons share one row: the panel does not get taller. A gap with a thin line divides the two
            choices, so that the player sees which buttons belong together. The parts of the row are 3 to 2: the 3
            primary weapons have their names in the items, the 4 special weapons show only their pictures. */}
        <div className="grid grid-cols-[3fr_auto_2fr] gap-[0.8cqw]">
          <WeaponChoice weapon={weapon} onChange={onWeapon} />
          <div aria-hidden="true" className="w-[0.12cqw] self-stretch bg-[#ff9a1f]/40" />
          <SpecialChoice special={special} onChange={onSpecial} />
        </div>
        <TalismanChoice worn={talismans} onToggle={onTalisman} />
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
          {/* The parts of the "Kernspucker" at the left of the main button: the panel does not get taller. */}
          <div className="grid w-full grid-cols-[1fr_auto_1fr] items-center gap-[1cqw]">
            <div className="justify-self-start">
              {weapon === "seeds" && (
                <Button
                  variant="ghost"
                  onClick={() => {
                    play("uiClick");
                    onParts();
                  }}
                  className={cn(MENU_ITEM, "py-[0.4cqw] text-[1.3cqw]")}
                >
                  {texts.freeParts}
                </Button>
              )}
            </div>
            <ActionButton main sound="uiStart" onClick={onStart}>
              {texts.fight}
            </ActionButton>
          </div>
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
