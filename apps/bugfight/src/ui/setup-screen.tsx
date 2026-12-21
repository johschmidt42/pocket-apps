import { TabsContent } from "@pocket-apps/ui/components/tabs";
import { canFight, type Round } from "../content/rounds.ts";
import type { SceneName } from "../content/scenes.ts";
import type { SpecialWeapon } from "../content/weapons.ts";
import type { FreeGear } from "../content/forks.ts";
import type { Talisman } from "../content/talismans.ts";
import type { FreeUpgrade, FreeUpgrades } from "../content/upgrades.ts";
import type { Device } from "../game/controls.ts";
import { ActionButton } from "./action-button.tsx";
import { BasicsChoice } from "./basics-choice.tsx";
import { LoadoutButtons } from "./loadout-buttons.tsx";
import { MenuScreen } from "./menu-screen.tsx";
import { MenuTabs } from "./menu-tabs.tsx";
import { RoundChoice } from "./round-choice.tsx";
import { RoundSettings } from "./round-settings.tsx";
import { SceneChoice } from "./scene-choice.tsx";
import { SETUP_TABS, type SetupTab } from "./setup-tabs.ts";
import { useTexts } from "./texts.ts";

/** The content of a tab: its choices one under the other. */
const TAB_CONTENT = "flex flex-col gap-[1.4cqw] pt-[0.4cqw]";

/**
 * The setup of the next game, after "Free Play" on the title. Three tabs (the user, 2026-12-21: the setup was hard to
 * use with a gamepad; LB and RB change the tab):
 * - the location: all locations, each one with its picture and its name;
 * - the gear: the special weapon, the talismans and the parts of the "Kernspucker" (each one a button that opens its
 *   own screen), and under them the basics of the workshop (the fire power, the magazine and the charges);
 * - the enemies: the waves with their enemies or a boss, and the settings of the round.
 * Under the tabs, the button that starts the fight is always there: A and Start press it from each tab. It is off while
 * the round has no enemy. The free play has only the "Kernspucker" as its primary weapon for now. The picture shows
 * the location behind the panel, the enemies of the wave that is on at its sides, and the chosen weapons under it.
 */
export function SetupScreen({
  tab,
  onTab,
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
  /** The open tab. */
  tab: SetupTab;
  onTab: (tab: SetupTab) => void;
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
  const ready = canFight(round);
  const tabNames: Record<SetupTab, string> = {
    location: texts.location,
    gear: texts.loadout,
    enemies: texts.enemiesSection,
  };
  return (
    <MenuScreen title={texts.setupTitle} onBack={onBack}>
      {/* The tabs have the height of the highest one: the button "Fight!" under them does not move. */}
      <MenuTabs
        tabs={SETUP_TABS}
        names={tabNames}
        value={tab}
        onChange={onTab}
        gamepad={device === "gamepad"}
        className="min-h-[19cqw]"
      >
        <TabsContent value="location" className={TAB_CONTENT}>
          <SceneChoice scene={scene} onChange={onScene} />
        </TabsContent>
        <TabsContent value="gear" className={TAB_CONTENT}>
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
        </TabsContent>
        <TabsContent value="enemies" className={TAB_CONTENT}>
          <RoundChoice round={round} shown={shownWave} onChange={onRound} />
          <RoundSettings
            round={round}
            onChange={(next) => {
              onRound(next, shownWave);
            }}
          />
        </TabsContent>
      </MenuTabs>
      {/* The line of the controls, or the hint, at the left of the button that starts the fight. */}
      <div className="flex items-center justify-between gap-[1.2cqw]">
        {ready ? (
          <p className="text-[1.05cqw] leading-snug text-[#e6d2ad] @max-[600px]:invisible">
            {device === "gamepad" ? texts.padControls : texts.controls}
          </p>
        ) : (
          <p role="status" className="text-[1.2cqw] leading-snug text-[#ffd83a] italic">
            {texts.needsEnemy}
          </p>
        )}
        <ActionButton main flat sound="uiStart" disabled={!ready} onClick={onStart}>
          {texts.fight}
        </ActionButton>
      </div>
    </MenuScreen>
  );
}
