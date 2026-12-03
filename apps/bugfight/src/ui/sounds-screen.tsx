import { candidateIn, withCandidate, type SoundSettings } from "../audio/game-sounds.ts";
import type { SoundPlayer } from "../audio/player.ts";
import { SOUND_NAMES } from "../content/sounds.ts";
import { MenuChoice } from "./menu-choice.tsx";
import { MenuScreen } from "./menu-screen.tsx";
import { SoundRow } from "./sound-row.tsx";
import { useTexts } from "./texts.ts";

const VARIATION = ["off", "on"] as const;

/**
 * The sound lab, after "Sound lab" in the settings: each sound of the game with its candidates. The player listens
 * and chooses. The game plays the chosen candidates. With the variation on, each play is a little different, as in
 * the game. Five plays in a row let the player hear it.
 */
export function SoundsScreen({
  player,
  settings,
  onSettings,
  onBack,
}: {
  player: SoundPlayer;
  settings: SoundSettings;
  onSettings: (settings: SoundSettings) => void;
  onBack: () => void;
}) {
  const texts = useTexts();
  return (
    <MenuScreen title={texts.sounds} onBack={onBack}>
      <div className="w-[20cqw]">
        <MenuChoice
          label={texts.soundVariation}
          choices={VARIATION}
          names={texts.soundVariationNames}
          columns={2}
          value={settings.varied ? "on" : "off"}
          onChange={(value) => {
            onSettings({ ...settings, varied: value === "on" });
          }}
        />
      </div>
      {SOUND_NAMES.map((name) => (
        <SoundRow
          key={name}
          name={name}
          player={player}
          varied={settings.varied}
          candidate={candidateIn(settings, name)}
          onCandidate={(candidate) => {
            onSettings(withCandidate(settings, name, candidate));
          }}
        />
      ))}
      <p className="text-[1.1cqw] text-[#b9c4b0]">{texts.soundTip}</p>
    </MenuScreen>
  );
}
