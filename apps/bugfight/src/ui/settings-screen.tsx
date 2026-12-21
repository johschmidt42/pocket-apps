import { showsAppOnly } from "@pocket-apps/core/app-shell";
import type { Language } from "@pocket-apps/core/language";
import { isOneOf } from "@pocket-apps/core/one-of";
import { Button } from "@pocket-apps/ui/components/button";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@pocket-apps/ui/components/tabs";
import { cn } from "@pocket-apps/ui/lib/utils";
import type { FrameLimit } from "../content/frame-limits.ts";
import type { GraphicsSettings as Graphics } from "../content/graphics.ts";
import { CAMPAIGN_FLOWS } from "../content/campaign.ts";
import { SEVEN_LOOKS, type SevenLook } from "../content/seven-looks.ts";
import { BARREL_AIMS, type BarrelAim } from "../content/barrel-aims.ts";
import type { CampaignFlow, Records, SoundVolume } from "../schema.ts";
import { CHOICE_ITEM, MENU_ITEM, SETTING_INFO } from "./choice-style.ts";
import { GraphicsSettings } from "./graphics-settings.tsx";
import { LanguageSwitch } from "./language-switch.tsx";
import { MenuChoice } from "./menu-choice.tsx";
import { MenuLink } from "./menu-link.tsx";
import { MenuScreen } from "./menu-screen.tsx";
import { ResetCampaign } from "./reset-campaign.tsx";
import { SETTINGS_TABS, type SettingsTab } from "./settings-tabs.ts";
import { SoundIcon } from "./sound-icon.tsx";
import { useTexts } from "./texts.ts";
import { useUiSound } from "./ui-sound.ts";
import { VolumeRow } from "./volume-row.tsx";

/** The save game as the settings show it. */
export type SaveGame = {
  /** True when the game has a data folder: it saves the setup and the records. */
  saved: boolean;
  records: Records;
  /** Opens the dialog that chooses where the data lives. */
  onChoose: () => void;
};

/**
 * A tab of the settings: an item of a choice in the menus. The open tab has the colors of the main button. The shadcn
 * tab has its own size, colors and height: these classes replace them.
 */
const TAB = cn(
  CHOICE_ITEM,
  "h-auto rounded-[0.6cqw] border-[0.15cqw] border-solid border-[#1a0d06] px-[0.6cqw] py-[0.6cqw] text-[1.45cqw] text-[#f4f7ee]",
  "data-[state=active]:[background-image:linear-gradient(180deg,#ffe45c,#ff9a1f),url(/src/ui/wood/plank.webp)] data-[state=active]:text-[#1a0508] data-[state=active]:[background-blend-mode:overlay,normal] data-[state=active]:hover:text-[#1a0508]",
);

/** The content of a tab: its settings one under the other, with room between them. */
const TAB_CONTENT = "flex flex-col gap-[1.5cqw] pt-[0.8cqw]";

/**
 * The settings, after "Settings" on the title, in five tabs (the user, 2026-12-21: one long list was hard to read):
 * - the game: the language, the flow of the campaign, the barrels and the look of Seven;
 * - the sound: the music and the sounds, each one on or off and its volume, and the ways to the music page and to the
 *   sound lab;
 * - the picture: the frame rate, the resolution, the glow, the counter of the frames and the benchmark;
 * - the extras: the ways to the overview of all upgrades and to the gallery of the figures;
 * - the save game: the data folder, the records, the start of the campaign again and the version.
 * The painted picture of the title is behind the panel. The arrow keys move from tab to tab.
 */
export function SettingsScreen({
  tab,
  onTab,
  language,
  onLanguage,
  onFigures,
  onCatalog,
  onMusic,
  onSounds,
  onBenchmark,
  onBack,
  saveGame,
  volume,
  onVolume,
  flow,
  onFlow,
  campaignStarted,
  onResetCampaign,
  sevenLook,
  onSevenLook,
  barrelAim,
  onBarrelAim,
  frameLimit,
  onFrameLimit,
  graphics,
  onGraphics,
}: {
  /** The open tab. */
  tab: SettingsTab;
  onTab: (tab: SettingsTab) => void;
  language: Language;
  onLanguage: (language: Language) => void;
  onFigures: () => void;
  /** Opens the overview of all upgrades, special weapons and talismans. */
  onCatalog: () => void;
  /** Opens the music page: each piece of music of the game. */
  onMusic: () => void;
  onSounds: () => void;
  /** Opens the benchmark: the game plays by itself and measures this device. */
  onBenchmark: () => void;
  onBack: () => void;
  /** The save game: is there a data folder, the records, and the dialog that chooses where the data lives. */
  saveGame: SaveGame;
  /** The volume of the music and of the sounds, and if each one is on. */
  volume: SoundVolume;
  onVolume: (volume: SoundVolume) => void;
  /** The flow of the campaign: level by level, or one flight through each part. */
  flow: CampaignFlow;
  onFlow: (flow: CampaignFlow) => void;
  /** True when the player won a level of the campaign: then the player can start it again from its first level. */
  campaignStarted: boolean;
  onResetCampaign: () => void;
  /** The look of Seven: his new look after his design sheet, or his classic look. */
  sevenLook: SevenLook;
  onSevenLook: (look: SevenLook) => void;
  /** The aim of the barrels of the "Kernspucker": straight up, or swivel to the side to which Seven flies. */
  barrelAim: BarrelAim;
  onBarrelAim: (aim: BarrelAim) => void;
  /** The limit of the frame rate: the rate of the screen, or 60 to save the battery. */
  frameLimit: FrameLimit;
  onFrameLimit: (limit: FrameLimit) => void;
  graphics: Graphics;
  onGraphics: (graphics: Graphics) => void;
}) {
  const play = useUiSound();
  const texts = useTexts();
  const tabNames: Record<SettingsTab, string> = {
    game: texts.settingsGame,
    sound: texts.settingsSound,
    graphics: texts.graphics,
    extras: texts.extras,
    save: texts.saveGame,
  };
  return (
    <MenuScreen title={texts.settings} onBack={onBack} picture>
      <Tabs
        value={tab}
        onValueChange={(next) => {
          if (!isOneOf(SETTINGS_TABS, next) || next === tab) return;
          play("uiChoice");
          onTab(next);
        }}
        className="gap-[0.8cqw]"
      >
        <TabsList className="grid w-full grid-cols-5 gap-[0.6cqw] bg-transparent p-0 group-data-horizontal/tabs:h-auto">
          {SETTINGS_TABS.map((name) => (
            <TabsTrigger key={name} value={name} className={TAB}>
              {tabNames[name]}
            </TabsTrigger>
          ))}
        </TabsList>
        <TabsContent value="game" className={TAB_CONTENT}>
          <div className="grid grid-cols-2 gap-[1.5cqw]">
            <LanguageSwitch language={language} onChange={onLanguage} />
            <MenuChoice
              label={texts.sevenLook}
              choices={SEVEN_LOOKS}
              names={texts.sevenLookNames}
              columns={2}
              value={sevenLook}
              onChange={onSevenLook}
            />
          </div>
          <div className="grid grid-cols-2 gap-[1.5cqw]">
            <MenuChoice
              label={texts.campaignFlow}
              choices={CAMPAIGN_FLOWS}
              names={texts.campaignFlowNames}
              columns={2}
              value={flow}
              onChange={onFlow}
            />
            <MenuChoice
              label={texts.barrelAim}
              choices={BARREL_AIMS}
              names={texts.barrelAimNames}
              columns={2}
              value={barrelAim}
              onChange={onBarrelAim}
            />
          </div>
        </TabsContent>
        <TabsContent value="sound" className={TAB_CONTENT}>
          <VolumeRow
            label={texts.volumeMusic}
            sliderLabel={texts.musicVolume}
            keyName="M"
            icon={<SoundIcon kind="music" on={volume.musicOn} />}
            on={volume.musicOn}
            volume={volume.music}
            onChange={(next) => {
              onVolume({ ...volume, musicOn: next.on, music: next.volume });
            }}
          />
          <VolumeRow
            label={texts.volumeEffects}
            sliderLabel={texts.effectsVolume}
            keyName="N"
            icon={<SoundIcon kind="effects" on={volume.effectsOn} />}
            on={volume.effectsOn}
            volume={volume.effects}
            onChange={(next) => {
              onVolume({ ...volume, effectsOn: next.on, effects: next.volume });
            }}
          />
          <MenuLink label={texts.music} info={texts.musicInfo} onOpen={onMusic} />
          <MenuLink label={texts.sounds} info={texts.soundsInfo} onOpen={onSounds} />
        </TabsContent>
        <TabsContent value="graphics" className={TAB_CONTENT}>
          <GraphicsSettings
            frameLimit={frameLimit}
            onFrameLimit={onFrameLimit}
            graphics={graphics}
            onGraphics={onGraphics}
            onBenchmark={onBenchmark}
          />
        </TabsContent>
        <TabsContent value="extras" className={TAB_CONTENT}>
          <MenuLink label={texts.catalog} info={texts.catalogInfo} onOpen={onCatalog} />
          <MenuLink label={texts.figures} info={texts.figuresInfo} onOpen={onFigures} />
        </TabsContent>
        <TabsContent value="save" className={TAB_CONTENT}>
          <div className="flex items-center gap-[1.2cqw]">
            <Button
              variant="ghost"
              onClick={() => {
                play("uiClick");
                saveGame.onChoose();
              }}
              className={cn(MENU_ITEM, "shrink-0 py-[0.6cqw] text-[1.5cqw]")}
            >
              {saveGame.saved ? texts.changeStorage : texts.chooseStorage}
            </Button>
            <div className={SETTING_INFO}>
              <p>{saveGame.saved ? texts.saved : texts.notSaved}</p>
              {saveGame.saved && (
                <p>
                  {texts.records(
                    saveGame.records.games,
                    saveGame.records.wins,
                    saveGame.records.bestPollen,
                  )}
                </p>
              )}
            </div>
          </div>
          <ResetCampaign started={campaignStarted} onReset={onResetCampaign} />
          {/* The installed game has no header with the version. */}
          {showsAppOnly() && (
            <p className={SETTING_INFO}>
              {__POCKET_APP__.title} {__POCKET_APP__.version}
            </p>
          )}
        </TabsContent>
      </Tabs>
    </MenuScreen>
  );
}
