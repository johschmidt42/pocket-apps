import { showsAppOnly } from "@pocket-apps/core/app-shell";
import type { Language } from "@pocket-apps/core/language";
import type { Records } from "../schema.ts";
import { Button } from "@pocket-apps/ui/components/button";
import { cn } from "@pocket-apps/ui/lib/utils";
import { MENU_ITEM, MENU_LABEL } from "./choice-style.ts";
import { LanguageSwitch } from "./language-switch.tsx";
import { MenuChoice } from "./menu-choice.tsx";
import { ON_OFF } from "./on-off.ts";
import { MenuScreen } from "./menu-screen.tsx";
import { ResetCampaign } from "./reset-campaign.tsx";
import { useTexts } from "./texts.ts";
import { useUiSound } from "./ui-sound.ts";
import type { CampaignFlow, SoundVolume } from "../schema.ts";
import { CAMPAIGN_FLOWS } from "../content/campaign.ts";
import { SEVEN_LOOKS, type SevenLook } from "../content/seven-looks.ts";
import { BARREL_AIMS, type BarrelAim } from "../content/barrel-aims.ts";

/** The save game as the settings show it. */
export type SaveGame = {
  /** True when the game has a data folder: it saves the setup and the records. */
  saved: boolean;
  records: Records;
  /** Opens the dialog that chooses where the data lives. */
  onChoose: () => void;
};

/** The steps of a volume, in percent. */
const LEVELS = ["0", "25", "50", "75", "100"] as const;

/** The step of a volume from 0 to 1: the nearest step. */
function levelOf(value: number): (typeof LEVELS)[number] {
  return LEVELS[Math.round(value * 4)] ?? "100";
}

/**
 * The settings, after "Settings" on the title: the language, the color of Seven, the flow of the campaign, the sound,
 * and the ways to the settings of the picture (the graphics), to the overview of all upgrades, to the music page, to
 * the gallery of the figures and to the sound lab.
 */
export function SettingsScreen({
  language,
  onLanguage,
  onFigures,
  onCatalog,
  onMusic,
  onSounds,
  onGraphics,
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
}: {
  language: Language;
  onLanguage: (language: Language) => void;
  onFigures: () => void;
  /** Opens the overview of all upgrades, special weapons and talismans. */
  onCatalog: () => void;
  /** Opens the music page: each piece of music of the game. */
  onMusic: () => void;
  onSounds: () => void;
  /** Opens the settings of the picture: the frame rate, the resolution, the glow and the counter of the frames. */
  onGraphics: () => void;
  onBack: () => void;
  /** The save game: is there a data folder, the records, and the dialog that chooses where the data lives. */
  saveGame: SaveGame;
  /** The volume of the music and of the sounds, and if the game is muted. */
  volume: SoundVolume;
  onVolume: (volume: SoundVolume) => void;
  /** The flow of the campaign: level by level, or one flight through each part. */
  flow: CampaignFlow;
  onFlow: (flow: CampaignFlow) => void;
  /** True when the player won a level of the campaign: then he can start it again from its first level. */
  campaignStarted: boolean;
  onResetCampaign: () => void;
  /** The look of Seven: his new look after his design sheet, or his classic look. */
  sevenLook: SevenLook;
  onSevenLook: (look: SevenLook) => void;
  /** The aim of the barrels of the "Kernspucker": straight up, or swivel to the side to which Seven flies. */
  barrelAim: BarrelAim;
  onBarrelAim: (aim: BarrelAim) => void;
}) {
  const play = useUiSound();
  const texts = useTexts();
  return (
    <MenuScreen title={texts.settings} onBack={onBack}>
      <LanguageSwitch language={language} onChange={onLanguage} />
      {/* The flow and the aim of the barrels: two short choices side by side, so that the panel stays low. */}
      <div className="grid grid-cols-2 gap-[1.2cqw]">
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
      {/* The look of Seven and the sound: two short choices side by side, so that the panel stays low. */}
      <div className="grid grid-cols-2 gap-[1.2cqw]">
        <MenuChoice
          label={texts.sevenLook}
          choices={SEVEN_LOOKS}
          names={texts.sevenLookNames}
          columns={2}
          value={sevenLook}
          onChange={onSevenLook}
        />
        <MenuChoice
          label={texts.soundOnOff}
          choices={ON_OFF}
          names={texts.onOffNames}
          columns={2}
          value={volume.muted ? "off" : "on"}
          onChange={(value) => {
            onVolume({ ...volume, muted: value === "off" });
          }}
        />
      </div>
      <MenuChoice
        label={texts.volumeMusic}
        choices={LEVELS}
        names={texts.volumeLevels}
        columns={5}
        value={levelOf(volume.music)}
        onChange={(value) => {
          onVolume({ ...volume, music: Number(value) / 100 });
        }}
      />
      <MenuChoice
        label={texts.volumeEffects}
        choices={LEVELS}
        names={texts.volumeLevels}
        columns={5}
        value={levelOf(volume.effects)}
        onChange={(value) => {
          onVolume({ ...volume, effects: Number(value) / 100 });
        }}
      />
      <div className="flex flex-col gap-[0.35cqw]">
        <p className={MENU_LABEL}>{texts.extras}</p>
        <div className="flex items-center gap-[1cqw]">
          <Button
            variant="ghost"
            onClick={() => {
              play("uiClick");
              onGraphics();
            }}
            className={cn(MENU_ITEM, "py-[0.6cqw] text-[1.5cqw]")}
          >
            {texts.graphics}
          </Button>
          <p className="text-[1.15cqw] text-[#e6d2ad]">{texts.graphicsInfo}</p>
        </div>
        <div className="flex items-center gap-[1cqw]">
          <Button
            variant="ghost"
            onClick={() => {
              play("uiClick");
              onCatalog();
            }}
            className={cn(MENU_ITEM, "py-[0.6cqw] text-[1.5cqw]")}
          >
            {texts.catalog}
          </Button>
          <p className="text-[1.15cqw] text-[#e6d2ad]">{texts.catalogInfo}</p>
        </div>
        <div className="flex items-center gap-[1cqw]">
          <Button
            variant="ghost"
            onClick={() => {
              play("uiClick");
              onMusic();
            }}
            className={cn(MENU_ITEM, "py-[0.6cqw] text-[1.5cqw]")}
          >
            {texts.music}
          </Button>
          <p className="text-[1.15cqw] text-[#e6d2ad]">{texts.musicInfo}</p>
        </div>
        <div className="flex items-center gap-[1cqw]">
          <Button
            variant="ghost"
            onClick={() => {
              play("uiClick");
              onFigures();
            }}
            className={cn(MENU_ITEM, "py-[0.6cqw] text-[1.5cqw]")}
          >
            {texts.figures}
          </Button>
          <p className="text-[1.15cqw] text-[#e6d2ad]">{texts.figuresInfo}</p>
        </div>
        <div className="flex items-center gap-[1cqw]">
          <Button
            variant="ghost"
            onClick={() => {
              play("uiClick");
              onSounds();
            }}
            className={cn(MENU_ITEM, "py-[0.6cqw] text-[1.5cqw]")}
          >
            {texts.sounds}
          </Button>
          <p className="text-[1.15cqw] text-[#e6d2ad]">{texts.soundsInfo}</p>
        </div>
      </div>
      <div className="flex flex-col gap-[0.35cqw]">
        <p className={MENU_LABEL}>{texts.saveGame}</p>
        <div className="flex items-center gap-[1cqw]">
          <Button
            variant="ghost"
            onClick={() => {
              play("uiClick");
              saveGame.onChoose();
            }}
            className={cn(MENU_ITEM, "py-[0.6cqw] text-[1.5cqw]")}
          >
            {saveGame.saved ? texts.changeStorage : texts.chooseStorage}
          </Button>
          <div className="text-[1.15cqw] text-[#e6d2ad]">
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
      </div>
      {/* The installed game has no header with the version. */}
      {showsAppOnly() && (
        <p className="text-right text-[1cqw] text-[#e6d2ad]">
          {__POCKET_APP__.title} {__POCKET_APP__.version}
        </p>
      )}
    </MenuScreen>
  );
}
