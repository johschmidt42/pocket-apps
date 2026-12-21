import { cn } from "@pocket-apps/ui/lib/utils";
import { useId } from "react";
import { canFight, type Round } from "../content/rounds.ts";
import type { SceneName } from "../content/scenes.ts";
import type { SpecialWeapon } from "../content/weapons.ts";
import type { FreeGear } from "../content/forks.ts";
import type { Talisman } from "../content/talismans.ts";
import type { FreeUpgrade, FreeUpgrades } from "../content/upgrades.ts";
import type { Device } from "../game/controls.ts";
import { ActionButton } from "./action-button.tsx";
import { BasicsChoice } from "./basics-choice.tsx";
import { SECTION_LABEL } from "./choice-style.ts";
import { LoadoutButtons } from "./loadout-buttons.tsx";
import { MenuScreen } from "./menu-screen.tsx";
import { RoundChoice } from "./round-choice.tsx";
import { RoundSettings } from "./round-settings.tsx";
import { SceneChoice } from "./scene-choice.tsx";
import { useTexts } from "./texts.ts";

/**
 * The setup of the next game, after "Start" on the title. Three parts, each with its heading (the user, 2026-12-21: the
 * setup had no clear order):
 * - the location;
 * - the gear: the special weapon, the talismans and the parts of the "Kernspucker" (each one a button that opens its
 *   own screen), and under them the basics of the workshop (the fire power, the magazine and the charges);
 * - the enemies: the waves with their enemies or a boss, and the settings of the round with the button that starts
 *   the fight at their right. The button is off while the round has no enemy. The free play has only the
 * "Kernspucker" as its primary weapon for now. The picture shows the location behind the panel, the enemies of the
 * wave that is on at its sides, and the chosen weapons under it.
 */
export function SetupScreen({
  scene,
  special,
  firePower,
  upgrades,
  talismans,
  gear,
  round,
  shownWave,
  onScene,
  onFirePower,
  onUpgrade,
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
  /** The steps of the magazine and of the charges. */
  upgrades: FreeUpgrades;
  /** The talismans that Seven wears in the free play. */
  talismans: readonly Talisman[];
  /** The parts of the "Kernspucker" in the free play. */
  gear: FreeGear;
  round: Round;
  /** The wave of the round that is on, from 0. */
  shownWave: number;
  onScene: (scene: SceneName) => void;
  onFirePower: (level: number) => void;
  onUpgrade: (name: FreeUpgrade, steps: number) => void;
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
  const gearId = useId();
  const enemiesId = useId();
  const ready = canFight(round);
  return (
    <MenuScreen title={texts.setupTitle} onBack={onBack}>
      {/* Smaller gaps than in the other menus: the panel must still fit without a scrollbar. */}
      <div className="flex flex-col gap-[0.6cqw]">
        <SceneChoice scene={scene} onChange={onScene} />
        <section aria-labelledby={gearId} className="flex flex-col gap-[0.35cqw]">
          <h3 id={gearId} className={SECTION_LABEL}>
            {texts.loadout}
          </h3>
          <LoadoutButtons
            special={special}
            talismans={talismans}
            gear={gear}
            onSpecials={onSpecials}
            onTalismans={onTalismans}
            onParts={onParts}
          />
          <BasicsChoice
            firePower={firePower}
            upgrades={upgrades}
            onFirePower={onFirePower}
            onUpgrade={onUpgrade}
          />
        </section>
        <section aria-labelledby={enemiesId} className="flex flex-col gap-[0.35cqw]">
          <h3 id={enemiesId} className={SECTION_LABEL}>
            {texts.enemiesSection}
          </h3>
          <RoundChoice round={round} shown={shownWave} onChange={onRound} />
          {/* The settings of the round, and the button that starts the fight at the right: one row. The panel must fit
              without a scrollbar, also on a phone. */}
          <div className="grid grid-cols-[1fr_auto] items-end gap-[1.2cqw]">
            <RoundSettings
              round={round}
              onChange={(next) => {
                onRound(next, shownWave);
              }}
            />
            <ActionButton main flat sound="uiStart" disabled={!ready} onClick={onStart}>
              {texts.fight}
            </ActionButton>
          </div>
        </section>
        {/* One line of the same height for the controls and for the hint: the panel does not move when the hint comes.
            In a narrow field, the line of the controls is too small to read: the browser makes it at least 6 pixels
            high, and then the panel does not fit. It shows from a field of 600 pixels on; the hint shows always. */}
        <div
          className={cn(
            "flex h-[1.1cqw] items-center justify-center",
            ready && "@max-[600px]:hidden",
          )}
        >
          {ready ? (
            <p className="text-[0.95cqw] leading-none text-[#e6d2ad]">
              {device === "gamepad" ? texts.padControls : texts.controls}
            </p>
          ) : (
            <p role="status" className="text-[1.1cqw] leading-none text-[#ffd83a] italic">
              {texts.needsEnemy}
            </p>
          )}
        </div>
      </div>
    </MenuScreen>
  );
}
