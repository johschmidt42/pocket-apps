import type { Language } from "@pocket-apps/core/language";
import type { Records } from "../schema.ts";
import { Button } from "@pocket-apps/ui/components/button";
import { cn } from "@pocket-apps/ui/lib/utils";
import { SEVEN_COLORS, type SevenColor } from "../content/seven-colors.ts";
import { MENU_ITEM, MENU_LABEL } from "./choice-style.ts";
import { LanguageSwitch } from "./language-switch.tsx";
import { MenuChoice } from "./menu-choice.tsx";
import { MenuScreen } from "./menu-screen.tsx";
import { SEVEN_COLOR_ICONS } from "./seven-color-icons.tsx";
import { useTexts } from "./texts.ts";
import { useUiSound } from "./ui-sound.ts";

/** The save game as the settings show it. */
export type SaveGame = {
  /** True when the game has a data folder: it saves the setup and the records. */
  saved: boolean;
  records: Records;
  /** Opens the dialog that chooses where the data lives. */
  onChoose: () => void;
};

/**
 * The settings, after "Settings" on the title: the language, the color of Seven, and the ways to the gallery of the
 * figures and to the sound lab.
 */
export function SettingsScreen({
  language,
  onLanguage,
  sevenColor,
  onSevenColor,
  onFigures,
  onSounds,
  onBack,
  saveGame,
}: {
  language: Language;
  onLanguage: (language: Language) => void;
  sevenColor: SevenColor;
  onSevenColor: (color: SevenColor) => void;
  onFigures: () => void;
  onSounds: () => void;
  onBack: () => void;
  /** The save game: is there a data folder, the records, and the dialog that chooses where the data lives. */
  saveGame: SaveGame;
}) {
  const play = useUiSound();
  const texts = useTexts();
  return (
    <MenuScreen title={texts.settings} onBack={onBack}>
      <LanguageSwitch language={language} onChange={onLanguage} />
      <MenuChoice
        label={texts.sevenColor}
        choices={SEVEN_COLORS}
        names={texts.sevenColorNames}
        icons={SEVEN_COLOR_ICONS}
        columns={3}
        value={sevenColor}
        onChange={onSevenColor}
      />
      <div className="flex flex-col gap-[0.35cqw]">
        <p className={MENU_LABEL}>{texts.extras}</p>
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
          <p className="text-[1.15cqw] text-[#b9c4b0]">{texts.figuresInfo}</p>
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
          <p className="text-[1.15cqw] text-[#b9c4b0]">{texts.soundsInfo}</p>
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
          <div className="text-[1.15cqw] text-[#b9c4b0]">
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
      </div>
    </MenuScreen>
  );
}
